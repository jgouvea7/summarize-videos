from pydantic import BaseModel


class QuizQuestionItem(BaseModel):
    statement_text: str
    correct_answer: bool
    explanation: str


class QuizRequest(BaseModel):
    summary: str
    duration_minutes: float


class QuizResponse(BaseModel):
    count: int
    questions: list[QuizQuestionItem]
