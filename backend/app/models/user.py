from datetime import datetime, timezone
import enum
from sqlalchemy import Boolean, DateTime, Enum, Integer, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.database import Base


class UserRole(str, enum.Enum):
    CUSTOMER = "customer"
    OWNER = "owner"
    MANAGER = "manager"
    ADMIN = "admin"


class VerificationStatus(str, enum.Enum):
    PENDING = "pending"
    APPROVED = "approved"
    VERIFIED = "verified"
    ADDITIONAL_INFO_REQUIRED = "additional_info_required"
    REJECTED = "rejected"


class User(Base):
    __tablename__ = "users"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    full_name: Mapped[str] = mapped_column(String(120), nullable=False)
    email: Mapped[str] = mapped_column(String(255), unique=True, index=True, nullable=False)
    phone: Mapped[str] = mapped_column(String(30), nullable=True)
    password_hash: Mapped[str] = mapped_column(String(255), nullable=False)
    role: Mapped[UserRole] = mapped_column(Enum(UserRole), default=UserRole.CUSTOMER, nullable=False)
    verification_status: Mapped[VerificationStatus] = mapped_column(
        Enum(VerificationStatus), default=VerificationStatus.PENDING, nullable=False
    )
    city: Mapped[str] = mapped_column(String(100), nullable=True)
    organization_name: Mapped[str] = mapped_column(String(180), nullable=True)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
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
    owned_halls = relationship("Hall", back_populates="owner", cascade="all, delete-orphan")
    owner_authorisations = relationship(
        "HallAuthorisation",
        foreign_keys="HallAuthorisation.owner_id",
        back_populates="owner",
    )
    manager_authorisations = relationship(
        "HallAuthorisation",
        foreign_keys="HallAuthorisation.manager_id",
        back_populates="manager",
    )
    bookings = relationship(
        "Booking",
        foreign_keys="Booking.customer_id",
        back_populates="customer",
    )
    reviews = relationship("Review", back_populates="customer")
    verification_records = relationship(
        "VerificationRecord",
        foreign_keys="VerificationRecord.user_id",
        back_populates="user",
    )
    reviewed_verifications = relationship(
        "VerificationRecord",
        foreign_keys="VerificationRecord.reviewed_by_admin_id",
        back_populates="reviewed_by_admin",
    )
