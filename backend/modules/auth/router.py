from fastapi import APIRouter, Depends, HTTPException, Request, status
from fastapi.security import OAuth2PasswordBearer
from jose import JWTError, jwt
from sqlalchemy.orm import Session
from core.database import get_db
from core.config import get_settings
from domain.auth.schemas import (
    ActiveSessionListResponse,
    ChangePasswordRequest,
    LogoutAllRequest,
    Token,
    UserCreate,
    UserLogin,
    UserResponse,
    UserPreferences,
    UserPreferencesUpdate,
)
from domain.auth.models import User
from services.auth_service import AuthService
from datetime import datetime, timedelta, timezone

router = APIRouter(prefix="/auth", tags=["Auth"])
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/api/v1/auth/login")
settings = get_settings()


def get_auth_service(db: Session = Depends(get_db)) -> AuthService:
    return AuthService(db)


async def get_current_user(
    token: str = Depends(oauth2_scheme),
    db: Session = Depends(get_db),
    auth_service: AuthService = Depends(get_auth_service)
) -> User:
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )
    
    if auth_service.is_token_blacklisted(token):
        raise credentials_exception

    try:
        payload = jwt.decode(token, settings.secret_key, algorithms=[settings.algorithm])
        email: str = payload.get("sub")
        token_user_id = payload.get("uid")
        token_jti = payload.get("jti")
        if email is None:
            raise credentials_exception
    except JWTError:
        raise credentials_exception

    if token_user_id is not None and token_jti is not None:
        try:
            uid = int(token_user_id)
        except (TypeError, ValueError):
            raise credentials_exception
        if not auth_service.is_session_active(uid, token_jti):
            raise credentials_exception
        auth_service.touch_session(uid, token_jti)

    user = auth_service.get_user_by_email(email)
    if user is None:
        raise credentials_exception
    return user


@router.post("/register", response_model=UserResponse)
def register(user_in: UserCreate, request: Request, db: Session = Depends(get_db)):
    _check_rate_limit(f"register:{request.client.host if request.client else 'unknown'}", max_attempts=3, window_minutes=60)
    auth_service = AuthService(db)
    if auth_service.get_user_by_email(user_in.email):
        raise HTTPException(status_code=400, detail="Email already registered")
    return auth_service.create_user(user_in)


_rate_limit_store: dict = {}

def _check_rate_limit(key: str, max_attempts: int = 5, window_minutes: int = 15) -> None:
    now = datetime.now(timezone.utc)
    window_key = f"{key}:{now.strftime('%Y%m%d%H%M')}"
    attempts = _rate_limit_store.get(window_key, 0)
    if attempts >= max_attempts:
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail="Too many requests. Please try again later.",
        )
    _rate_limit_store[window_key] = attempts + 1


@router.post("/login", response_model=Token)
def login(user_in: UserLogin, request: Request, db: Session = Depends(get_db)):
    _check_rate_limit(f"login:{request.client.host if request.client else 'unknown'}", max_attempts=10, window_minutes=15)
    auth_service = AuthService(db)
    user = auth_service.get_user_by_email(user_in.email)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    if not auth_service.verify_password(user_in.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    access_token = auth_service.create_access_token(data={"sub": user.email, "uid": user.id})
    auth_service.register_session(
        access_token,
        user.id,
        ip_address=request.client.host if request.client else "",
        user_agent=request.headers.get("user-agent", ""),
    )
    return {"access_token": access_token, "token_type": "bearer"}


@router.post("/logout")
def logout(token: str = Depends(oauth2_scheme), db: Session = Depends(get_db)):
    auth_service = AuthService(db)
    payload = auth_service.decode_token(token) or {}
    uid = payload.get("uid")
    jti = payload.get("jti")
    if uid is not None and jti is not None:
        try:
            auth_service.revoke_session(int(uid), str(jti))
        except (TypeError, ValueError):
            pass
    auth_service.blacklist_token(token)
    return {"message": "Successfully logged out"}


@router.get("/me", response_model=UserResponse)
def get_me(current_user: User = Depends(get_current_user)):
    return current_user


@router.get("/me/preferences", response_model=UserPreferences)
def get_my_preferences(current_user: User = Depends(get_current_user)):
    prefs = getattr(current_user, "preferences", None) or {}
    return UserPreferences(**prefs)


@router.patch("/me/preferences", response_model=UserPreferences)
def update_my_preferences(
    payload: UserPreferencesUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    current_prefs = getattr(current_user, "preferences", None) or {}
    if not isinstance(current_prefs, dict):
        current_prefs = {}
        
    update_data = payload.model_dump(exclude_unset=True)
    
    new_prefs = {**current_prefs, **update_data}
    
    current_user.preferences = new_prefs
    
    from sqlalchemy.orm.attributes import flag_modified
    flag_modified(current_user, "preferences")
    
    db.commit()
    db.refresh(current_user)
    
    return UserPreferences(**current_user.preferences)


@router.post("/change-password")
def change_password(
    payload: ChangePasswordRequest,
    request: Request,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    _check_rate_limit(f"change-password:{current_user.id}", max_attempts=3, window_minutes=60)
    auth_service = AuthService(db)
    updated = auth_service.change_password(current_user, payload.current_password, payload.new_password)
    if not updated:
        raise HTTPException(status_code=400, detail="Current password is invalid")
    return {"updated": True, "message": "Password updated successfully"}


@router.get("/sessions", response_model=ActiveSessionListResponse)
def list_sessions(
    token: str = Depends(oauth2_scheme),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    auth_service = AuthService(db)
    decoded = auth_service.decode_token(token) or {}
    current_jti = decoded.get("jti")
    sessions = auth_service.list_user_sessions(current_user.id, str(current_jti) if current_jti else None)
    return {"sessions": sessions, "count": len(sessions)}


@router.delete("/sessions/{session_id}")
def revoke_session(
    session_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    auth_service = AuthService(db)
    auth_service.revoke_session(current_user.id, session_id)
    return {"revoked": True, "message": "Session revoked"}


@router.post("/logout-all")
def logout_all(
    payload: LogoutAllRequest,
    token: str = Depends(oauth2_scheme),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    auth_service = AuthService(db)
    decoded = auth_service.decode_token(token) or {}
    current_jti = decoded.get("jti")
    revoked = auth_service.revoke_all_sessions(
        current_user.id,
        include_jti=str(current_jti) if current_jti else None,
        include_current=payload.include_current,
    )
    if payload.include_current:
        auth_service.blacklist_token(token)
    return {"revoked": revoked, "message": "Sessions revoked"}
