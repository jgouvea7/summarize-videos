import re
import asyncio
import logging
import os
from urllib.parse import urlparse, parse_qs
from contextlib import asynccontextmanager

from fastapi import FastAPI, HTTPException, Header

from dto.process_dto import ProcessRequest, ProcessResponse
from app.routes import study
from services.pipeline import run_pipeline
from services.queue_consumer import (
    run_queue_consumer,
    handle_video_message,
    handle_flashcard_message,
    handle_quiz_message,
    send_progress as notify_backend_progress,
)
from utils.load_model import preload_model
from prometheus_fastapi_instrumentator import Instrumentator

INTERNAL_TOKEN = os.getenv("INTERNAL_SERVICE_TOKEN", "")

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
)
logger = logging.getLogger("ia-service")

@asynccontextmanager
async def lifespan(app: FastAPI):
    preload_model()
    tasks = [
        asyncio.create_task(run_queue_consumer("video_processing", handle_video_message)),
        asyncio.create_task(run_queue_consumer("flashcard_generation", handle_flashcard_message)),
        asyncio.create_task(run_queue_consumer("quiz_generation", handle_quiz_message)),
    ]
    yield
    for t in tasks:
        t.cancel()
    await asyncio.gather(*tasks, return_exceptions=True)

app = FastAPI(
    title="IA Service",
    description="Microservice for YouTube video AI processing (download, transcription, summarization)",
    version="1.0.0",
    lifespan=lifespan
)

app.include_router(study.router)

Instrumentator().instrument(app).expose(app)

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

    raise ValueError("Could not extract video ID from URL")


@app.get("/health")
async def health_check():
    return {"status": "healthy", "service": "ia-service"}


@app.post("/process", response_model=ProcessResponse)
async def process_video(
    request: ProcessRequest,
    x_internal_token: str = Header(default="", alias="X-Internal-Token"),
):
    import time
    if INTERNAL_TOKEN and x_internal_token != INTERNAL_TOKEN:
        raise HTTPException(status_code=401, detail="Invalid internal token")

    url = request.youtube_url
    start = time.time()
    video_id = "unknown"

    if not (url.startswith("http://") or url.startswith("https://")):
        raise HTTPException(status_code=400, detail="Invalid URL")

    try:
        video_id = extract_video_id(url)
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid YouTube URL")

    try:
        title, duration, summary = await run_pipeline(
            video_id, url, progress_callback=notify_backend_progress,
        )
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
        logger.error(f"[{video_id}] Pipeline failed", exc_info=True)
        try:
            await notify_backend_progress(video_id, "error", 100, "Falha no processamento")
        except Exception:
            pass
        raise HTTPException(status_code=500, detail="Processing failed")



