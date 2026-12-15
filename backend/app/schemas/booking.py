from datetime import date, datetime
from typing import List, Literal, Optional
from pydantic import BaseModel, Field

from app.models.booking import BookingStatus

SlotType = Literal["full_day", "morning_half", "evening_half"]


class BlockedDateRequest(BaseModel):
    blocked_date: date
    reason: Optional[str] = Field(default=None, max_length=200)


class BlockedDateOut(BaseModel):
    id: int
    hall_id: int
    blocked_date: date
    reason: Optional[str]
    created_at: datetime

    model_config = {"from_attributes": True}


class BookedSlotOut(BaseModel):
    event_date: date
    slot_type: str
    booking_ref: str


class HallAvailabilityOut(BaseModel):
    hall_id: int
    booked_slots: List[BookedSlotOut]
    blocked_dates: List[date]


class BookingCreateRequest(BaseModel):
    hall_id: int
    event_type: str = Field(..., min_length=2, max_length=120)
    event_date: date
    slot_type: SlotType = "full_day"
    guest_count: int = Field(..., gt=0, le=50000)
    addons_amount: float = Field(default=0.0, ge=0.0)
    special_notes: Optional[str] = Field(default=None, max_length=1000)


class BookingDecisionRequest(BaseModel):
    decision: Literal["confirmed", "rejected"]


class BookingOut(BaseModel):
    id: int
    booking_ref: str
    hall_id: int
    hall_name: Optional[str] = None
    customer_id: int
    customer_name: Optional[str] = None
    approved_by_user_id: Optional[int]
    event_type: str
    event_date: date
    slot_type: str
    guest_count: int
    special_notes: Optional[str]
    base_amount: float
    addons_amount: float
    gst_amount: float
    total_amount: float
    status: BookingStatus
    created_at: datetime
    updated_at: datetime

    @classmethod
    def from_orm_booking(cls, b) -> "BookingOut":
        return cls(
            id=b.id,
            booking_ref=b.booking_ref,
            hall_id=b.hall_id,
            hall_name=b.hall.name if b.hall else None,
            customer_id=b.customer_id,
            customer_name=b.customer.full_name if b.customer else None,
            approved_by_user_id=b.approved_by_user_id,
            event_type=b.event_type,
            event_date=b.event_date,
            slot_type=b.slot_type,
            guest_count=b.guest_count,
            special_notes=b.special_notes,
            base_amount=b.base_amount,
            addons_amount=b.addons_amount,
            gst_amount=b.gst_amount,
            total_amount=b.total_amount,
            status=b.status,
            created_at=b.created_at,
            updated_at=b.updated_at,
        )
