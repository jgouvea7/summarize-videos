import re
import time
import logging
import os
from urllib.parse import urlparse, parse_qs

from fastapi import FastAPI, HTTPException
import httpx

from dto.process_dto import ProcessRequest, ProcessResponse
from app.routes import study
from services.download import download_audio, get_audio_duration
from services.transcribe import transcribe_audio
from services.summarize import summarize_text
from utils.cleanup import temporary_workspace
from utils.load_model import preload_model


logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
)
logger = logging.getLogger("ia-service")


app = FastAPI(
    title="IA Service",
    description="Microservice for YouTube video AI processing (download, transcription, summarization)",
    version="1.0.0",
)

# Register routers
app.include_router(study.router)


@app.on_event("startup")
async def startup_event():
    preload_model()


def extract_video_id(url: str) -> str:
    if "youtu.be/" in url:
        match = re.search(r'youtu\.be/([a-zA-Z0-9_-]+)', url)
        if match:
            return match.group(1)

    if "youtube.com" in url:
        parsed = urlparse(url)
        query_params = parse_qs(parsed.query)
        if 'v' in query_params:
            return query_params['v'][0]

        match = re.search(r'/embed/([a-zA-Z0-9_-]+)', url)
        if match:
            return match.group(1)

    raise ValueError(f"Could not extract video ID from URL: {url}")


@app.get("/health")
async def health_check():
    return {"status": "healthy", "service": "ia-service"}


async def notify_backend_progress(video_id: str, stage: str, progress: int, message: str) -> None:
    backend_url = os.getenv("BACKEND_INTERNAL_URL", "http://api:8000/api/v1")
    internal_token = os.getenv("INTERNAL_SERVICE_TOKEN", "internal-dev-token")
    status = "processing"
    if stage == "completed":
        status = "completed"
    elif stage in {"error", "failed"}:
        status = "error"

    payload = {
        "status": status,
        "progress": max(0, min(100, int(progress))),
        "stage": stage,
        "message": message,
    }

    logger.info(f"[{video_id}] Progress: {stage} ({progress}%) — {message}")
    try:
        async with httpx.AsyncClient(timeout=httpx.Timeout(5.0)) as client:
            response = await client.post(
                f"{backend_url}/internal/videos/{video_id}/progress",
                json=payload,
                headers={"X-Internal-Token": internal_token},
            )
        if response.status_code >= 400:
            logger.warning(
                f"[{video_id}] Backend progress sync failed ({response.status_code}): {response.text}"
            )
    except Exception as exc:
        logger.warning(f"[{video_id}] Backend progress sync error: {exc}")


@app.post("/process", response_model=ProcessResponse)
async def process_video(request: ProcessRequest):
    url = request.youtube_url
    start = time.time()
    video_id = "unknown"

    if not (url.startswith("http://") or url.startswith("https://")):
        raise HTTPException(status_code=400, detail="Invalid URL — must be a YouTube link")

    try:
        video_id = extract_video_id(url)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

    try:
        await notify_backend_progress(video_id, "downloading", 15, "Baixando áudio...")

        with temporary_workspace() as workspace:
            logger.info(f"[{video_id}] Downloading audio...")
            audio_path, title = download_audio(url, workspace)

            duration = get_audio_duration(audio_path)
            logger.info(f"[{video_id}] Audio duration: {duration:.1f}s")

            await notify_backend_progress(video_id, "transcribing", 30, "Transcrevendo áudio...")

            logger.info(f"[{video_id}] Transcribing audio...")
            transcription = transcribe_audio(audio_path)
            logger.info(f"[{video_id}] Transcription complete ({len(transcription)} chars)")

            await notify_backend_progress(video_id, "summarizing", 65, "Gerando resumo...")

            logger.info(f"[{video_id}] Summarizing text...")
            summary = summarize_text(transcription, duration)
            logger.info(f"[{video_id}] Summary complete ({len(summary)} chars)")

        await notify_backend_progress(video_id, "completed", 100, "Concluído")

        elapsed = time.time() - start
        minutes = int(elapsed // 60)
        seconds = elapsed % 60
        logger.info(f"[{video_id}] Pipeline completed in {minutes}m {seconds:.2f}s")

        return ProcessResponse(
            video_id=video_id,
            title=title,
            duration=duration,
            summary=summary,
        )

    except HTTPException:
        if video_id != "unknown":
            try:
                await notify_backend_progress(video_id, "error", 100, "Falha no processamento")
            except Exception:
                pass
        raise
    except Exception as e:
        logger.error(f"[{video_id}] Pipeline failed: {e}", exc_info=True)
        try:
            await notify_backend_progress(video_id, "error", 100, "Falha no processamento")
        except Exception:
            pass
        raise HTTPException(status_code=500, detail=f"Processing failed: {str(e)}")



