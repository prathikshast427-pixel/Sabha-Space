from datetime import date
from fastapi import APIRouter, Depends
from sqlalchemy import func
from sqlalchemy.orm import Session, joinedload

from app.core.deps import require_roles
from app.db.database import get_db
from app.models.authorisation import AuthorisationStatus, HallAuthorisation
from app.models.booking import Booking, BookingStatus
from app.models.hall import Hall
from app.models.review import Review
from app.models.user import User, UserRole, VerificationStatus
from app.models.verification import VerificationAuditLog, VerificationRecord
from app.schemas.auth import UserOut
from app.schemas.booking import BookingOut
from app.schemas.hall import HallDetailOut
from app.schemas.review import ReviewOut
from app.schemas.verification import AuthorisationOut, VerificationAuditLogOut

router = APIRouter(prefix="/api/v1", tags=["Role-Based Portals"])


@router.get("/customer/dashboard", summary="Customer dashboard with upcoming bookings, history, status, and reviews")
def customer_dashboard(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(UserRole.CUSTOMER)),
):
    all_bookings = (
        db.query(Booking)
        .options(joinedload(Booking.hall), joinedload(Booking.customer))
        .filter(Booking.customer_id == current_user.id)
        .order_by(Booking.event_date.asc())
        .all()
    )
    today = date.today()
    upcoming = [
        BookingOut.from_orm_booking(b)
        for b in all_bookings
        if b.event_date >= today and b.status in (BookingStatus.PENDING, BookingStatus.CONFIRMED)
    ]
    history = [BookingOut.from_orm_booking(b) for b in all_bookings]
    reviews = (
        db.query(Review)
        .options(joinedload(Review.hall), joinedload(Review.customer))
        .filter(Review.customer_id == current_user.id)
        .order_by(Review.created_at.desc())
        .all()
    )
    return {
        "portal": "customer",
        "user_id": current_user.id,
        "role": current_user.role.value,
        "upcoming_bookings": upcoming,
        "booking_history": history,
        "reviews": [ReviewOut.from_orm_review(r) for r in reviews],
    }


@router.get("/host/dashboard", summary="Host dashboard (Hall Owners and Authorised Managers only)")
def host_dashboard(current_user: User = Depends(require_roles(UserRole.OWNER, UserRole.MANAGER))):
    return {
        "portal": "host",
        "user_id": current_user.id,
        "role": current_user.role.value,
    }


@router.get("/owner/dashboard", summary="Consolidated Owner dashboard with halls, verification, managers, and bookings")
def owner_dashboard(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(UserRole.OWNER)),
):
    halls = (
        db.query(Hall)
        .options(joinedload(Hall.owner), joinedload(Hall.photos))
        .filter(Hall.owner_id == current_user.id)
        .order_by(Hall.created_at.desc())
        .all()
    )
    hall_ids = [h.id for h in halls]
    authorisations = (
        db.query(HallAuthorisation)
        .filter(HallAuthorisation.owner_id == current_user.id)
        .order_by(HallAuthorisation.created_at.desc())
        .all()
    )
    bookings = (
        db.query(Booking)
        .options(joinedload(Booking.hall), joinedload(Booking.customer))
        .filter(Booking.hall_id.in_(hall_ids))
        .order_by(Booking.created_at.desc())
        .all()
        if hall_ids
        else []
    )
    return {
        "portal": "owner",
        "owner_id": current_user.id,
        "owner_verification_status": current_user.verification_status.value,
        "registered_halls": [HallDetailOut.from_orm_hall(h) for h in halls],
        "manager_authorisations": [AuthorisationOut.model_validate(a) for a in authorisations],
        "booking_requests": [BookingOut.from_orm_booking(b) for b in bookings],
    }


@router.get("/manager/dashboard", summary="Authorised Manager dashboard with assigned halls, permissions, and bookings")
def manager_dashboard(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(UserRole.MANAGER)),
):
    authorisations = (
        db.query(HallAuthorisation)
        .filter(HallAuthorisation.manager_id == current_user.id)
        .order_by(HallAuthorisation.created_at.desc())
        .all()
    )
    approved_hall_ids = [
        a.hall_id for a in authorisations if a.approval_status == AuthorisationStatus.APPROVED
    ]
    assigned_halls = (
        db.query(Hall)
        .options(joinedload(Hall.owner), joinedload(Hall.photos))
        .filter(Hall.id.in_(approved_hall_ids))
        .all()
        if approved_hall_ids
        else []
    )
    bookings = (
        db.query(Booking)
        .options(joinedload(Booking.hall), joinedload(Booking.customer))
        .filter(Booking.hall_id.in_(approved_hall_ids))
        .order_by(Booking.created_at.desc())
        .all()
        if approved_hall_ids
        else []
    )
    return {
        "portal": "manager",
        "user_id": current_user.id,
        "role": current_user.role.value,
        "verification_status": current_user.verification_status.value,
        "assigned_halls": [HallDetailOut.from_orm_hall(h) for h in assigned_halls],
        "permissions": [AuthorisationOut.model_validate(a) for a in authorisations],
        "booking_requests": [BookingOut.from_orm_booking(b) for b in bookings],
    }


@router.get("/halls/{hall_id}/manage", summary="Manage a specific hall (Owner or Approved Assigned Manager)")
def manage_hall(
    hall_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(UserRole.OWNER, UserRole.MANAGER)),
):
    from app.core.deps import verify_hall_management_access

    hall = verify_hall_management_access(hall_id=hall_id, db=db, current_user=current_user)
    return {
        "hall_id": hall.id,
        "hall_name": hall.name,
        "managed_by_user_id": current_user.id,
        "role": current_user.role.value,
    }


@router.get("/admin/dashboard", summary="Administrator governance dashboard (Admin only)")
def admin_dashboard(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(UserRole.ADMIN)),
):
    total_users = db.query(func.count(User.id)).scalar() or 0
    total_halls = db.query(func.count(Hall.id)).scalar() or 0
    pending_verifications = (
        db.query(func.count(VerificationRecord.id))
        .filter(
            VerificationRecord.decision.in_(
                [VerificationStatus.PENDING, VerificationStatus.ADDITIONAL_INFO_REQUIRED]
            )
        )
        .scalar()
        or 0
    )
    approved_listings = (
        db.query(func.count(Hall.id))
        .filter(Hall.verification_status.in_([VerificationStatus.APPROVED, VerificationStatus.VERIFIED]))
        .scalar()
        or 0
    )
    rejected_listings = (
        db.query(func.count(Hall.id))
        .filter(Hall.verification_status == VerificationStatus.REJECTED)
        .scalar()
        or 0
    )
    total_bookings = db.query(func.count(Booking.id)).scalar() or 0
    confirmed_bookings = (
        db.query(func.count(Booking.id))
        .filter(Booking.status == BookingStatus.CONFIRMED)
        .scalar()
        or 0
    )
    pending_bookings = (
        db.query(func.count(Booking.id))
        .filter(Booking.status == BookingStatus.PENDING)
        .scalar()
        or 0
    )
    recent_history = (
        db.query(VerificationAuditLog)
        .order_by(VerificationAuditLog.created_at.desc())
        .limit(10)
        .all()
    )
    return {
        "portal": "admin",
        "user_id": current_user.id,
        "role": current_user.role.value,
        "total_users": total_users,
        "total_halls": total_halls,
        "pending_verifications": pending_verifications,
        "approved_listings": approved_listings,
        "rejected_listings": rejected_listings,
        "booking_stats": {
            "total": total_bookings,
            "confirmed": confirmed_bookings,
            "pending": pending_bookings,
        },
        "verification_history": [VerificationAuditLogOut.model_validate(h) for h in recent_history],
    }


@router.get("/admin/users", summary="List all registered users (Admin only)")
def admin_list_users(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(UserRole.ADMIN)),
):
    users = db.query(User).order_by(User.created_at.desc()).all()
    return [UserOut.model_validate(u) for u in users]


@router.get("/admin/halls", summary="List all halls regardless of approval status (Admin only)")
def admin_list_halls(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(UserRole.ADMIN)),
):
    halls = (
        db.query(Hall)
        .options(joinedload(Hall.owner), joinedload(Hall.photos))
        .order_by(Hall.created_at.desc())
        .all()
    )
    return [HallDetailOut.from_orm_hall(h) for h in halls]


@router.get("/admin/bookings", summary="List all platform bookings (Admin only)")
def admin_list_bookings(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(UserRole.ADMIN)),
):
    rows = (
        db.query(Booking)
        .options(joinedload(Booking.hall), joinedload(Booking.customer))
        .order_by(Booking.created_at.desc())
        .all()
    )
    return [BookingOut.from_orm_booking(b) for b in rows]
