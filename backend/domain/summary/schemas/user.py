from typing import List

from pydantic import BaseModel, EmailStr


class ActivityPoint(BaseModel):
    date: str
    count: int


class UserStatsResponse(BaseModel):
    total_videos: int
    total_duration: float
    total_time_saved: float
    activity: List[ActivityPoint]
    current_week_total: int = 0
    previous_week_total: int = 0
    week_growth_pct: float = 0.0
    weekly_goal: int = 12
    weekly_progress_pct: float = 0.0
    xp: int = 0
    level: int = 1
    xp_to_next: int = 100


class ShareVideoRequest(BaseModel):
    email: EmailStr

