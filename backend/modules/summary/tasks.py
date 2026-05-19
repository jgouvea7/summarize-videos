import asyncio
import logging
import httpx
from sqlalchemy.orm import Session
from core.database import SessionLocal
from domain.summary.models import (
    Video as VideoModel,
    Flashcard as FlashcardModel,
    VideoFlashcardStatus,
    QuizQuestion as QuizQuestionModel,
    VideoStudyStatus,
)
from services.video_service import VideoService
from core.config import get_settings
from datetime import datetime

logger = logging.getLogger(__name__)

flashcard_generation_lock = asyncio.Lock()
flashcard_generation_in_progress: set[str] = set()
pipeline_lock = asyncio.Lock()
pipeline_in_progress: set[str] = set()
study_generation_lock = asyncio.Lock()
study_generation_in_progress: set[str] = set()


def _update_flashcard_state(
    db: Session,
    video_id: str,
    *,
    status: str,
    progress: int,
    stage: str | None = None,
    message: str | None = None,
    error_message: str | None = None,
) -> VideoFlashcardStatus:
    state = db.query(VideoFlashcardStatus).filter(VideoFlashcardStatus.video_id == video_id).first()
    if not state:
        state = VideoFlashcardStatus(video_id=video_id, flashcard_status="not_started", progress_percent=0)
        db.add(state)
    state.flashcard_status = status
    state.progress_percent = max(0, min(100, int(progress)))
    state.current_stage = stage
    state.message = message
    state.error_message = error_message
    state.updated_at = datetime.utcnow()
    db.commit()
    db.refresh(state)
    return state


def _update_study_state(
    db: Session,
    video_id: str,
    *,
    status: str | None = None,
    flashcards_status: str | None = None,
    quiz_status: str | None = None,
    error_message: str | None = None,
    completed_at: datetime | None = None,
) -> VideoStudyStatus:
    state = db.query(VideoStudyStatus).filter(VideoStudyStatus.video_id == video_id).first()
    if not state:
        state = VideoStudyStatus(video_id=video_id)
        db.add(state)
    if status is not None:
        state.status = status
    if flashcards_status is not None:
        state.flashcards_status = flashcards_status
    if quiz_status is not None:
        state.quiz_status = quiz_status
    if error_message is not None:
        state.error_message = error_message
    if completed_at is not None:
        state.completed_at = completed_at
    db.commit()
    db.refresh(state)
    return state


async def _call_ia_service(video_id: str, url: str):
    settings = get_settings()
    db = SessionLocal()
    try:
        video_service = VideoService(db)
        async with httpx.AsyncClient(timeout=httpx.Timeout(3600.0)) as client:
            response = await client.post(
                f"{settings.ia_service_url}/process",
                json={"youtube_url": url},
            )

        if response.status_code != 200:
            logger.error(f"ia-service error ({response.status_code}): {response.text}")
            video_service.update_processing_state(
                video_id,
                status="failed",
                progress=100,
                stage="error",
                message="Falha no processamento",
            )
            return

        data = response.json()

        video_service.update_video(
            video_id,
            title=data["title"],
            duration=data["duration"],
            summary=data["summary"],
            status="completed",
            progress=100,
        )
        logger.info(f"Video {video_id} processed successfully via ia-service")

        video = video_service.get_video_by_id(video_id)
        if video and video.user_id:
            from domain.auth.models import User
            user = db.query(User).filter(User.id == video.user_id).first()
            if user:
                prefs = getattr(user, "preferences", None) or {}
                if isinstance(prefs, dict) and prefs.get("auto_flashcards"):
                    logger.info(f"Auto-generating flashcards for video {video_id}")
                    async with flashcard_generation_lock:
                        if video_id not in flashcard_generation_in_progress:
                            flashcard_generation_in_progress.add(video_id)
                            asyncio.create_task(_generate_flashcards_task(video_id))


    except Exception as e:
        logger.error(f"Failed to process video {video_id}: {e}", exc_info=True)
        try:
            video_service = VideoService(db)
            video_service.update_processing_state(
                video_id,
                status="failed",
                progress=100,
                stage="error",
                message="Falha no processamento",
            )
        except Exception:
            pass
    finally:
        try:
            async with pipeline_lock:
                pipeline_in_progress.discard(video_id)
        except Exception:
            pass
        db.close()


async def _generate_flashcards_task(video_id: str):
    settings = get_settings()
    db = SessionLocal()
    try:
        video = db.query(VideoModel).filter(VideoModel.id == video_id).first()
        if not video:
            _update_flashcard_state(
                db,
                video_id,
                status="failed",
                progress=100,
                stage="failed",
                message="Video não encontrado para gerar flashcards.",
                error_message="Video not found",
            )
            return

        summary = (video.summary or "").strip()
        if not summary:
            _update_flashcard_state(
                db,
                video_id,
                status="failed",
                progress=100,
                stage="failed",
                message="Resumo indisponível para gerar flashcards.",
                error_message="Video summary is not available yet",
            )
            return

        existing = db.query(FlashcardModel).filter(FlashcardModel.video_id == video_id).first()
        if existing:
            _update_flashcard_state(
                db,
                video_id,
                status="completed",
                progress=100,
                stage="completed",
                message="Flashcards já disponíveis.",
            )
            return

        _update_flashcard_state(
            db,
            video_id,
            status="generating",
            progress=15,
            stage="generating_flashcards",
            message="Generating flashcards...",
        )

        async with httpx.AsyncClient(timeout=httpx.Timeout(600.0)) as client:
            response = await client.post(
                f"{settings.ia_service_url}/generate-flashcards",
                json={
                    "video_id": video_id,
                    "summary": summary,
                    "duration": video.duration,
                },
            )

        if response.status_code != 200:
            _update_flashcard_state(
                db,
                video_id,
                status="failed",
                progress=100,
                stage="failed",
                message="Falha ao gerar flashcards.",
                error_message=f"ia-service status {response.status_code}",
            )
            return

        _update_flashcard_state(
            db,
            video_id,
            status="generating",
            progress=65,
            stage="structuring_questions",
            message="Structuring questions...",
        )

        payload = response.json()
        generated_flashcards = payload.get("flashcards", [])
        if not generated_flashcards:
            _update_flashcard_state(
                db,
                video_id,
                status="failed",
                progress=100,
                stage="failed",
                message="Falha ao gerar flashcards.",
                error_message="ia-service returned no flashcards",
            )
            return

        for card in generated_flashcards:
            question = (card.get("question") or "").strip()
            answer = (card.get("answer") or "").strip()
            if not question or not answer:
                continue
            db.add(FlashcardModel(video_id=video_id, question=question, answer=answer, viewed=False))

        _update_flashcard_state(
            db,
            video_id,
            status="generating",
            progress=90,
            stage="finalizing",
            message="Finalizing...",
        )

        db.commit()

        _update_flashcard_state(
            db,
            video_id,
            status="completed",
            progress=100,
            stage="completed",
            message="Flashcards prontos.",
        )
    except Exception as e:
        logger.error(f"Failed to generate flashcards for {video_id}: {e}", exc_info=True)
        try:
            _update_flashcard_state(
                db,
                video_id,
                status="failed",
                progress=100,
                stage="failed",
                message="Falha ao gerar flashcards.",
                error_message=str(e),
            )
        except Exception:
            pass
    finally:
        try:
            async with flashcard_generation_lock:
                flashcard_generation_in_progress.discard(video_id)
        except Exception:
            pass
        db.close()


async def _generate_study_task(video_id: str):
    """Sequential generation: flashcards first, then quiz."""
    settings = get_settings()
    db = SessionLocal()
    try:
        video = db.query(VideoModel).filter(VideoModel.id == video_id).first()
        if not video:
            _update_study_state(db, video_id, status="failed", error_message="Video not found")
            return

        summary = (video.summary or "").strip()
        if not summary:
            _update_study_state(db, video_id, status="failed", error_message="Video summary not available")
            return

        # --- Phase 1: Flashcards ---
        _update_study_state(db, video_id, status="generating", flashcards_status="generating")

        existing_flashcards = db.query(FlashcardModel).filter(FlashcardModel.video_id == video_id).first()
        if existing_flashcards:
            logger.info(f"[{video_id}] Flashcards already exist, skipping generation")
            _update_study_state(db, video_id, flashcards_status="completed")
        else:
            async with httpx.AsyncClient(timeout=httpx.Timeout(900.0)) as client:
                fc_response = await client.post(
                    f"{settings.ia_service_url}/generate-flashcards",
                    json={
                        "video_id": video_id,
                        "summary": summary,
                        "duration": video.duration,
                    },
                )

            if fc_response.status_code != 200:
                _update_study_state(
                    db, video_id,
                    status="failed",
                    flashcards_status="failed",
                    error_message=f"Flashcard generation failed (status {fc_response.status_code})",
                )
                return

            fc_payload = fc_response.json()
            generated_flashcards = fc_payload.get("flashcards", [])
            if not generated_flashcards:
                _update_study_state(
                    db, video_id,
                    status="failed",
                    flashcards_status="failed",
                    error_message="ia-service returned no flashcards",
                )
                return

            for card in generated_flashcards:
                question = (card.get("question") or "").strip()
                answer = (card.get("answer") or "").strip()
                if not question or not answer:
                    continue
                db.add(FlashcardModel(video_id=video_id, question=question, answer=answer, viewed=False))
            db.commit()

            _update_study_state(db, video_id, flashcards_status="completed")
            logger.info(f"[{video_id}] Flashcards generated: {len(generated_flashcards)}")

        # --- Phase 2: Quiz ---
        _update_study_state(db, video_id, quiz_status="generating")

        existing_quiz = db.query(QuizQuestionModel).filter(QuizQuestionModel.video_id == video_id).first()
        if existing_quiz:
            logger.info(f"[{video_id}] Quiz questions already exist, skipping generation")
            _update_study_state(db, video_id, quiz_status="completed")
        else:
            duration_minutes = video.duration / 60.0

            async with httpx.AsyncClient(timeout=httpx.Timeout(900.0)) as client:
                quiz_response = await client.post(
                    f"{settings.ia_service_url}/generate-quiz",
                    json={
                        "summary": summary,
                        "duration_minutes": duration_minutes,
                    },
                )

            if quiz_response.status_code != 200:
                _update_study_state(
                    db, video_id,
                    status="failed",
                    quiz_status="failed",
                    error_message=f"Quiz generation failed (status {quiz_response.status_code})",
                )
                return

            quiz_payload = quiz_response.json()
            generated_questions = quiz_payload.get("questions", [])
            if not generated_questions:
                _update_study_state(
                    db, video_id,
                    status="failed",
                    quiz_status="failed",
                    error_message="ia-service returned no quiz questions",
                )
                return

            for q in generated_questions:
                statement = (q.get("statement_text") or "").strip()
                explanation = (q.get("explanation") or "").strip()
                correct_answer = q.get("correct_answer")
                if not statement or not explanation or not isinstance(correct_answer, bool):
                    continue
                db.add(QuizQuestionModel(
                    video_id=video_id,
                    statement_text=statement,
                    correct_answer=correct_answer,
                    explanation=explanation,
                ))
            db.commit()

            _update_study_state(db, video_id, quiz_status="completed")
            logger.info(f"[{video_id}] Quiz questions generated: {len(generated_questions)}")

        # --- Completed ---
        _update_study_state(
            db, video_id,
            status="completed",
            completed_at=datetime.utcnow(),
        )
        logger.info(f"[{video_id}] Study generation completed")

    except Exception as e:
        logger.error(f"Failed to generate study for {video_id}: {e}", exc_info=True)
        try:
            _update_study_state(db, video_id, status="failed", error_message=str(e))
        except Exception:
            pass
    finally:
        try:
            async with study_generation_lock:
                study_generation_in_progress.discard(video_id)
        except Exception:
            pass
        db.close()
