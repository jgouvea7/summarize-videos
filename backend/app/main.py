from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
import traceback
import logging
from modules.auth.router import router as auth_router
from modules.summary.router import router as summary_router
from modules.privacy.router import router as privacy_router
from modules.study.router import router as study_router
from modules.trash.router import router as trash_router
from core.database import init_db
from prometheus_fastapi_instrumentator import Instrumentator

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

app = FastAPI(
    title="Grimoire API",
    description="API for video summarization with PostgreSQL and Redis",
    version="2.0.0"
)

origins = [
    "http://localhost:3001",
    "http://127.0.0.1:3001",
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type", "X-Internal-Token"],
)

Instrumentator().instrument(app).expose(app)


@app.exception_handler(Exception)
async def global_exception_handler(request, exc: Exception):
    logger.error("Global error handler caught an unexpected exception")
    logger.error(traceback.format_exc())
    return JSONResponse(
        status_code=500,
        content={"detail": "Internal Server Error"},
    )


app.include_router(auth_router, prefix="/api/v1")
app.include_router(trash_router, prefix="/api/v1")
app.include_router(summary_router, prefix="/api/v1")
app.include_router(privacy_router, prefix="/api/v1")
app.include_router(study_router, prefix="/api/v1")


@app.on_event("startup")
async def startup_event():
    logger.info("Starting up API...")
    try:
        init_db()
        logger.info("Database initialized")
    except Exception as e:
        logger.error(f"Failed to initialize database: {e}")


@app.on_event("shutdown")
async def shutdown_event():
    logger.info("Shutting down API...")
