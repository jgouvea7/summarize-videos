from datetime import datetime
from typing import List, Optional

from pydantic import BaseModel


class QuizQuestionResponse(BaseModel):
    id: int
    video_id: str
    statement_text: str
    created_at: datetime

    class Config:
        from_attributes = True


class QuizQuestionWithAnswer(BaseModel):
    id: int
    video_id: str
    statement_text: str
    correct_answer: bool
    explanation: str
    created_at: datetime

    class Config:
        from_attributes = True


class QuizAttemptResponse(BaseModel):
    attempt_id: int
    video_id: str
    questions: List[QuizQuestionResponse]
    count: int


class QuizAnswerItem(BaseModel):
    question_id: int
    user_answer: bool


class QuizSubmitRequest(BaseModel):
    answers: List[QuizAnswerItem]


class QuizAnswerDetail(BaseModel):
    question_id: int
    statement_text: str
    correct_answer: bool
    user_answer: bool
    is_correct: bool
    explanation: str


class QuizSubmitResponse(BaseModel):
    attempt_id: int
    score_percentage: int
    correct_count: int
    incorrect_count: int
    result: str
    details: List[QuizAnswerDetail]


class StudyStatusResponse(BaseModel):
    entity_id: str
    status: str
    flashcards_status: str
    quiz_status: str
    error_message: Optional[str] = None

    class Config:
        from_attributes = True
