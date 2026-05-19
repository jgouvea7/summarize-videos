import redis
import json
from typing import Optional
from datetime import datetime, timedelta
from core.config import get_settings


class RedisClient:
    def __init__(self):
        settings = get_settings()
        self.client = redis.Redis(
            host=settings.redis_host,
            port=settings.redis_port,
            password=settings.redis_password if settings.redis_password else None,
            db=settings.redis_db,
            decode_responses=True
        )
        self.ttl_seconds = settings.cache_ttl_days * 24 * 60 * 60
        self.video_ids_key = "video:ids"
    
    def ping(self) -> bool:
        try:
            return self.client.ping()
        except Exception:
            return False


# Singleton instance
_redis_client: Optional[RedisClient] = None


def get_redis_client() -> RedisClient:
    global _redis_client
    if _redis_client is None:
        _redis_client = RedisClient()
    return _redis_client
