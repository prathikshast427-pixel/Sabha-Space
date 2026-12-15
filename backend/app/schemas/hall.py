from datetime import datetime
import json
from typing import List, Optional
from pydantic import BaseModel, Field

from app.models.user import VerificationStatus


class HallPhotoOut(BaseModel):
    id: int
    url: str
    caption: Optional[str] = None
    is_primary: bool
    created_at: datetime

    model_config = {"from_attributes": True}


class HallUpdateRequest(BaseModel):
    name: Optional[str] = Field(default=None, min_length=3, max_length=200)
    category: Optional[str] = Field(default=None, min_length=2, max_length=60)
    description: Optional[str] = None
    address: Optional[str] = Field(default=None, min_length=5, max_length=300)
    locality: Optional[str] = Field(default=None, min_length=2, max_length=120)
    city: Optional[str] = Field(default=None, min_length=2, max_length=100)
    state: Optional[str] = Field(default=None, min_length=2, max_length=100)
    pincode: Optional[str] = Field(default=None, min_length=4, max_length=20)
    capacity: Optional[int] = Field(default=None, gt=0, le=50000)
    dining_capacity: Optional[int] = Field(default=None, ge=0)
    parking_count: Optional[int] = Field(default=None, ge=0)
    price_per_day: Optional[float] = Field(default=None, gt=0)
    half_day_price: Optional[float] = Field(default=None, gt=0)
    security_deposit: Optional[float] = Field(default=None, ge=0)
    amenities: Optional[List[str]] = None
    image_url: Optional[str] = Field(default=None, max_length=500)


class HallStatusUpdateRequest(BaseModel):
    is_publicly_bookable: bool


class HallDetailOut(BaseModel):
    """Hall detail response for discovery & host management (never exposes private docs)."""

    id: int
    owner_id: int
    owner_name: Optional[str] = None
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
    amenities: List[str]
    image_url: Optional[str]
    photos: List[HallPhotoOut]
    verification_status: VerificationStatus
    is_publicly_bookable: bool
    created_at: datetime

    @classmethod
    def from_orm_hall(cls, hall) -> "HallDetailOut":
        try:
            amenities = json.loads(hall.amenities_json or "[]")
            if not isinstance(amenities, list):
                amenities = []
        except (ValueError, TypeError):
            amenities = []

        return cls(
            id=hall.id,
            owner_id=hall.owner_id,
            owner_name=hall.owner.full_name if hall.owner else None,
            name=hall.name,
            category=hall.category,
            description=hall.description,
            address=hall.address,
            locality=hall.locality,
            city=hall.city,
            state=hall.state,
            pincode=hall.pincode,
            capacity=hall.capacity,
            dining_capacity=hall.dining_capacity,
            parking_count=hall.parking_count,
            price_per_day=hall.price_per_day,
            half_day_price=hall.half_day_price,
            security_deposit=hall.security_deposit,
            amenities=amenities,
            image_url=hall.image_url,
            photos=[HallPhotoOut.model_validate(p) for p in (hall.photos or [])],
            verification_status=hall.verification_status,
            is_publicly_bookable=hall.is_publicly_bookable,
            created_at=hall.created_at,
        )
