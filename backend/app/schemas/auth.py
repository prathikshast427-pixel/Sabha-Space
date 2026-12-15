from datetime import datetime
from typing import Optional
from pydantic import BaseModel, EmailStr, Field

from app.models.user import UserRole, VerificationStatus


class BaseRegisterRequest(BaseModel):
    full_name: str = Field(..., min_length=2, max_length=120)
    email: EmailStr
    phone: Optional[str] = Field(default=None, max_length=30)
    password: str = Field(..., min_length=8, max_length=128)
    city: Optional[str] = Field(default=None, max_length=100)


class CustomerRegisterRequest(BaseRegisterRequest):
    pass


class OwnerRegisterRequest(BaseRegisterRequest):
    organization_name: str = Field(..., min_length=2, max_length=180)


class ManagerRegisterRequest(BaseRegisterRequest):
    organization_name: Optional[str] = Field(
        default=None, max_length=180, description="Optional trust or hall group reference"
    )


class AdminSetupRequest(BaseRegisterRequest):
    pass


class LoginRequest(BaseModel):
    email: EmailStr
    password: str = Field(..., min_length=1, max_length=128)


class UserOut(BaseModel):
    id: int
    full_name: str
    email: EmailStr
    phone: Optional[str]
    role: UserRole
    verification_status: VerificationStatus
    city: Optional[str]
    organization_name: Optional[str]
    is_active: bool
    created_at: datetime

    model_config = {"from_attributes": True}


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    expires_at: datetime
    user: UserOut


class LogoutResponse(BaseModel):
    success: bool = True
    message: str = "Logged out successfully. Token has been invalidated."
