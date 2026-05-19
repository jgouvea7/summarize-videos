from fastapi import APIRouter, HTTPException
import logging
from dto.flashcards_dto import FlashcardsRequest, FlashcardsResponse, FlashcardItem
from dto.quiz_dto import QuizRequest, QuizResponse, QuizQuestionItem
from services.flashcards import generate_flashcards_from_summary
from services.quiz import generate_quiz_from_summary
import time

logger = logging.getLogger("ia-service")
router = APIRouter(tags=["Study"])

@router.post("/generate-flashcards", response_model=FlashcardsResponse)
async def generate_flashcards(request: FlashcardsRequest):
    start = time.time()
    if not request.summary.strip():
        raise HTTPException(status_code=400, detail="Summary is empty")

    try:
        cards = generate_flashcards_from_summary(request.summary, request.duration)
        return FlashcardsResponse(
            video_id=request.video_id,
            count=len(cards),
            flashcards=[FlashcardItem(**card) for card in cards],
        )
        elapsed = time.time() - start
        minutes = int(elapsed // 60)
        seconds = elapsed % 60
        logger.info(f"Pipeline completed in {minutes}m {seconds:.2f}s")
    except Exception as e:
        logger.error(f"[{request.video_id}] Flashcard generation failed: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail=f"Flashcard generation failed: {str(e)}")

@router.post("/generate-quiz", response_model=QuizResponse)
async def generate_quiz(request: QuizRequest):
    start = time.time()
    if not request.summary.strip():
        raise HTTPException(status_code=400, detail="Summary is empty")

    try:
        questions = generate_quiz_from_summary(request.summary, request.duration_minutes)
        return QuizResponse(
            count=len(questions),
            questions=[QuizQuestionItem(**q) for q in questions],
        )
        elapsed = time.time() - start
        minutes = int(elapsed // 60)
        seconds = elapsed % 60
        logger.info(f"Pipeline completed in {minutes}m {seconds:.2f}s")
    except Exception as e:
        logger.error(f"Quiz generation failed: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail=f"Quiz generation failed: {str(e)}")
