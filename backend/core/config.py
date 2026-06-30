from pydantic_settings import BaseSettings
from functools import lru_cache


class Settings(BaseSettings):
    redis_host: str = "redis"
    redis_port: int = 6379
    redis_password: str = ""
    redis_db: int = 0
    cache_ttl_days: int = 7
    
    postgres_host: str = "db"
    postgres_port: int = 5432
    postgres_user: str = "postgres"
    postgres_password: str = "postgres"
    postgres_db: str = "summarize"
    
    secret_key: str = ""
    algorithm: str = "HS256"
    access_token_expire_minutes: int = 60 * 24  # 1 day
    
    ia_service_url: str = "http://ia-service:8001"
    internal_service_token: str = ""

    rabbitmq_host: str = "rabbitmq"
    rabbitmq_port: int = 5672
    rabbitmq_user: str = "guest"
    rabbitmq_password: str = "guest"
    rabbitmq_video_queue: str = "video_processing"

    smtp_host: str = ""
    smtp_port: int = 587
    smtp_user: str = ""
    smtp_password: str = ""
    smtp_sender: str = "no-reply@summarize.local"
    smtp_use_tls: bool = True
    
    class Config:
        env_file = ".env"
        env_file_encoding = "utf-8"
        case_sensitive = False

    def validate_secrets(self) -> None:
        if not self.secret_key:
            raise ValueError(
                "SECRET_KEY is not set! Set it in .env file. "
                "Generate a strong key with: openssl rand -hex 32"
            )
        if not self.internal_service_token:
            raise ValueError(
                "INTERNAL_SERVICE_TOKEN is not set! Set it in .env file. "
                "Generate a strong token with: openssl rand -hex 32"
            )


@lru_cache()
def get_settings() -> Settings:
    settings = Settings()
    settings.validate_secrets()
    return settings
