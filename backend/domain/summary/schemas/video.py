from datetime import datetime
from typing import List, Optional

from pydantic import BaseModel, field_validator


class VideoSummarizeRequest(BaseModel):
    url: str

    @field_validator("url")
    @classmethod
    def validate_youtube_url(cls, v: str) -> str:
        if not (v.startswith("http://") or v.startswith("https://")):
            raise ValueError("URL must start with http:// or https://")
        if "youtube.com" not in v and "youtu.be" not in v:
            raise ValueError("URL must be a YouTube link")
        return v


class VideoDataResponse(BaseModel):
    id: str
    title: str
    duration: float
    summary: str
    created_at: datetime
    deleted_at: Optional[datetime] = None
    days_remaining: Optional[int] = None

    class Config:
        from_attributes = True


class VideoResponse(VideoDataResponse):
    status: str
    progress: int = 0


class VideoListResponse(BaseModel):
    videos: List[VideoResponse]
    count: int


class DeleteResponse(BaseModel):
    deleted: bool = True
    message: Optional[str] = None


class DeleteAllResponse(BaseModel):
    deleted_count: int
    message: Optional[str] = None

