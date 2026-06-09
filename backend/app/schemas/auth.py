from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator
from typing import Optional

class UserCreate(BaseModel):
    email: EmailStr
    password: str = Field(..., min_length=8, max_length=72)
    display_name: Optional[str] = None
    accept_terms: bool

    @field_validator("accept_terms")
    @classmethod
    def must_accept_terms(cls, value: bool) -> bool:
        if not value:
            raise ValueError("You must accept the Terms of Service")
        return value

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user_id: str
    email: str
    role: str = "user"

class UserResponse(BaseModel):
    id: str
    email: str
    display_name: Optional[str]
    is_active: bool
    role: str

    model_config = ConfigDict(from_attributes=True)

class ChangePasswordRequest(BaseModel):
    current_password: str
    new_password: str = Field(..., min_length=8, max_length=72)

class CurrentUserResponse(BaseModel):
    id: str
    email: str
    display_name: Optional[str]
    is_active: bool
    role: str

    model_config = ConfigDict(from_attributes=True)


class DeleteAccountRequest(BaseModel):
    password: str
    confirm: bool = False

    @field_validator("confirm")
    @classmethod
    def must_confirm_deletion(cls, value: bool) -> bool:
        if not value:
            raise ValueError("You must confirm account deletion")
        return value
