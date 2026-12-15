from datetime import datetime, timezone
import enum
from sqlalchemy import DateTime, Enum, ForeignKey, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.database import Base
from app.models.user import VerificationStatus


class VerificationTargetType(str, enum.Enum):
    HOST = "host"
    HALL_DOCUMENT = "hall_document"


class VerificationRecord(Base):
    __tablename__ = "verification_records"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    target_type: Mapped[VerificationTargetType] = mapped_column(Enum(VerificationTargetType), nullable=False, index=True)

    user_id: Mapped[int] = mapped_column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=True, index=True)
    hall_id: Mapped[int] = mapped_column(Integer, ForeignKey("halls.id", ondelete="CASCADE"), nullable=True, index=True)

    document_type: Mapped[str] = mapped_column(String(120), nullable=False)
    document_name: Mapped[str] = mapped_column(String(255), nullable=False)
    file_path: Mapped[str] = mapped_column(String(500), nullable=True)  # Private path; never exposed publicly

    decision: Mapped[VerificationStatus] = mapped_column(
        Enum(VerificationStatus), default=VerificationStatus.PENDING, nullable=False, index=True
    )
    admin_notes: Mapped[str] = mapped_column(Text, nullable=True)
    reviewed_by_admin_id: Mapped[int] = mapped_column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    reviewed_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=True)

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), nullable=False
    )

    # Relationships
    user = relationship("User", foreign_keys=[user_id], back_populates="verification_records")
    hall = relationship("Hall", back_populates="verification_records")
    reviewed_by_admin = relationship("User", foreign_keys=[reviewed_by_admin_id], back_populates="reviewed_verifications")


class VerificationAuditLog(Base):
    """Immutable audit log recording every admin verification decision."""

    __tablename__ = "verification_audit_logs"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    verification_record_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("verification_records.id", ondelete="CASCADE"), nullable=False, index=True
    )
    reviewed_by_admin_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True
    )
    decision: Mapped[VerificationStatus] = mapped_column(Enum(VerificationStatus), nullable=False)
    admin_notes: Mapped[str] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), nullable=False
    )
