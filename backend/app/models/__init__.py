"""Export all SQLAlchemy models so Base.metadata registers every table."""

from app.models.user import User, UserRole, VerificationStatus
from app.models.hall import Hall
from app.models.hall_photo import HallPhoto
from app.models.blocked_date import HallBlockedDate
from app.models.authorisation import HallAuthorisation, AuthorisationStatus
from app.models.verification import VerificationAuditLog, VerificationRecord, VerificationTargetType
from app.models.booking import Booking, BookingStatus
from app.models.payment import Payment, PaymentStatus
from app.models.review import Review
from app.models.token import RevokedToken

__all__ = [
    "User",
    "UserRole",
    "VerificationStatus",
    "Hall",
    "HallPhoto",
    "HallBlockedDate",
    "HallAuthorisation",
    "AuthorisationStatus",
    "VerificationRecord",
    "VerificationAuditLog",
    "VerificationTargetType",
    "Booking",
    "BookingStatus",
    "Payment",
    "PaymentStatus",
    "Review",
    "RevokedToken",
]
