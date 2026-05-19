from pydantic import BaseModel


class ProgressResponse(BaseModel):
    video_id: str
    stage: str
    progress: int
    message: str
