from datetime import datetime
from typing import List

from pydantic import BaseModel


class FlashcardResponse(BaseModel):
    id: int
    video_id: str
    question: str
    answer: str
    viewed: bool = False
    created_at: datetime

    class Config:
        from_attributes = True


class FlashcardListResponse(BaseModel):
    video_id: str
    count: int
    flashcards: List[FlashcardResponse]

