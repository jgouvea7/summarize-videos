import re
from datetime import datetime
from typing import Annotated, List, Optional

from pydantic import (
    BaseModel,
    EmailStr,
    Field,
    AfterValidator,
    model_validator,
)


def validate_password_strength(password: str) -> str:
    if not re.search(r"[a-z]", password):
        raise ValueError("Password must contain at least one lowercase letter.")

    if not re.search(r"[A-Z]", password):
        raise ValueError("Password must contain at least one uppercase letter.")

    if not re.search(r"\d", password):
        raise ValueError("Password must contain at least one number.")

    if not re.search(r"[!@#$%^&*()_+\-=\[\]{};':\"\\|,.<>/?]", password):
        raise ValueError("Password must contain at least one special character.")

    return password


Password = Annotated[
    str,
    Field(min_length=8, max_length=72),
    AfterValidator(validate_password_strength),
]


class UserBase(BaseModel):
    email: EmailStr


class UserCreate(UserBase):
    first_name: Optional[str] = Field(None, min_length=1, max_length=60)
    last_name: Optional[str] = Field(None, max_length=60)
    full_name: Optional[str] = Field(None, min_length=1, max_length=100)
    password: Password
    role: Optional[str] = "usuario"

    @model_validator(mode="before")
    @classmethod
    def normalize_names(cls, data: dict) -> dict:
        first_name = data.get("first_name")
        last_name = data.get("last_name")
        full_name = data.get("full_name")

        if full_name and (not first_name or not last_name):
            parts = full_name.strip().split()
            data["first_name"] = parts[0] if parts else ""
            data["last_name"] = " ".join(parts[1:]) if len(parts) > 1 else ""
        elif first_name and last_name and not full_name:
            data["full_name"] = f"{first_name} {last_name}".strip()

        first_name = data.get("first_name")
        if not first_name or first_name.strip() == "":
            raise ValueError("first_name is required")

        if data.get("last_name") is None:
            data["last_name"] = ""

        if not data.get("full_name"):
            data["full_name"] = f"{data['first_name']} {data['last_name']}".strip()

        return data


class UserLogin(UserBase):
    password: str = Field(..., min_length=6, max_length=72)


class UserResponse(UserBase):
    id: int
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    full_name: str
    role: str
    xp: int
    level: int
    created_at: datetime
    is_active: bool

    class Config:
        from_attributes = True


class UserPreferences(BaseModel):
    email_notifications: bool = True
    auto_flashcards: bool = False

    class Config:
        from_attributes = True


class UserPreferencesUpdate(BaseModel):
    email_notifications: Optional[bool] = None
    auto_flashcards: Optional[bool] = None


class Token(BaseModel):
    access_token: str
    token_type: str


class TokenData(BaseModel):
    email: Optional[str] = None


class ChangePasswordRequest(BaseModel):
    current_password: str = Field(..., min_length=6, max_length=72)
    new_password: Password


class LogoutAllRequest(BaseModel):
    include_current: bool = True


class ActiveSessionResponse(BaseModel):
    session_id: str
    created_at: datetime
    last_seen_at: datetime
    expires_at: datetime
    ip_address: str
    user_agent: str
    is_current: bool = False


class ActiveSessionListResponse(BaseModel):
    sessions: List[ActiveSessionResponse]
    count: int


class DeleteAccountRequest(BaseModel):
    password: str = Field(..., min_length=6, max_length=72)
    confirm_text: str = Field(..., min_length=6, max_length=32)