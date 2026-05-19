from pydantic import BaseModel


class FlashcardItem(BaseModel):
    question: str
    answer: str


class FlashcardsRequest(BaseModel):
    video_id: str
    summary: str
    duration: float


class FlashcardsResponse(BaseModel):
    video_id: str
    count: int
    flashcards: list[FlashcardItem]
