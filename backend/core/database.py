from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from core.config import get_settings
from core.database_base import Base

# Import models here to ensure they are registered with Base
import domain.auth.models
import domain.summary.models

settings = get_settings()

SQLALCHEMY_DATABASE_URL = f"postgresql://{settings.postgres_user}:{settings.postgres_password}@{settings.postgres_host}:{settings.postgres_port}/{settings.postgres_db}"

engine = create_engine(SQLALCHEMY_DATABASE_URL)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def init_db():
    Base.metadata.create_all(bind=engine)
