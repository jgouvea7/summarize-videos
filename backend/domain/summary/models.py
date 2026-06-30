from sqlalchemy import Column, String, Float, DateTime, ForeignKey, Integer, Boolean, Index
from sqlalchemy.orm import relationship
from core.database_base import Base
from datetime import datetime



class Video(Base):
    __tablename__ = "videos"

    id = Column(String, primary_key=True)
    title = Column(String, nullable=False)
    duration = Column(Float, nullable=False)
    summary = Column(String, nullable=False)
    status = Column(String, nullable=False)
    progress = Column(Integer, default=0)
    created_at = Column(DateTime, default=datetime.utcnow, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    deleted_at = Column(DateTime, nullable=True)

    __table_args__ = (
        Index("ix_videos_user_id_deleted_at", "user_id", "deleted_at"),
    )

    owner = relationship("User", back_populates="videos")

    flashcards = relationship(
        "Flashcard",
        back_populates="video",
        cascade="all, delete-orphan"
    )

    flashcard_state = relationship(
        "VideoFlashcardStatus",
        back_populates="video",
        uselist=False,
        cascade="all, delete-orphan"
    )

    processing_status = relationship(
        "VideoProcessingStatus",
        back_populates="video",
        uselist=False,
        cascade="all, delete-orphan"
    )

    quiz_questions = relationship(
        "QuizQuestion",
        back_populates="video",
        cascade="all, delete-orphan"
    )

    quiz_attempts = relationship(
        "QuizAttempt",
        back_populates="video",
        cascade="all, delete-orphan"
    )

    study_state = relationship(
        "VideoStudyStatus",
        back_populates="video",
        uselist=False,
        cascade="all, delete-orphan"
    )


class Flashcard(Base):
    __tablename__ = "flashcards"

    id = Column(Integer, primary_key=True)
    video_id = Column(
        String,
        ForeignKey("videos.id", ondelete="CASCADE"),
        nullable=False,
        index=True
    )
    question = Column(String, nullable=False)
    answer = Column(String, nullable=False)
    viewed = Column(Boolean, default=False, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)

    __table_args__ = (
        Index("ix_flashcards_video_id_viewed", "video_id", "viewed"),
    )

    video = relationship("Video", back_populates="flashcards")


class VideoProcessingStatus(Base):
    __tablename__ = "video_processing_status"

    video_id = Column(
        String,
        ForeignKey("videos.id", ondelete="CASCADE"),
        primary_key=True,
        index=True
    )
    status = Column(String, nullable=False, default="processing")
    progress_percent = Column(Integer, nullable=False, default=0)
    current_stage = Column(String, nullable=False, default="waiting")
    message = Column(String, nullable=False, default="")
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    video = relationship("Video", back_populates="processing_status")


class VideoFlashcardStatus(Base):
    __tablename__ = "video_flashcard_status"

    video_id = Column(
        String,
        ForeignKey("videos.id", ondelete="CASCADE"),
        primary_key=True,
        index=True
    )
    flashcard_status = Column(String, nullable=False, default="not_started")
    progress_percent = Column(Integer, nullable=False, default=0)
    current_stage = Column(String, nullable=True, default=None)
    message = Column(String, nullable=True, default=None)
    error_message = Column(String, nullable=True, default=None)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    video = relationship("Video", back_populates="flashcard_state")


class QuizQuestion(Base):
    __tablename__ = "quiz_questions"

    id = Column(Integer, primary_key=True)
    video_id = Column(
        String,
        ForeignKey("videos.id", ondelete="CASCADE"),
        nullable=False,
        index=True
    )
    statement_text = Column(String, nullable=False)
    correct_answer = Column(Boolean, nullable=False)
    explanation = Column(String, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)

    video = relationship("Video", back_populates="quiz_questions")


class QuizAttempt(Base):
    __tablename__ = "quiz_attempts"

    id = Column(Integer, primary_key=True)
    video_id = Column(
        String,
        ForeignKey("videos.id", ondelete="CASCADE"),
        nullable=False,
        index=True
    )
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    score_percentage = Column(Integer, nullable=False, default=0)
    correct_count = Column(Integer, default=0)
    incorrect_count = Column(Integer, default=0)
    created_at = Column(DateTime, default=datetime.utcnow)

    __table_args__ = (
        Index("ix_quiz_attempts_video_id_user_id", "video_id", "user_id"),
    )

    video = relationship("Video", back_populates="quiz_attempts")
    answers = relationship(
        "QuizAttemptAnswer",
        back_populates="attempt",
        cascade="all, delete-orphan"
    )


class QuizAttemptAnswer(Base):
    __tablename__ = "quiz_attempt_answers"

    id = Column(Integer, primary_key=True)
    quiz_attempt_id = Column(
        Integer,
        ForeignKey("quiz_attempts.id", ondelete="CASCADE"),
        nullable=False,
        index=True
    )
    quiz_question_id = Column(
        Integer,
        ForeignKey("quiz_questions.id", ondelete="CASCADE"),
        nullable=False
    )
    user_answer = Column(Boolean, nullable=False)
    is_correct = Column(Boolean, nullable=False)

    attempt = relationship("QuizAttempt", back_populates="answers")
    question = relationship("QuizQuestion")


class VideoStudyStatus(Base):
    __tablename__ = "video_study_status"

    video_id = Column(
        String,
        ForeignKey("videos.id", ondelete="CASCADE"),
        primary_key=True,
        index=True
    )
    flashcards_status = Column(String, nullable=False, default="pending")
    quiz_status = Column(String, nullable=False, default="pending")
    status = Column(String, nullable=False, default="not_started")
    error_message = Column(String, nullable=True)
    started_at = Column(DateTime, default=datetime.utcnow)
    completed_at = Column(DateTime, nullable=True)

    video = relationship("Video", back_populates="study_state")