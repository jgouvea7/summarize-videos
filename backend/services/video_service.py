import re
from datetime import datetime, timezone
from typing import Optional, List
from urllib.parse import urlparse, parse_qs
from sqlalchemy.orm import Session
from domain.summary.models import Video as VideoModel, VideoProcessingStatus
from domain.summary.entities import Video as VideoEntity
from services.trash_service import TrashService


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


class VideoService:
    def __init__(self, db: Session):
        self.db = db
        self.trash_service = TrashService(db)

    def get_video_by_id(self, video_id: str) -> Optional[VideoModel]:
        return self.db.query(VideoModel).filter(VideoModel.id == video_id).first()

    def get_all_videos(self, user_id: Optional[int] = None, page: int = 1, page_size: int = 20) -> List[VideoModel]:
        query = self.db.query(VideoModel)
        if user_id:
            query = query.filter(VideoModel.user_id == user_id)
        return query.offset((page - 1) * page_size).limit(page_size).all()

    def delete_video_by_id(self, video_id: str, user_id: Optional[int] = None) -> bool:
        video = self.get_video_by_id(video_id)
        if not video:
            return False
        
        if user_id and video.user_id != user_id:
            return False
            
        return self.trash_service.move_to_trash(video_id)

    def restore_video(self, video_id: str, user_id: Optional[int] = None) -> Optional[VideoEntity]:
        return self.trash_service.restore_from_trash(video_id, user_id)

    def create_processing_video(self, video_id: str, title: str, user_id: Optional[int] = None) -> VideoModel:
        video = VideoModel(
            id=video_id,
            title=title,
            duration=0.0,
            summary="",
            status="queued",
            progress=0,
            created_at=datetime.now(timezone.utc),
            user_id=user_id
        )
        self.db.add(video)
        self.db.add(
            VideoProcessingStatus(
                video_id=video_id,
                status="queued",
                progress_percent=0,
                current_stage="waiting",
                message="Aguardando processamento...",
            )
        )
        self.db.commit()
        self.db.refresh(video)
        return video

    def update_video(self, video_id: str, **kwargs):
        video = self.get_video_by_id(video_id)
        if video:
            for key, value in kwargs.items():
                setattr(video, key, value)
            if "status" in kwargs or "progress" in kwargs:
                state = (
                    self.db.query(VideoProcessingStatus)
                    .filter(VideoProcessingStatus.video_id == video_id)
                    .first()
                )
                if not state:
                    state = VideoProcessingStatus(video_id=video_id)
                    self.db.add(state)
                state.status = kwargs.get("status", state.status)
                state.progress_percent = int(kwargs.get("progress", state.progress_percent))
                if state.status == "completed":
                    state.current_stage = "completed"
                    state.message = "Processamento concluído"
                elif state.status in {"failed", "error"}:
                    state.current_stage = "error"
                    state.message = "Falha no processamento"
            self.db.commit()
            self.db.refresh(video)
        return video

    def update_processing_state(
        self,
        video_id: str,
        *,
        status: str,
        progress: int,
        stage: str,
        message: str,
    ) -> Optional[VideoProcessingStatus]:
        video = self.get_video_by_id(video_id)
        if not video:
            return None

        clamped_progress = max(0, min(100, int(progress)))
        video.status = status
        video.progress = clamped_progress

        state = (
            self.db.query(VideoProcessingStatus)
            .filter(VideoProcessingStatus.video_id == video_id)
            .first()
        )
        if not state:
            state = VideoProcessingStatus(video_id=video_id)
            self.db.add(state)
        state.status = status
        state.progress_percent = clamped_progress
        state.current_stage = stage
        state.message = message
        state.updated_at = datetime.now(timezone.utc)
        self.db.commit()
        self.db.refresh(state)
        return state

    def get_processing_state(self, video_id: str) -> Optional[VideoProcessingStatus]:
        return (
            self.db.query(VideoProcessingStatus)
            .filter(VideoProcessingStatus.video_id == video_id)
            .first()
        )
