from datetime import datetime
from typing import Optional
from pydantic import BaseModel, Field


class ReviewCreateRequest(BaseModel):
    hall_id: int
    booking_id: Optional[int] = None
    rating: int = Field(..., ge=1, le=5)
    comment: Optional[str] = Field(default=None, max_length=1000)


class ReviewOut(BaseModel):
    id: int
    hall_id: int
    hall_name: Optional[str] = None
    customer_id: int
    customer_name: Optional[str] = None
    booking_id: Optional[int]
    rating: int
    comment: Optional[str]
    created_at: datetime

    @classmethod
    def from_orm_review(cls, r) -> "ReviewOut":
        return cls(
            id=r.id,
            hall_id=r.hall_id,
            hall_name=r.hall.name if r.hall else None,
            customer_id=r.customer_id,
            customer_name=r.customer.full_name if r.customer else None,
            booking_id=r.booking_id,
            rating=r.rating,
            comment=r.comment,
            created_at=r.created_at,
        )
