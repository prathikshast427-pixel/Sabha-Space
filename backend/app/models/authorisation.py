from datetime import datetime, timezone
import enum
from sqlalchemy import Boolean, DateTime, Enum, ForeignKey, Integer, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.database import Base


class AuthorisationStatus(str, enum.Enum):
    PENDING = "pending"
    APPROVED = "approved"
    REVOKED = "revoked"
    REJECTED = "rejected"


class HallAuthorisation(Base):
    __tablename__ = "hall_authorisations"
    __table_args__ = (
        UniqueConstraint("hall_id", "manager_id", name="uq_hall_manager_authorisation"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    hall_id: Mapped[int] = mapped_column(Integer, ForeignKey("halls.id", ondelete="CASCADE"), nullable=False, index=True)
    owner_id: Mapped[int] = mapped_column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    manager_id: Mapped[int] = mapped_column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)

    approval_status: Mapped[AuthorisationStatus] = mapped_column(
        Enum(AuthorisationStatus), default=AuthorisationStatus.PENDING, nullable=False
    )

    # Granular manager permissions granted by the owner
    can_approve_bookings: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    can_manage_calendar: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    can_edit_hall_details: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    can_view_financials: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    can_upload_documents: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)

    approved_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=True)
    revoked_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), nullable=False
    )

    # Relationships
    hall = relationship("Hall", back_populates="authorisations")
    owner = relationship("User", foreign_keys=[owner_id], back_populates="owner_authorisations")
    manager = relationship("User", foreign_keys=[manager_id], back_populates="manager_authorisations")
