from pydantic import BaseModel

class ProcessRequest(BaseModel):
    youtube_url: str


class ProcessResponse(BaseModel):
    video_id: str
    title: str
    duration: float
    summary: str