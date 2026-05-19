from datetime import datetime
from typing import List, Optional

from pydantic import BaseModel


class StudyItemResponse(BaseModel):
    video_id: str
    title: str
    duration: float
    video_created_at: datetime
    flashcards_created_at: Optional[datetime] = None
    flashcard_count: int
    viewed_cards: int = 0
    pending_cards: int = 0
    completed: bool = False
    quiz_count: int = 0
    quiz_available: bool = False
    quiz_last_score: Optional[int] = None
    quiz_best_score: Optional[int] = None
    quiz_attempts_count: int = 0


class StudyListResponse(BaseModel):
    studies: List[StudyItemResponse]
    count: int

