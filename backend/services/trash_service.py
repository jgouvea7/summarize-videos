import json
from datetime import datetime, timedelta, timezone
from typing import Optional, List
from sqlalchemy.orm import Session
from domain.summary.models import Video as VideoModel
from domain.summary.entities import Video as VideoEntity
from core.redis_client import get_redis_client

TRASH_EXPIRY_DAYS = 5
TRASH_KEY_PREFIX = "trash:video:"


class TrashService:
    def __init__(self, db: Session):
        self.db = db
        self.redis_client = get_redis_client().client

    def move_to_trash(self, video_id: str) -> bool:
        video = self.db.query(VideoModel).filter(VideoModel.id == video_id).first()
        if not video:
            return False

        video_entity = VideoEntity(
            id=video.id,
            title=video.title,
            duration=video.duration,
            summary=video.summary,
            status=video.status,
            progress=video.progress,
            created_at=video.created_at,
            user_id=video.user_id,
            deleted_at=datetime.now(timezone.utc)
        )
        
        video_data = video_entity.to_dict()
        
        self.redis_client.setex(
            f"{TRASH_KEY_PREFIX}{video_id}",
            timedelta(days=TRASH_EXPIRY_DAYS),
            json.dumps(video_data)
        )
        
        # Delete from DB
        self.db.delete(video)
        self.db.commit()
        return True

    def restore_from_trash(self, video_id: str, user_id: Optional[int] = None) -> Optional[VideoEntity]:
        trash_key = f"{TRASH_KEY_PREFIX}{video_id}"
        video_data_json = self.redis_client.get(trash_key)

        if not video_data_json:
            return None

        video_data = json.loads(video_data_json)

        if user_id is not None and video_data.get("user_id") != user_id:
            return None

        if "deleted_at" in video_data:
            del video_data["deleted_at"]

        created_at = video_data.get("created_at")
        if isinstance(created_at, str):
            video_data["created_at"] = datetime.fromisoformat(created_at)

        video_model = VideoModel(**video_data)
        self.db.add(video_model)
        self.db.commit()
        self.db.refresh(video_model)

        self.redis_client.delete(trash_key)

        return VideoEntity.from_dict(video_data)

    def delete_permanently(self, video_id: str, user_id: Optional[int] = None) -> bool:
        trash_key = f"{TRASH_KEY_PREFIX}{video_id}"
        video_data_json = self.redis_client.get(trash_key)
        if not video_data_json:
            return False

        if user_id is not None:
            video_data = json.loads(video_data_json)
            if video_data.get("user_id") != user_id:
                return False

        self.redis_client.delete(trash_key)
        return True

    def get_trash_items(self, user_id: int) -> List[dict]:
        items = []
        cursor = 0
        while True:
            cursor, keys = self.redis_client.scan(
                cursor=cursor,
                match=f"{TRASH_KEY_PREFIX}*",
                count=100
            )
            for key in keys:
                data = self.redis_client.get(key)
                if data:
                    item = json.loads(data)
                    if item.get("user_id") == user_id:
                        ttl_seconds = self.redis_client.ttl(key)
                        if ttl_seconds and ttl_seconds > 0:
                            item["days_remaining"] = max(1, int((ttl_seconds + 86399) // 86400))
                        else:
                            item["days_remaining"] = 0
                        items.append(item)
            if cursor == 0:
                break
        return items
