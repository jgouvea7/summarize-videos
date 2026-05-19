from dataclasses import dataclass
from datetime import datetime
from typing import Optional


@dataclass
class Video:
    id: str
    title: str
    duration: float
    summary: str
    status: str
    progress: int
    created_at: datetime
    user_id: Optional[int] = None
    deleted_at: Optional[datetime] = None
    
    def to_dict(self) -> dict:
        return {
            "id": self.id,
            "title": self.title,
            "duration": self.duration,
            "summary": self.summary,
            "status": self.status,
            "progress": self.progress,
            "created_at": self.created_at.isoformat() if isinstance(self.created_at, datetime) else self.created_at,
            "user_id": self.user_id,
            "deleted_at": self.deleted_at.isoformat() if self.deleted_at else None
        }
    
    @classmethod
    def from_dict(cls, data: dict) -> "Video":
        created_at = data.get("created_at")
        if isinstance(created_at, str):
            created_at = datetime.fromisoformat(created_at)
            
        deleted_at = data.get("deleted_at")
        if isinstance(deleted_at, str):
            deleted_at = datetime.fromisoformat(deleted_at)
            
        return cls(
            id=data["id"],
            title=data["title"],
            duration=float(data["duration"]),
            summary=data["summary"],
            status=data["status"],
            progress=int(data.get("progress", 0)),
            created_at=created_at,
            user_id=data.get("user_id"),
            deleted_at=deleted_at
        )
