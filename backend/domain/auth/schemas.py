from pydantic import BaseModel, EmailStr, Field, model_validator
from typing import Optional, List
from datetime import datetime


class UserBase(BaseModel):
    email: EmailStr


class UserCreate(UserBase):
    first_name: Optional[str] = Field(None, min_length=1, max_length=60)
    last_name: Optional[str] = Field(None, min_length=1, max_length=60)
    full_name: Optional[str] = Field(None, min_length=1, max_length=100)
    password: str = Field(..., min_length=6, max_length=72, pattern="^[a-zA-Z0-9]+$")
    role: Optional[str] = "usuario"
    tier: Optional[int] = 1

    @model_validator(mode="after")
    def normalize_names(self):
        if (self.first_name and self.last_name) and not self.full_name:
            self.full_name = f"{self.first_name} {self.last_name}".strip()
        elif self.full_name and (not self.first_name or not self.last_name):
            parts = self.full_name.strip().split()
            self.first_name = parts[0] if parts else ""
            self.last_name = " ".join(parts[1:]) if len(parts) > 1 else ""

        if not self.first_name or self.first_name.strip() == "":
            raise ValueError("first_name is required")
        if self.last_name is None:
            self.last_name = ""
        if not self.full_name:
            self.full_name = f"{self.first_name} {self.last_name}".strip()
        return self


class UserLogin(UserBase):
    password: str = Field(..., min_length=6, max_length=72)


class UserResponse(UserBase):
    id: int
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    full_name: str
    role: str
    tier: int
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
    new_password: str = Field(..., min_length=6, max_length=72, pattern="^[a-zA-Z0-9]+$")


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
