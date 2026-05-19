from datetime import datetime, timedelta
from typing import Any, Optional
from jose import JWTError, jwt
from passlib.context import CryptContext
from sqlalchemy.orm import Session
from domain.auth.models import User
from domain.auth.schemas import UserCreate
from core.config import get_settings
from core.redis_client import get_redis_client

settings = get_settings()
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")


class AuthService:
    def __init__(self, db: Session):
        self.db = db
        self.redis_client = get_redis_client().client

    def get_password_hash(self, password: str) -> str:
        import logging
        logger = logging.getLogger(__name__)
        logger.info(f"Hashing password of length: {len(password)}")
        return pwd_context.hash(password)

    def verify_password(self, plain_password: str, hashed_password: str) -> bool:
        return pwd_context.verify(plain_password, hashed_password)

    def create_user(self, user_in: UserCreate) -> User:
        db_user = User(
            email=user_in.email,
            first_name=user_in.first_name,
            last_name=user_in.last_name,
            full_name=user_in.full_name,
            password_hash=self.get_password_hash(user_in.password)
        )
        self.db.add(db_user)
        self.db.commit()
        self.db.refresh(db_user)
        return db_user

    def get_user_by_email(self, email: str) -> Optional[User]:
        return self.db.query(User).filter(User.email == email).first()

    def create_access_token(self, data: dict, expires_delta: Optional[timedelta] = None) -> str:
        to_encode = data.copy()
        if expires_delta:
            expire = datetime.utcnow() + expires_delta
        else:
            expire = datetime.utcnow() + timedelta(minutes=settings.access_token_expire_minutes)
        
        to_encode.update({"exp": expire, "jti": to_encode.get("sub", "") + str(expire.timestamp())})
        encoded_jwt = jwt.encode(to_encode, settings.secret_key, algorithm=settings.algorithm)
        return encoded_jwt

    def decode_token(self, token: str) -> Optional[dict[str, Any]]:
        try:
            return jwt.decode(token, settings.secret_key, algorithms=[settings.algorithm])
        except JWTError:
            return None

    def _session_key(self, jti: str) -> str:
        return f"session:{jti}"

    def _user_sessions_key(self, user_id: int) -> str:
        return f"user:sessions:{user_id}"

    def register_session(self, token: str, user_id: int, ip_address: str = "", user_agent: str = "") -> None:
        payload = self.decode_token(token)
        if not payload:
            return

        jti = payload.get("jti")
        exp = payload.get("exp")
        if not jti or not exp:
            return

        now = datetime.utcnow()
        ttl = int(exp - now.timestamp())
        if ttl <= 0:
            return

        safe_user_agent = (user_agent or "").strip()[:512]
        safe_ip = (ip_address or "").strip()[:128]

        self.redis_client.hset(
            self._session_key(jti),
            mapping={
                "user_id": str(user_id),
                "created_at": now.isoformat(),
                "last_seen_at": now.isoformat(),
                "expires_at": datetime.utcfromtimestamp(exp).isoformat(),
                "ip_address": safe_ip,
                "user_agent": safe_user_agent,
            },
        )
        self.redis_client.expire(self._session_key(jti), ttl)
        self.redis_client.sadd(self._user_sessions_key(user_id), jti)
        self.redis_client.expire(self._user_sessions_key(user_id), ttl)

    def touch_session(self, user_id: int, jti: str) -> None:
        if not self.is_session_active(user_id, jti):
            return
        self.redis_client.hset(self._session_key(jti), "last_seen_at", datetime.utcnow().isoformat())

    def is_session_active(self, user_id: int, jti: str) -> bool:
        return (
            self.redis_client.sismember(self._user_sessions_key(user_id), jti)
            and self.redis_client.exists(self._session_key(jti)) > 0
        )

    def list_user_sessions(self, user_id: int, current_jti: Optional[str] = None) -> list[dict[str, Any]]:
        sessions: list[dict[str, Any]] = []
        user_key = self._user_sessions_key(user_id)
        session_ids = self.redis_client.smembers(user_key)

        for session_id in session_ids:
            session_data = self.redis_client.hgetall(self._session_key(session_id))
            if not session_data:
                self.redis_client.srem(user_key, session_id)
                continue

            created_at_raw = session_data.get("created_at")
            last_seen_raw = session_data.get("last_seen_at") or created_at_raw
            expires_at_raw = session_data.get("expires_at") or created_at_raw
            if not created_at_raw or not last_seen_raw or not expires_at_raw:
                continue

            try:
                created_at = datetime.fromisoformat(created_at_raw)
                last_seen_at = datetime.fromisoformat(last_seen_raw)
                expires_at = datetime.fromisoformat(expires_at_raw)
            except ValueError:
                continue

            sessions.append(
                {
                    "session_id": session_id,
                    "created_at": created_at,
                    "last_seen_at": last_seen_at,
                    "expires_at": expires_at,
                    "ip_address": session_data.get("ip_address", ""),
                    "user_agent": session_data.get("user_agent", ""),
                    "is_current": session_id == current_jti,
                }
            )

        sessions.sort(key=lambda s: s["last_seen_at"], reverse=True)
        return sessions

    def revoke_session(self, user_id: int, jti: str) -> None:
        self.redis_client.delete(self._session_key(jti))
        self.redis_client.srem(self._user_sessions_key(user_id), jti)

    def revoke_all_sessions(self, user_id: int, include_jti: Optional[str] = None, include_current: bool = True) -> int:
        user_key = self._user_sessions_key(user_id)
        session_ids = list(self.redis_client.smembers(user_key))
        revoked = 0

        for session_id in session_ids:
            if not include_current and include_jti and session_id == include_jti:
                continue
            self.redis_client.delete(self._session_key(session_id))
            self.redis_client.srem(user_key, session_id)
            revoked += 1

        return revoked

    def change_password(self, user: User, current_password: str, new_password: str) -> bool:
        if not self.verify_password(current_password, user.password_hash):
            return False
        user.password_hash = self.get_password_hash(new_password)
        self.db.commit()
        self.db.refresh(user)
        return True

    def blacklist_token(self, token: str):
        try:
            payload = jwt.decode(token, settings.secret_key, algorithms=[settings.algorithm])
            jti = payload.get("jti")
            exp = payload.get("exp")
            if jti and exp:
                # Calculate remaining time for the token
                ttl = int(exp - datetime.utcnow().timestamp())
                if ttl > 0:
                    self.redis_client.setex(f"blacklist:{jti}", ttl, "true")
            return True
        except JWTError:
            return False

    def is_token_blacklisted(self, token: str) -> bool:
        try:
            payload = jwt.decode(token, settings.secret_key, algorithms=[settings.algorithm])
            jti = payload.get("jti")
            if jti:
                return self.redis_client.exists(f"blacklist:{jti}") > 0
            return True
        except JWTError:
            return True
