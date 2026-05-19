import json
import logging
import re
import zipfile
from io import BytesIO
from datetime import datetime
from fastapi import APIRouter, HTTPException, Depends
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session
from core.database import get_db
from domain.auth.models import User
from domain.auth.schemas import DeleteAccountRequest
from domain.summary.models import Video as VideoModel
from modules.auth.router import get_current_user
from services.auth_service import AuthService
from services.trash_service import TRASH_EXPIRY_DAYS, TrashService

logger = logging.getLogger(__name__)

router = APIRouter(tags=["Privacy"])


@router.get("/users/data-export")
async def export_user_data(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    videos = (
        db.query(VideoModel)
        .filter(VideoModel.user_id == current_user.id)
        .order_by(VideoModel.created_at.desc())
        .all()
    )

    export_payload = {
        "user": {
            "id": current_user.id,
            "email": current_user.email,
            "first_name": current_user.first_name,
            "last_name": current_user.last_name,
            "full_name": current_user.full_name,
            "role": current_user.role,
            "tier": current_user.tier,
            "created_at": current_user.created_at.isoformat() if current_user.created_at else None,
            "is_active": current_user.is_active,
        },
        "metadata": {
            "exported_at": datetime.utcnow().isoformat(),
            "video_count": len(videos),
            "trash_retention_days": TRASH_EXPIRY_DAYS,
        },
        "videos": [
            {
                "id": video.id,
                "title": video.title,
                "duration": video.duration,
                "status": video.status,
                "progress": video.progress,
                "created_at": video.created_at.isoformat() if video.created_at else None,
                "deleted_at": video.deleted_at.isoformat() if video.deleted_at else None,
            }
            for video in videos
        ],
    }

    payload_bytes = json.dumps(export_payload, ensure_ascii=False, indent=2).encode("utf-8")
    filename = f"data-export-user-{current_user.id}.json"

    return StreamingResponse(
        BytesIO(payload_bytes),
        media_type="application/json",
        headers={"Content-Disposition": f"attachment; filename={filename}"},
    )


@router.get("/users/summaries-zip")
async def download_user_summaries_zip(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    videos = (
        db.query(VideoModel)
        .filter(
            VideoModel.user_id == current_user.id,
            VideoModel.deleted_at == None,
            VideoModel.summary != "",
        )
        .order_by(VideoModel.created_at.desc())
        .all()
    )

    zip_buffer = BytesIO()
    with zipfile.ZipFile(zip_buffer, mode="w", compression=zipfile.ZIP_DEFLATED) as zip_file:
        for video in videos:
            clean_title = re.sub(r"[^a-zA-Z0-9\-_ ]", "", (video.title or "").strip())
            clean_title = clean_title.replace(" ", "_")[:80] or video.id
            filename = f"{clean_title}-{video.id}.txt"
            content = (
                f"Título: {video.title}\n"
                f"ID: {video.id}\n"
                f"Criado em: {video.created_at.isoformat() if video.created_at else ''}\n\n"
                f"{video.summary or ''}\n"
            )
            zip_file.writestr(filename, content)

    zip_buffer.seek(0)
    filename = f"summaries-user-{current_user.id}.zip"
    return StreamingResponse(
        zip_buffer,
        media_type="application/zip",
        headers={"Content-Disposition": f"attachment; filename={filename}"},
    )


@router.get("/users/retention-policy")
async def get_retention_policy():
    return {
        "trash_retention_days": TRASH_EXPIRY_DAYS,
        "description": f"Itens removidos ficam na lixeira por até {TRASH_EXPIRY_DAYS} dias.",
    }


@router.delete("/users/me")
async def delete_my_account(
    payload: DeleteAccountRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    if payload.confirm_text.strip().upper() != "EXCLUIR CONTA":
        raise HTTPException(status_code=400, detail="Confirmation text is invalid")

    auth_service = AuthService(db)
    if not auth_service.verify_password(payload.password, current_user.password_hash):
        raise HTTPException(status_code=400, detail="Invalid password")

    user_videos = db.query(VideoModel).filter(VideoModel.user_id == current_user.id).all()
    for video in user_videos:
        db.delete(video)

    trash_service = TrashService(db)
    trash_items = trash_service.get_trash_items(current_user.id)
    for item in trash_items:
        trash_service.delete_permanently(item.get("id", ""), user_id=current_user.id)

    db.delete(current_user)
    db.commit()

    auth_service.revoke_all_sessions(current_user.id, include_current=True)
    return {"deleted": True, "message": "Account deleted permanently"}
