from datetime import date, datetime, timezone
from sqlalchemy import Date, DateTime, ForeignKey, Integer, String, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.database import Base


class HallBlockedDate(Base):
    """Dates explicitly blocked by a hall owner or authorised manager."""

    __tablename__ = "hall_blocked_dates"
    __table_args__ = (
        UniqueConstraint("hall_id", "blocked_date", name="uq_hall_blocked_date"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    hall_id: Mapped[int] = mapped_column(Integer, ForeignKey("halls.id", ondelete="CASCADE"), nullable=False, index=True)
    blocked_date: Mapped[date] = mapped_column(Date, nullable=False, index=True)
    reason: Mapped[str] = mapped_column(String(200), nullable=True)
    created_by_user_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), nullable=False
    )

    hall = relationship("Hall", back_populates="blocked_dates")
