import logging
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from domain.summary.schemas import StudyListResponse, StudyItemResponse
from domain.summary.models import (
    Video as VideoModel,
    Flashcard as FlashcardModel,
    QuizQuestion as QuizQuestionModel,
    QuizAttempt as QuizAttemptModel,
)
from core.database import get_db
from domain.auth.models import User
from modules.auth.router import get_current_user
import time

logger = logging.getLogger(__name__)

router = APIRouter(tags=["Study"])


@router.get("/studies", response_model=StudyListResponse)
async def list_studies(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    videos = (
        db.query(VideoModel)
        .filter(
            VideoModel.user_id == current_user.id,
            VideoModel.deleted_at == None,
            VideoModel.status == "completed",
        )
        .order_by(VideoModel.created_at.desc())
        .all()
    )

    studies: list[StudyItemResponse] = []
    for video in videos:
        cards = (
            db.query(FlashcardModel)
            .filter(FlashcardModel.video_id == video.id)
            .order_by(FlashcardModel.id.asc())
            .all()
        )
        viewed_cards = sum(1 for c in cards if c.viewed)
        total_cards = len(cards)
        pending_cards = max(0, total_cards - viewed_cards)
        completed = total_cards > 0 and viewed_cards >= total_cards
        last_created_at = max((c.created_at for c in cards), default=None)

        # Quiz metrics
        attempts = (
            db.query(QuizAttemptModel)
            .filter(QuizAttemptModel.video_id == video.id, QuizAttemptModel.user_id == current_user.id)
            .order_by(QuizAttemptModel.created_at.desc())
            .all()
        )
        quiz_attempts_count = len(attempts)
        quiz_last_score = attempts[0].score_percentage if attempts else None
        quiz_best_score = max((a.score_percentage for a in attempts), default=None)
        
        quiz_count = db.query(QuizQuestionModel).filter(QuizQuestionModel.video_id == video.id).count()

        studies.append(
            StudyItemResponse(
                video_id=video.id,
                title=video.title,
                duration=video.duration,
                video_created_at=video.created_at,
                flashcards_created_at=last_created_at,
                flashcard_count=total_cards,
                viewed_cards=viewed_cards,
                pending_cards=pending_cards,
                completed=completed,
                quiz_count=quiz_count,
                quiz_available=quiz_count > 0,
                quiz_last_score=quiz_last_score,
                quiz_best_score=quiz_best_score,
                quiz_attempts_count=quiz_attempts_count,
            )
        )

    studies.sort(key=lambda x: x.flashcards_created_at or x.video_created_at, reverse=True)
    return StudyListResponse(studies=studies, count=len(studies))

