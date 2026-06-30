import json
import logging
import aio_pika
from core.config import get_settings

logger = logging.getLogger(__name__)

_connection: aio_pika.RobustConnection | None = None

FLASHCARD_QUEUE = "flashcard_generation"
QUIZ_QUEUE = "quiz_generation"


async def get_rabbitmq_connection() -> aio_pika.RobustConnection:
    global _connection
    if _connection is None or _connection.is_closed:
        settings = get_settings()
        _connection = await aio_pika.connect_robust(
            host=settings.rabbitmq_host,
            port=settings.rabbitmq_port,
            login=settings.rabbitmq_user,
            password=settings.rabbitmq_password,
        )
    return _connection


async def _publish(queue_name: str, body: dict) -> None:
    connection = await get_rabbitmq_connection()
    async with connection.channel() as channel:
        await channel.declare_queue(queue_name, durable=True)
        message = aio_pika.Message(
            body=json.dumps(body).encode(),
            delivery_mode=aio_pika.DeliveryMode.PERSISTENT,
        )
        await channel.default_exchange.publish(message, routing_key=queue_name)


async def publish_video_processing(video_id: str, youtube_url: str) -> None:
    settings = get_settings()
    await _publish(settings.rabbitmq_video_queue, {
        "video_id": video_id,
        "youtube_url": youtube_url,
    })
    logger.info(f"[{video_id}] Published to queue '{settings.rabbitmq_video_queue}'")


async def publish_flashcard_generation(video_id: str, summary: str, duration: float) -> None:
    await _publish(FLASHCARD_QUEUE, {
        "video_id": video_id,
        "summary": summary,
        "duration": duration,
    })
    logger.info(f"[{video_id}] Published to queue '{FLASHCARD_QUEUE}'")


async def publish_quiz_generation(video_id: str, summary: str, duration_minutes: float) -> None:
    await _publish(QUIZ_QUEUE, {
        "video_id": video_id,
        "summary": summary,
        "duration_minutes": duration_minutes,
    })
    logger.info(f"[{video_id}] Published to queue '{QUIZ_QUEUE}'")
