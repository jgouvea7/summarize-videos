import asyncio
import logging
from typing import Callable, Coroutine, Any
from services.download import download_audio, get_audio_duration
from services.transcribe import transcribe_audio
from services.summarize import summarize_text
from utils.cleanup import temporary_workspace

logger = logging.getLogger("ia-service.pipeline")

ProgressCallback = Callable[[str, str, int, str], Coroutine[Any, Any, None]]


async def run_pipeline(
    video_id: str,
    youtube_url: str,
    progress_callback: ProgressCallback | None = None,
) -> tuple[str, float, str]:
    """
    Execute the full video processing pipeline, optionally reporting progress.
    Returns (title, duration_seconds, summary).
    Raises on failure.
    """
    if progress_callback:
        await progress_callback(video_id, "downloading", 15, "Baixando áudio...")

    with temporary_workspace() as workspace:
        logger.info(f"[{video_id}] Downloading audio...")
        audio_path, title = await asyncio.to_thread(download_audio, youtube_url, workspace)

        duration = await asyncio.to_thread(get_audio_duration, audio_path)
        logger.info(f"[{video_id}] Audio duration: {duration:.1f}s")

        if progress_callback:
            await progress_callback(video_id, "transcribing", 30, "Transcrevendo áudio...")

        logger.info(f"[{video_id}] Transcribing audio...")
        transcription = await asyncio.to_thread(transcribe_audio, audio_path)
        logger.info(f"[{video_id}] Transcription complete ({len(transcription)} chars)")

        if progress_callback:
            await progress_callback(video_id, "summarizing", 65, "Gerando resumo...")

        logger.info(f"[{video_id}] Summarizing text...")
        summary = await asyncio.to_thread(summarize_text, transcription, duration)
        logger.info(f"[{video_id}] Summary complete ({len(summary)} chars)")

    return title, duration, summary
