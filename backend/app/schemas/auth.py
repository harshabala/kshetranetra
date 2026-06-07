from pydantic import BaseModel, ConfigDict, EmailStr, Field
from typing import Optional

class UserCreate(BaseModel):
    email: EmailStr
    password: str = Field(..., min_length=8, max_length=72)
    display_name: Optional[str] = None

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
