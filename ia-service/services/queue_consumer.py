import json
import os
import time
import logging
import asyncio

import aio_pika
import httpx

from services.pipeline import run_pipeline as run_pipeline_async
from services.flashcards import generate_flashcards_from_summary
from services.quiz import generate_quiz_from_summary

logger = logging.getLogger("ia-service.consumer")


async def _http_post(url: str, payload: dict, timeout: float = 10.0) -> httpx.Response | None:
    internal_token = os.getenv("INTERNAL_SERVICE_TOKEN", "internal-dev-token")
    try:
        async with httpx.AsyncClient(timeout=httpx.Timeout(timeout)) as client:
            response = await client.post(
                url, json=payload,
                headers={"X-Internal-Token": internal_token},
            )
            if response.status_code >= 400:
                logger.warning(f"HTTP POST failed ({response.status_code}): {response.text}")
            return response
    except Exception as exc:
        logger.warning(f"HTTP POST error: {exc}")
        return None


async def send_progress(video_id: str, stage: str, progress: int, message: str) -> None:
    backend_url = os.getenv("BACKEND_INTERNAL_URL", "http://api:8000/api/v1")
    status = "completed" if stage == "completed" else "error" if stage in {"error", "failed"} else "processing"

    logger.info(f"[{video_id}] Progress: {stage} ({progress}%) — {message}")
    await _http_post(
        f"{backend_url}/internal/videos/{video_id}/progress",
        {
            "status": status,
            "progress": max(0, min(100, int(progress))),
            "stage": stage,
            "message": message,
        },
        timeout=5.0,
    )


async def send_completion(video_id: str, **kwargs) -> None:
    backend_url = os.getenv("BACKEND_INTERNAL_URL", "http://api:8000/api/v1")
    status = kwargs.pop("status", "completed")
    payload = {"status": status, **kwargs}

    response = await _http_post(
        f"{backend_url}/internal/videos/{video_id}/complete",
        payload, timeout=10.0,
    )
    if response is not None and response.status_code < 400:
        logger.info(f"[{video_id}] Video completion reported to backend")


async def send_flashcard_completion(video_id: str, flashcards: list[dict]) -> None:
    backend_url = os.getenv("BACKEND_INTERNAL_URL", "http://api:8000/api/v1")
    response = await _http_post(
        f"{backend_url}/internal/videos/{video_id}/flashcards/complete",
        {"video_id": video_id, "flashcards": flashcards},
        timeout=10.0,
    )
    if response is not None and response.status_code < 400:
        logger.info(f"[{video_id}] Flashcard completion reported to backend ({len(flashcards)} cards)")


async def send_quiz_completion(video_id: str, questions: list[dict]) -> None:
    backend_url = os.getenv("BACKEND_INTERNAL_URL", "http://api:8000/api/v1")
    response = await _http_post(
        f"{backend_url}/internal/videos/{video_id}/quiz/complete",
        {"video_id": video_id, "questions": questions},
        timeout=10.0,
    )
    if response is not None and response.status_code < 400:
        logger.info(f"[{video_id}] Quiz completion reported to backend ({len(questions)} questions)")


async def handle_video_message(message: aio_pika.abc.AbstractIncomingMessage) -> None:
    async with message.process():
        body = json.loads(message.body.decode())
        video_id = body["video_id"]
        youtube_url = body["youtube_url"]

        logger.info(f"[{video_id}] Consumer started processing")

        try:
            title, duration, summary = await run_pipeline_async(
                video_id, youtube_url, progress_callback=send_progress,
            )

            await send_progress(video_id, "completed", 100, "Concluído")
            await send_completion(video_id, title=title, duration=duration, summary=summary, status="completed")

            elapsed = time.time() - _start_time
            minutes = int(elapsed // 60)
            seconds = elapsed % 60
            logger.info(f"[{video_id}] Queue processing completed in {minutes}m {seconds:.2f}s")

        except Exception as e:
            logger.error(f"[{video_id}] Queue processing failed: {e}", exc_info=True)
            try:
                await send_progress(video_id, "error", 100, "Falha no processamento")
            except Exception:
                pass
            await send_completion(video_id, title="", duration=0.0, summary="", status="failed")


async def handle_flashcard_message(message: aio_pika.abc.AbstractIncomingMessage) -> None:
    async with message.process():
        body = json.loads(message.body.decode())
        video_id = body["video_id"]
        summary = body["summary"]
        duration = body["duration"]

        logger.info(f"[{video_id}] Flashcard consumer started")

        try:
            cards = await asyncio.to_thread(generate_flashcards_from_summary, summary, duration)
            await send_flashcard_completion(video_id, cards)
        except Exception as e:
            logger.error(f"[{video_id}] Flashcard generation failed: {e}", exc_info=True)
            await send_flashcard_completion(video_id, [])


async def handle_quiz_message(message: aio_pika.abc.AbstractIncomingMessage) -> None:
    async with message.process():
        body = json.loads(message.body.decode())
        video_id = body["video_id"]
        summary = body["summary"]
        duration_minutes = body["duration_minutes"]

        logger.info(f"[{video_id}] Quiz consumer started")

        try:
            questions = await asyncio.to_thread(generate_quiz_from_summary, summary, duration_minutes)
            await send_quiz_completion(video_id, questions)
        except Exception as e:
            logger.error(f"[{video_id}] Quiz generation failed: {e}", exc_info=True)
            await send_quiz_completion(video_id, [])


_start_time: float = 0.0


async def run_queue_consumer(queue_name: str, handler, prefetch: int = 1):
    global _start_time

    host = os.getenv("RABBITMQ_HOST", "rabbitmq")

    while True:
        try:
            connection = await aio_pika.connect_robust(host=host)
            break
        except Exception as e:
            logger.warning(f"RabbitMQ not ready ({e}), retrying in 5s...")
            await asyncio.sleep(5)

    async with connection:
        channel = await connection.channel()
        await channel.set_qos(prefetch_count=prefetch)

        queue = await channel.declare_queue(queue_name, durable=True)
        logger.info(f"Consumer listening on queue '{queue_name}', prefetch={prefetch}")

        async with queue.iterator() as queue_iter:
            async for message in queue_iter:
                _start_time = time.time()
                await handler(message)
