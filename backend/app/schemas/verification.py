from datetime import datetime
from typing import List, Optional
from pydantic import BaseModel, EmailStr, Field

from app.models.authorisation import AuthorisationStatus
from app.models.user import VerificationStatus
from app.models.verification import VerificationTargetType


class HallCreateRequest(BaseModel):
    name: str = Field(..., min_length=3, max_length=200)
    category: str = Field(..., min_length=2, max_length=60)
    description: Optional[str] = None
    address: str = Field(..., min_length=5, max_length=300)
    locality: str = Field(..., min_length=2, max_length=120)
    city: str = Field(..., min_length=2, max_length=100)
    state: str = Field(..., min_length=2, max_length=100)
    pincode: str = Field(..., min_length=4, max_length=20)
    capacity: int = Field(..., gt=0, le=50000)
    dining_capacity: int = Field(default=0, ge=0)
    parking_count: int = Field(default=0, ge=0)
    price_per_day: float = Field(..., gt=0)
    half_day_price: Optional[float] = Field(default=None, gt=0)
    security_deposit: float = Field(default=0.0, ge=0)


class HallOut(BaseModel):
    id: int
    owner_id: int
    name: str
    category: str
    description: Optional[str]
    address: str
    locality: str
    city: str
    state: str
    pincode: str
    capacity: int
    dining_capacity: int
    parking_count: int
    price_per_day: float
    half_day_price: Optional[float]
    security_deposit: float
    verification_status: VerificationStatus
    is_publicly_bookable: bool
    created_at: datetime

    model_config = {"from_attributes": True}


class VerificationSummaryOut(BaseModel):
    """Safe verification metadata — never exposes private file_path."""
    id: int
    target_type: VerificationTargetType
    user_id: Optional[int]
    hall_id: Optional[int]
    document_type: str
    document_name: str
    decision: VerificationStatus
    admin_notes: Optional[str]
    reviewed_by_admin_id: Optional[int]
    reviewed_at: Optional[datetime]
    created_at: datetime

    model_config = {"from_attributes": True}


class OwnerVerificationStatusOut(BaseModel):
    owner_id: int
    owner_verification_status: VerificationStatus
    halls: List[HallOut]
    submitted_records: List[VerificationSummaryOut]


class ManagerInviteRequest(BaseModel):
    manager_email: EmailStr
    can_approve_bookings: bool = False
    can_manage_calendar: bool = False
    can_edit_hall_details: bool = False
    can_view_financials: bool = False
    can_upload_documents: bool = False


class AuthorisationPermissionUpdate(BaseModel):
    approval_status: AuthorisationStatus
    can_approve_bookings: bool = False
    can_manage_calendar: bool = False
    can_edit_hall_details: bool = False
    can_view_financials: bool = False
    can_upload_documents: bool = False


class AuthorisationOut(BaseModel):
    id: int
    hall_id: int
    owner_id: int
    manager_id: int
    approval_status: AuthorisationStatus
    can_approve_bookings: bool
    can_manage_calendar: bool
    can_edit_hall_details: bool
    can_view_financials: bool
    can_upload_documents: bool
    approved_at: Optional[datetime]
    revoked_at: Optional[datetime]
    created_at: datetime

    model_config = {"from_attributes": True}


class AdminVerificationDecisionRequest(BaseModel):
    decision: VerificationStatus = Field(
        ...,
        description="Must be approved, rejected, or additional_info_required",
    )
    admin_notes: str = Field(..., min_length=3, max_length=2000)


class VerificationAuditLogOut(BaseModel):
    id: int
    verification_record_id: int
    reviewed_by_admin_id: Optional[int]
    decision: VerificationStatus
    admin_notes: Optional[str]
    created_at: datetime

    model_config = {"from_attributes": True}
