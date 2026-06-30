from pydantic import BaseModel


class ProcessingStatusResponse(BaseModel):
    entity_id: str
    status: str
    progress: int
    stage: str
    message: str = ""


class VideoProcessingStatusResponse(ProcessingStatusResponse):
    pass


class ProgressResponse(ProcessingStatusResponse):
    pass


class InternalProgressUpdateRequest(BaseModel):
    status: str
    progress: int
    stage: str
    message: str = ""


class InternalCompleteRequest(BaseModel):
    title: str
    duration: float
    summary: str
    status: str = "completed"


class FlashcardItemSchema(BaseModel):
    question: str
    answer: str


class InternalFlashcardCompleteRequest(BaseModel):
    video_id: str
    flashcards: list[FlashcardItemSchema]


class QuizQuestionItemSchema(BaseModel):
    statement_text: str
    correct_answer: bool
    explanation: str


class InternalQuizCompleteRequest(BaseModel):
    video_id: str
    questions: list[QuizQuestionItemSchema]
