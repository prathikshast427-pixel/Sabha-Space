from datetime import datetime, timezone
from sqlalchemy import Boolean, DateTime, Enum, Float, ForeignKey, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.database import Base
from app.models.user import VerificationStatus


class Hall(Base):
    __tablename__ = "halls"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    owner_id: Mapped[int] = mapped_column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    name: Mapped[str] = mapped_column(String(200), nullable=False, index=True)
    category: Mapped[str] = mapped_column(String(60), nullable=False)  # mandapam, banquet, courtyard
    description: Mapped[str] = mapped_column(Text, nullable=True)
    address: Mapped[str] = mapped_column(String(300), nullable=False)
    locality: Mapped[str] = mapped_column(String(120), nullable=False)
    city: Mapped[str] = mapped_column(String(100), nullable=False, index=True)
    state: Mapped[str] = mapped_column(String(100), nullable=False)
    pincode: Mapped[str] = mapped_column(String(20), nullable=False)

    capacity: Mapped[int] = mapped_column(Integer, nullable=False)
    dining_capacity: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    parking_count: Mapped[int] = mapped_column(Integer, default=0, nullable=False)

    price_per_day: Mapped[float] = mapped_column(Float, nullable=False)
    half_day_price: Mapped[float] = mapped_column(Float, nullable=True)
    security_deposit: Mapped[float] = mapped_column(Float, default=0.0, nullable=False)

    amenities_json: Mapped[str] = mapped_column(Text, default="[]", nullable=False)
    image_url: Mapped[str] = mapped_column(String(500), nullable=True)

    verification_status: Mapped[VerificationStatus] = mapped_column(
        Enum(VerificationStatus), default=VerificationStatus.PENDING, nullable=False, index=True
    )
    is_publicly_bookable: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False, index=True)

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), nullable=False
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc),
        nullable=False,
    )

    # Relationships
    owner = relationship("User", back_populates="owned_halls")
    authorisations = relationship("HallAuthorisation", back_populates="hall", cascade="all, delete-orphan")
    verification_records = relationship("VerificationRecord", back_populates="hall", cascade="all, delete-orphan")
    bookings = relationship("Booking", back_populates="hall", cascade="all, delete-orphan")
    reviews = relationship("Review", back_populates="hall", cascade="all, delete-orphan")
    photos = relationship("HallPhoto", back_populates="hall", cascade="all, delete-orphan")
    blocked_dates = relationship("HallBlockedDate", back_populates="hall", cascade="all, delete-orphan")
