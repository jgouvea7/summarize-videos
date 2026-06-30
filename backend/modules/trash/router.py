import logging
from fastapi import APIRouter, HTTPException, Depends, Query
from sqlalchemy.orm import Session
from domain.summary.schemas import VideoListResponse, VideoResponse, DeleteResponse
from domain.summary.models import Video as VideoModel
from core.database import get_db
from domain.auth.models import User
from modules.auth.router import get_current_user
from services.trash_service import TrashService
from services.video_service import VideoService

logger = logging.getLogger(__name__)

router = APIRouter(tags=["Trash"])


@router.get("/videos/trash", response_model=VideoListResponse)
async def get_trash(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    trash_service = TrashService(db)
    items = trash_service.get_trash_items(user_id=current_user.id)
    items.sort(key=lambda x: x.get('deleted_at', ''), reverse=True)
    
    return VideoListResponse(
        videos=[VideoResponse(**item) for item in items],
        count=len(items)
    )


@router.delete("/videos/{video_id}/permanent", response_model=DeleteResponse)
async def delete_video_permanently(
    video_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    trash_service = TrashService(db)
    success = trash_service.delete_permanently(video_id, user_id=current_user.id)
    if not success:
        raise HTTPException(status_code=404, detail="Video not found in trash")

    return DeleteResponse(deleted=True, message=f"Video {video_id} permanently deleted")


@router.post("/videos/{video_id}/restore", response_model=VideoResponse)
async def restore_video(
    video_id: str, 
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    video_service = VideoService(db)
    restored = video_service.restore_video(video_id, user_id=current_user.id)
    if not restored:
        raise HTTPException(status_code=404, detail="Video not found in trash")
    
    return VideoResponse(**restored.to_dict())
