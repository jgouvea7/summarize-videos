from pydantic import BaseModel


class ProcessingStatusResponse(BaseModel):
    entity_id: str
    status: str
    progress: int
    stage: str
    message: str = ""


class VideoProcessingStatusResponse(ProcessingStatusResponse):
    pass


class ProgressResponse(ProcessingStatusResponse):
    pass


class InternalProgressUpdateRequest(BaseModel):
    status: str
    progress: int
    stage: str
    message: str = ""
