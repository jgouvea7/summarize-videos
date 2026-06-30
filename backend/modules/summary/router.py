import logging
import os
import random
import re
from io import BytesIO
from typing import Optional
from datetime import datetime, timezone
from fastapi import APIRouter, HTTPException, Depends, Header, Query
from fastapi.responses import StreamingResponse
from sqlalchemy import func as sa_func
from sqlalchemy.orm import Session
from domain.summary.schemas import (
    VideoSummarizeRequest,
    VideoResponse,
    VideoListResponse,
    ProgressResponse,
    ProcessingStatusResponse,
    InternalProgressUpdateRequest,
    InternalCompleteRequest,
    InternalFlashcardCompleteRequest,
    InternalQuizCompleteRequest,
    FlashcardResponse,
    FlashcardListResponse,
    ShareVideoRequest,
    DeleteResponse,
    UserStatsResponse,
    ActivityPoint,
    StudyStatusResponse,
    QuizAttemptResponse,
    QuizQuestionResponse,
    QuizSubmitRequest,
    QuizSubmitResponse,
    QuizAnswerItem,
)
from domain.summary.schemas.quiz import QuizAnswerDetail
from domain.summary.models import (
    Video as VideoModel,
    Flashcard as FlashcardModel,
    VideoFlashcardStatus,
    QuizQuestion as QuizQuestionModel,
    QuizAttempt as QuizAttemptModel,
    QuizAttemptAnswer as QuizAttemptAnswerModel,
    VideoStudyStatus,
)
from core.database import get_db
from core.config import get_settings
from domain.auth.models import User
from modules.auth.router import get_current_user
from services.video_service import VideoService, extract_video_id
from services.share_service import build_summary_pdf_bytes, send_summary_pdf_email
import tempfile
from core.rabbitmq import (
    publish_video_processing,
    publish_flashcard_generation,
    publish_quiz_generation,
)

logger = logging.getLogger(__name__)

router = APIRouter(tags=["Videos"])


def _humanize_stage(stage: str) -> str:
    mapping = {
        "downloading": "Baixando áudio...",
        "transcribing": "Transcrevendo conteúdo...",
        "summarizing": "Extraindo insights...",
        "generating_flashcards": "Gerando flashcards...",
        "completed": "Processamento concluído",
        "error": "Erro no processamento",
        "failed": "Erro no processamento",
        "waiting": "Aguardando processamento...",
        "queued": "Aguardando processamento...",
    }
    return mapping.get(stage, "Processando...")


def _serialize_flashcards(video_id: str, cards: list[FlashcardModel]) -> FlashcardListResponse:
    return FlashcardListResponse(
        video_id=video_id,
        count=len(cards),
        flashcards=[FlashcardResponse.model_validate(card, from_attributes=True) for card in cards],
    )


def _get_or_create_flashcard_state(db: Session, video_id: str) -> VideoFlashcardStatus:
    state = db.query(VideoFlashcardStatus).filter(VideoFlashcardStatus.video_id == video_id).first()
    if not state:
        state = VideoFlashcardStatus(video_id=video_id, flashcard_status="not_started", progress_percent=0)
        db.add(state)
        db.commit()
        db.refresh(state)
    return state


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
    state = _get_or_create_flashcard_state(db, video_id)
    state.flashcard_status = status
    state.progress_percent = max(0, min(100, int(progress)))
    state.current_stage = stage
    state.message = message
    state.error_message = error_message
    state.updated_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(state)
    return state


@router.get("/health", tags=["Health"])
async def health_check(db: Session = Depends(get_db)):
    try:
        db.execute("SELECT 1")
        db_status = "healthy"
    except Exception:
        db_status = "unhealthy"
    
    return {
        "status": "healthy" if db_status == "healthy" else "degraded",
        "database": db_status
    }


@router.post("/videos/summarize", response_model=VideoResponse)
async def summarize_video(
    request: VideoSummarizeRequest, 
    db: Session = Depends(get_db),
    current_user: Optional[User] = Depends(get_current_user)
):
    video_id = extract_video_id(request.url)
    video_service = VideoService(db)

    existing = video_service.get_video_by_id(video_id)
    if existing:
        if current_user and existing.user_id != current_user.id:
            raise HTTPException(status_code=403, detail="Not authorized")
        if existing.status in ("processing", "queued"):
            return VideoResponse.from_orm(existing)
        return VideoResponse.from_orm(existing)

    video = video_service.create_processing_video(
        video_id=video_id, 
        title="Processing...",
        user_id=current_user.id if current_user else None
    )

    await publish_video_processing(video_id, request.url)

    return VideoResponse.from_orm(video)


@router.get("/videos", response_model=VideoListResponse)
async def list_videos(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
):
    total = db.query(sa_func.count(VideoModel.id)).filter(
        VideoModel.user_id == current_user.id
    ).scalar()
    videos = db.query(VideoModel).filter(
        VideoModel.user_id == current_user.id
    ).order_by(VideoModel.created_at.desc()).offset((page - 1) * page_size).limit(page_size).all()
    
    return VideoListResponse(
        videos=[VideoResponse.from_orm(v) for v in videos],
        count=total
    )


@router.get("/users/stats", response_model=UserStatsResponse)
async def get_user_stats(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    from datetime import timedelta, timezone
    
    # Timezone for America/Sao_Paulo (UTC-3)
    tz_br = timezone(timedelta(hours=-3))
    now = datetime.now(tz_br)
    
    videos = db.query(VideoModel).filter(
        VideoModel.user_id == current_user.id,
        VideoModel.deleted_at == None
    ).all()
    
    total_videos = len(videos)
    total_duration = sum(v.duration for v in videos)
    
    total_time_saved = 0
    for v in videos:
        if v.summary and v.duration > 0:
            words = len(v.summary.split())
            reading_time_seconds = (words / 200) * 60
            video_time_saved = max(0, v.duration - reading_time_seconds)
            total_time_saved += video_time_saved
    
    activity = []
    # Helper to get local date from UTC datetime
    def to_local_date(dt):
        if dt.tzinfo is None:
            # Assume naive datetime from DB is UTC
            dt = dt.replace(tzinfo=timezone.utc)
        return dt.astimezone(tz_br).date()

    for i in range(6, -1, -1):
        day = now - timedelta(days=i)
        date_str = day.strftime("%Y-%m-%d")
        count = sum(1 for v in videos if to_local_date(v.created_at) == day.date())
        activity.append(ActivityPoint(date=date_str, count=count))

    current_week_start = (now - timedelta(days=6)).replace(hour=0, minute=0, second=0, microsecond=0)
    previous_week_start = current_week_start - timedelta(days=7)

    current_week_total = sum(1 for v in videos if current_week_start.date() <= to_local_date(v.created_at) <= now.date())
    previous_week_total = sum(1 for v in videos if previous_week_start.date() <= to_local_date(v.created_at) < current_week_start.date())

    if previous_week_total > 0:
        week_growth_pct = ((current_week_total - previous_week_total) / previous_week_total) * 100
    else:
        week_growth_pct = 100.0 if current_week_total > 0 else 0.0

    weekly_goal = 12
    weekly_progress_pct = min(100.0, (current_week_total / weekly_goal) * 100)

    xp = current_user.xp or 0
    level = current_user.level or 1
    xp_to_next = level * 100
        
    return UserStatsResponse(
        total_videos=total_videos,
        total_duration=total_duration,
        total_time_saved=total_time_saved,
        activity=activity,
        current_week_total=current_week_total,
        previous_week_total=previous_week_total,
        week_growth_pct=week_growth_pct,
        weekly_goal=weekly_goal,
        weekly_progress_pct=weekly_progress_pct,
        xp=xp,
        level=level,
        xp_to_next=xp_to_next,
    )


@router.get("/videos/{video_id}/progress", response_model=ProgressResponse)
async def get_video_progress(
    video_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Read persisted progress from DB."""
    video_service = VideoService(db)
    video = video_service.get_video_by_id(video_id)

    if not video:
        raise HTTPException(status_code=404, detail="Video not found")
    if video.user_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized")

    stage = "completed" if video.status == "completed" else "error" if video.status == "failed" else "waiting"
    state = video_service.get_processing_state(video_id)
    if state:
        stage = state.current_stage or stage
        progress = int(state.progress_percent or video.progress or 0)
        message = state.message or _humanize_stage(stage)
    else:
        progress = int(video.progress or 0)
        message = _humanize_stage(stage)

    return ProgressResponse(
        entity_id=video_id,
        status=video.status,
        stage=stage,
        progress=progress,
        message=message,
    )


@router.get("/videos/{video_id}/status", response_model=ProgressResponse)
async def get_video_status(
    video_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    return await get_video_progress(video_id, db, current_user)


@router.post("/internal/videos/{video_id}/progress", response_model=ProgressResponse, include_in_schema=False)
async def internal_update_video_progress(
    video_id: str,
    payload: InternalProgressUpdateRequest,
    db: Session = Depends(get_db),
    x_internal_token: str = Header(default="", alias="X-Internal-Token"),
):
    settings = get_settings()
    if x_internal_token != settings.internal_service_token:
        raise HTTPException(status_code=401, detail="Invalid internal token")

    normalized_status = payload.status
    if normalized_status == "error":
        normalized_status = "failed"
    if normalized_status not in {"processing", "completed", "failed"}:
        normalized_status = "processing"

    stage = payload.stage
    if stage == "failed":
        stage = "error"

    video_service = VideoService(db)
    state = video_service.update_processing_state(
        video_id,
        status=normalized_status,
        progress=payload.progress,
        stage=stage,
        message=payload.message or _humanize_stage(stage),
    )
    if not state:
        raise HTTPException(status_code=404, detail="Video not found")

    return ProgressResponse(
        entity_id=video_id,
        status=normalized_status,
        stage=state.current_stage,
        progress=int(state.progress_percent),
        message=state.message or _humanize_stage(state.current_stage),
    )


@router.post("/internal/videos/{video_id}/complete", include_in_schema=False)
async def internal_complete_video(
    video_id: str,
    payload: InternalCompleteRequest,
    db: Session = Depends(get_db),
    x_internal_token: str = Header(default="", alias="X-Internal-Token"),
):
    settings = get_settings()
    if x_internal_token != settings.internal_service_token:
        raise HTTPException(status_code=401, detail="Invalid internal token")

    video_service = VideoService(db)
    video = video_service.get_video_by_id(video_id)
    if not video:
        raise HTTPException(status_code=404, detail="Video not found")

    if payload.status == "failed":
        video_service.update_processing_state(
            video_id,
            status="failed",
            progress=100,
            stage="error",
            message="Falha no processamento",
        )
        return {"status": "failed", "video_id": video_id}

    video_service.update_video(
        video_id,
        title=payload.title,
        duration=payload.duration,
        summary=payload.summary,
        status="completed",
        progress=100,
    )
    logger.info(f"[{video_id}] Video processing completed via queue consumer")

    if video.user_id:
        from domain.auth.models import User
        user = db.query(User).filter(User.id == video.user_id).first()
        if user:
            xp_gain = max(10, int(payload.duration / 60) * 10) if payload.duration else 10
            user.xp = (user.xp or 0) + xp_gain
            user.level = max(1, (user.xp // 100) + 1)
            db.commit()
            logger.info(f"User {user.id} gained {xp_gain} XP for video {video_id} (total: {user.xp}, level: {user.level})")

            prefs = getattr(user, "preferences", None) or {}
            if isinstance(prefs, dict) and prefs.get("auto_flashcards"):
                logger.info(f"Auto-generating flashcards for video {video_id}")
                await publish_flashcard_generation(video_id, payload.summary, payload.duration)

    return {"status": "completed", "video_id": video_id}


@router.post("/internal/videos/{video_id}/flashcards/complete", include_in_schema=False)
async def internal_flashcards_complete(
    video_id: str,
    payload: InternalFlashcardCompleteRequest,
    db: Session = Depends(get_db),
    x_internal_token: str = Header(default="", alias="X-Internal-Token"),
):
    settings = get_settings()
    if x_internal_token != settings.internal_service_token:
        raise HTTPException(status_code=401, detail="Invalid internal token")

    video = db.query(VideoModel).filter(VideoModel.id == video_id).first()
    if not video:
        raise HTTPException(status_code=404, detail="Video not found")

    for card in payload.flashcards:
        question = (card.question or "").strip()
        answer = (card.answer or "").strip()
        if not question or not answer:
            continue
        db.add(FlashcardModel(video_id=video_id, question=question, answer=answer, viewed=False))
    db.commit()

    _update_flashcard_state(
        db, video_id,
        status="completed", progress=100, stage="completed",
        message="Flashcards prontos.",
    )
    logger.info(f"[{video_id}] Flashcards saved ({len(payload.flashcards)} cards)")

    study_state = db.query(VideoStudyStatus).filter(
        VideoStudyStatus.video_id == video_id,
        VideoStudyStatus.status == "generating",
        VideoStudyStatus.flashcards_status == "pending",
    ).first()
    if study_state:
        study_state.flashcards_status = "completed"
        db.commit()

        summary = (video.summary or "").strip()
        if summary:
            existing_quiz = db.query(QuizQuestionModel).filter(
                QuizQuestionModel.video_id == video_id
            ).first()
            if not existing_quiz:
                duration_minutes = video.duration / 60.0
                await publish_quiz_generation(video_id, summary, duration_minutes)
            else:
                study_state.quiz_status = "completed"
                study_state.status = "completed"
                study_state.completed_at = datetime.now(timezone.utc)
                db.commit()

    return {"status": "completed", "video_id": video_id}


@router.post("/internal/videos/{video_id}/quiz/complete", include_in_schema=False)
async def internal_quiz_complete(
    video_id: str,
    payload: InternalQuizCompleteRequest,
    db: Session = Depends(get_db),
    x_internal_token: str = Header(default="", alias="X-Internal-Token"),
):
    settings = get_settings()
    if x_internal_token != settings.internal_service_token:
        raise HTTPException(status_code=401, detail="Invalid internal token")

    video = db.query(VideoModel).filter(VideoModel.id == video_id).first()
    if not video:
        raise HTTPException(status_code=404, detail="Video not found")

    for q in payload.questions:
        statement = (q.statement_text or "").strip()
        explanation = (q.explanation or "").strip()
        if not statement or not explanation or not isinstance(q.correct_answer, bool):
            continue
        db.add(QuizQuestionModel(
            video_id=video_id,
            statement_text=statement,
            correct_answer=q.correct_answer,
            explanation=explanation,
        ))
    db.commit()
    logger.info(f"[{video_id}] Quiz saved ({len(payload.questions)} questions)")

    study_state = db.query(VideoStudyStatus).filter(
        VideoStudyStatus.video_id == video_id,
        VideoStudyStatus.status == "generating",
    ).first()
    if study_state:
        study_state.quiz_status = "completed"
        if study_state.flashcards_status == "completed":
            study_state.status = "completed"
            study_state.completed_at = datetime.now(timezone.utc)
        db.commit()

    return {"status": "completed", "video_id": video_id}


@router.post("/videos/{video_id}/flashcards", response_model=ProcessingStatusResponse)
async def generate_video_flashcards(
    video_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    video = db.query(VideoModel).filter(VideoModel.id == video_id).first()
    if not video:
        raise HTTPException(status_code=404, detail="Video not found")
    if video.user_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized")
    existing = db.query(FlashcardModel).filter(FlashcardModel.video_id == video_id).order_by(FlashcardModel.id.asc()).all()
    if existing:
        _update_flashcard_state(
            db,
            video_id,
            status="completed",
            progress=100,
            stage="completed",
            message="Flashcards prontos.",
        )
        return ProcessingStatusResponse(
            entity_id=video_id,
            status="completed",
            progress=100,
            stage="completed",
            message="Flashcards prontos.",
        )

    summary = (video.summary or "").strip()
    if not summary:
        raise HTTPException(status_code=400, detail="Video summary is not available yet")

    current_state = _get_or_create_flashcard_state(db, video_id)
    if current_state.flashcard_status == "generating":
        return ProcessingStatusResponse(
            entity_id=video_id,
            status="generating",
            progress=int(current_state.progress_percent or 0),
            stage=current_state.current_stage or "generating_flashcards",
            message=current_state.message or "Generating flashcards...",
        )

    _update_flashcard_state(
        db,
        video_id,
        status="generating",
        progress=5,
        stage="generating_flashcards",
        message="Generating flashcards...",
        error_message=None,
    )

    await publish_flashcard_generation(video_id, summary, video.duration)

    return ProcessingStatusResponse(
        entity_id=video_id,
        status="generating",
        progress=5,
        stage="generating_flashcards",
        message="Generating flashcards...",
    )


@router.get("/videos/{video_id}/flashcards/status", response_model=ProcessingStatusResponse)
async def get_video_flashcards_status(
    video_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    video = db.query(VideoModel).filter(VideoModel.id == video_id).first()
    if not video:
        raise HTTPException(status_code=404, detail="Video not found")
    if video.user_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized")

    existing = db.query(FlashcardModel).filter(FlashcardModel.video_id == video_id).first()
    if existing:
        return ProcessingStatusResponse(
            entity_id=video_id,
            status="completed",
            progress=100,
            stage="completed",
            message="Flashcards prontos.",
        )

    state = db.query(VideoFlashcardStatus).filter(VideoFlashcardStatus.video_id == video_id).first()
    if not state:
        return ProcessingStatusResponse(
            entity_id=video_id,
            status="not_started",
            progress=0,
            stage="not_started",
            message="Flashcards ainda não iniciados.",
        )

    message = state.message or (state.error_message if state.flashcard_status == "failed" else "Generating flashcards...")
    return ProcessingStatusResponse(
        entity_id=video_id,
        status=state.flashcard_status,
        progress=int(state.progress_percent or 0),
        stage=state.current_stage or state.flashcard_status,
        message=message or "",
    )


@router.get("/videos/{video_id}/flashcards", response_model=FlashcardListResponse)
async def get_video_flashcards(
    video_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    video = db.query(VideoModel).filter(VideoModel.id == video_id).first()
    if not video:
        raise HTTPException(status_code=404, detail="Video not found")
    if video.user_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized")

    flashcards = db.query(FlashcardModel).filter(FlashcardModel.video_id == video_id).order_by(FlashcardModel.id.asc()).all()
    return _serialize_flashcards(video_id, flashcards)


@router.post("/videos/{video_id}/flashcards/{flashcard_id}/viewed", response_model=FlashcardResponse)
async def mark_flashcard_viewed(
    video_id: str,
    flashcard_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    video = db.query(VideoModel).filter(VideoModel.id == video_id).first()
    if not video:
        raise HTTPException(status_code=404, detail="Video not found")
    if video.user_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized")

    flashcard = (
        db.query(FlashcardModel)
        .filter(FlashcardModel.id == flashcard_id, FlashcardModel.video_id == video_id)
        .first()
    )
    if not flashcard:
        raise HTTPException(status_code=404, detail="Flashcard not found")

    if not flashcard.viewed:
        flashcard.viewed = True
        current_user.xp = (current_user.xp or 0) + 5
        current_user.level = max(1, (current_user.xp // 100) + 1)
        db.commit()
        db.refresh(flashcard)

    return FlashcardResponse.model_validate(flashcard, from_attributes=True)


@router.post("/videos/{video_id}/flashcards/restart-session", response_model=FlashcardListResponse)
async def restart_flashcard_session(
    video_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    video = db.query(VideoModel).filter(VideoModel.id == video_id).first()
    if not video:
        raise HTTPException(status_code=404, detail="Video not found")
    if video.user_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized")

    cards = db.query(FlashcardModel).filter(FlashcardModel.video_id == video_id).all()
    for card in cards:
        card.viewed = False
    db.commit()

    refreshed_cards = (
        db.query(FlashcardModel)
        .filter(FlashcardModel.video_id == video_id)
        .order_by(FlashcardModel.id.asc())
        .all()
    )

    return _serialize_flashcards(video_id, refreshed_cards)


@router.get("/videos/{video_id}/pdf")
async def download_video_pdf(
    video_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    video = db.query(VideoModel).filter(VideoModel.id == video_id).first()
    if not video:
        raise HTTPException(status_code=404, detail="Video not found")
    if video.user_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized")
    if not video.summary:
        raise HTTPException(status_code=400, detail="Video summary is empty")

    pdf_bytes = build_summary_pdf_bytes(video.title, video.summary, video.created_at)
    filename = f"resumo-{video_id}.pdf"

    return StreamingResponse(
        BytesIO(pdf_bytes),
        media_type="application/pdf",
        headers={"Content-Disposition": f"attachment; filename={filename}"},
    )


@router.post("/videos/{video_id}/share")
async def share_video_by_email(
    video_id: str,
    request: ShareVideoRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    video = db.query(VideoModel).filter(VideoModel.id == video_id).first()
    if not video:
        raise HTTPException(status_code=404, detail="Video not found")
    if video.user_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized")
    if not video.summary:
        raise HTTPException(status_code=400, detail="Video summary is empty")

    temp_pdf = tempfile.NamedTemporaryFile(suffix=".pdf", delete=False)
    temp_pdf_path = temp_pdf.name
    temp_pdf.close()

    try:
        pdf_bytes = build_summary_pdf_bytes(video.title, video.summary, video.created_at)
        with open(temp_pdf_path, "wb") as f:
            f.write(pdf_bytes)

        send_summary_pdf_email(request.email, video.title, temp_pdf_path)
        return {"shared": True, "message": "Resumo enviado por email com sucesso"}
    except RuntimeError as e:
        raise HTTPException(status_code=503, detail=str(e))
    except Exception as e:
        logger.error(f"Failed to share video {video_id} by email: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail="Failed to send summary by email")
    finally:
        if os.path.exists(temp_pdf_path):
            os.remove(temp_pdf_path)


@router.get("/videos/{video_id}", response_model=VideoResponse)
async def get_video(
    video_id: str, 
    db: Session = Depends(get_db),
    current_user: Optional[User] = Depends(get_current_user)
):
    video_service = VideoService(db)
    video = video_service.get_video_by_id(video_id)
    if not video:
        raise HTTPException(status_code=404, detail="Video not found")
    
    if current_user and video.user_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized to view this video")
        
    return VideoResponse.from_orm(video)


@router.delete("/videos/{video_id}", response_model=DeleteResponse)
async def delete_video(
    video_id: str, 
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    video_service = VideoService(db)
    success = video_service.delete_video_by_id(video_id, user_id=current_user.id)
    if not success:
        raise HTTPException(status_code=404, detail="Video not found or access denied")
    
    return DeleteResponse(
        deleted=True,
        message=f"Video {video_id} moved to trash (expires in 5 days)"
    )


@router.post("/videos/{video_id}/restore", response_model=VideoResponse)
async def restore_video(
    video_id: str, 
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    video_service = VideoService(db)
    restored = video_service.restore_video(video_id, user_id=current_user.id)
    if not restored:
        raise HTTPException(status_code=404, detail="Video not found in trash")
    
    return VideoResponse(**restored.to_dict())


@router.post("/videos/{video_id}/generate-study", response_model=StudyStatusResponse)
async def generate_study(
    video_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    video = db.query(VideoModel).filter(VideoModel.id == video_id).first()
    if not video:
        raise HTTPException(status_code=404, detail="Video not found")
    if video.user_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized")

    summary = (video.summary or "").strip()
    if not summary:
        raise HTTPException(status_code=400, detail="Video summary is not available yet")

    state = db.query(VideoStudyStatus).filter(VideoStudyStatus.video_id == video_id).first()
    if state and state.status == "generating":
        return StudyStatusResponse(
            entity_id=video_id,
            status=state.status,
            flashcards_status=state.flashcards_status,
            quiz_status=state.quiz_status,
            error_message=state.error_message,
        )

    if state and state.status == "completed":
        return StudyStatusResponse(
            entity_id=video_id,
            status="completed",
            flashcards_status=state.flashcards_status,
            quiz_status=state.quiz_status,
        )

    if not state:
        state = VideoStudyStatus(video_id=video_id, status="not_started")
        db.add(state)
        db.commit()
        db.refresh(state)

    state.status = "generating"
    state.flashcards_status = "pending"
    state.quiz_status = "pending"
    state.error_message = None
    state.completed_at = None
    state.started_at = datetime.now(timezone.utc)
    db.commit()

    existing_flashcards = db.query(FlashcardModel).filter(
        FlashcardModel.video_id == video_id
    ).first()

    if existing_flashcards:
        state.flashcards_status = "completed"
        existing_quiz = db.query(QuizQuestionModel).filter(
            QuizQuestionModel.video_id == video_id
        ).first()
        if existing_quiz:
            state.quiz_status = "completed"
            state.status = "completed"
            state.completed_at = datetime.now(timezone.utc)
        else:
            duration_minutes = video.duration / 60.0
            await publish_quiz_generation(video_id, summary, duration_minutes)
        db.commit()
    else:
        await publish_flashcard_generation(video_id, summary, video.duration)

    return StudyStatusResponse(
        entity_id=video_id,
        status=state.status,
        flashcards_status=state.flashcards_status,
        quiz_status=state.quiz_status,
    )


@router.get("/videos/{video_id}/study/status", response_model=StudyStatusResponse)
async def get_study_status(
    video_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    video = db.query(VideoModel).filter(VideoModel.id == video_id).first()
    if not video:
        raise HTTPException(status_code=404, detail="Video not found")
    if video.user_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized")

    state = db.query(VideoStudyStatus).filter(VideoStudyStatus.video_id == video_id).first()
    if not state:
        return StudyStatusResponse(
            entity_id=video_id,
            status="not_started",
            flashcards_status="pending",
            quiz_status="pending",
        )

    return StudyStatusResponse(
        entity_id=video_id,
        status=state.status,
        flashcards_status=state.flashcards_status,
        quiz_status=state.quiz_status,
        error_message=state.error_message,
    )


@router.post("/videos/{video_id}/quiz/attempt", response_model=QuizAttemptResponse)
async def start_quiz_attempt(
    video_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    video = db.query(VideoModel).filter(VideoModel.id == video_id).first()
    if not video:
        raise HTTPException(status_code=404, detail="Video not found")
    if video.user_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized")

    questions = (
        db.query(QuizQuestionModel)
        .filter(QuizQuestionModel.video_id == video_id)
        .all()
    )
    if not questions:
        raise HTTPException(status_code=404, detail="No quiz questions available for this video")

    attempt = QuizAttemptModel(
        video_id=video_id,
        user_id=current_user.id,
    )
    db.add(attempt)
    db.commit()
    db.refresh(attempt)

    shuffled = list(questions)
    random.shuffle(shuffled)

    return QuizAttemptResponse(
        attempt_id=attempt.id,
        video_id=video_id,
        count=len(shuffled),
        questions=[
            QuizQuestionResponse(
                id=q.id,
                video_id=q.video_id,
                statement_text=q.statement_text,
                created_at=q.created_at,
            )
            for q in shuffled
        ],
    )


@router.post("/videos/{video_id}/quiz/attempt/{attempt_id}/submit", response_model=QuizSubmitResponse)
async def submit_quiz_attempt(
    video_id: str,
    attempt_id: int,
    payload: QuizSubmitRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    video = db.query(VideoModel).filter(VideoModel.id == video_id).first()
    if not video:
        raise HTTPException(status_code=404, detail="Video not found")
    if video.user_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized")

    attempt = (
        db.query(QuizAttemptModel)
        .filter(
            QuizAttemptModel.id == attempt_id,
            QuizAttemptModel.video_id == video_id,
            QuizAttemptModel.user_id == current_user.id,
        )
        .first()
    )
    if not attempt:
        raise HTTPException(status_code=404, detail="Quiz attempt not found")

    question_ids = [a.question_id for a in payload.answers]
    questions = (
        db.query(QuizQuestionModel)
        .filter(QuizQuestionModel.id.in_(question_ids))
        .all()
    )
    question_map = {q.id: q for q in questions}

    correct_count = 0
    incorrect_count = 0
    details: list[QuizAnswerDetail] = []

    for answer_item in payload.answers:
        question = question_map.get(answer_item.question_id)
        if not question:
            continue

        is_correct = answer_item.user_answer == question.correct_answer
        if is_correct:
            correct_count += 1
        else:
            incorrect_count += 1

        db.add(QuizAttemptAnswerModel(
            quiz_attempt_id=attempt.id,
            quiz_question_id=question.id,
            user_answer=answer_item.user_answer,
            is_correct=is_correct,
        ))

        details.append(QuizAnswerDetail(
            question_id=question.id,
            statement_text=question.statement_text,
            correct_answer=question.correct_answer,
            user_answer=answer_item.user_answer,
            is_correct=is_correct,
            explanation=question.explanation,
        ))

    total = correct_count + incorrect_count
    score_percentage = int((correct_count / total) * 100) if total > 0 else 0

    if score_percentage >= 80:
        result = "excellent"
    elif score_percentage >= 60:
        result = "approved"
    else:
        result = "failed"

    attempt.score_percentage = score_percentage
    attempt.correct_count = correct_count
    attempt.incorrect_count = incorrect_count

    # XP do quiz: apenas por novas perguntas acertadas
    total_questions = db.query(QuizQuestionModel).filter(QuizQuestionModel.video_id == video_id).count()
    previously_correct = set()
    if total_questions > 0:
        previous_correct_rows = (
            db.query(QuizAttemptAnswerModel.quiz_question_id)
            .join(QuizAttemptModel)
            .filter(
                QuizAttemptModel.video_id == video_id,
                QuizAttemptModel.user_id == current_user.id,
                QuizAttemptAnswerModel.is_correct == True,
            )
            .distinct()
            .all()
        )
        previously_correct = {row[0] for row in previous_correct_rows}

    new_correct_ids = set()
    for detail in details:
        if detail.is_correct and detail.question_id not in previously_correct:
            new_correct_ids.add(detail.question_id)

    if new_correct_ids:
        xp_gain = len(new_correct_ids) * 10
        current_user.xp = (current_user.xp or 0) + xp_gain
        current_user.level = max(1, (current_user.xp // 100) + 1)
        logger.info(f"User {current_user.id} gained {xp_gain} XP from quiz ({len(new_correct_ids)} new correct)")

    # Bônus por completar TODAS as perguntas (uma única vez na vida)
    all_correct_ids = previously_correct | new_correct_ids
    if total_questions > 0 and len(previously_correct) < total_questions and len(all_correct_ids) >= total_questions:
        bonus_xp = 50
        current_user.xp = (current_user.xp or 0) + bonus_xp
        current_user.level = max(1, (current_user.xp // 100) + 1)
        logger.info(f"User {current_user.id} gained {bonus_xp} XP bonus for completing all quiz questions for video {video_id}")

    db.commit()

    return QuizSubmitResponse(
        attempt_id=attempt.id,
        score_percentage=score_percentage,
        correct_count=correct_count,
        incorrect_count=incorrect_count,
        result=result,
        details=details,
    )

