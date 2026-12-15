from datetime import date
from typing import List, Optional
import uuid
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session, joinedload

from app.core.deps import get_current_user, require_roles, verify_hall_management_access
from app.db.database import get_db
from app.models.authorisation import AuthorisationStatus, HallAuthorisation
from app.models.blocked_date import HallBlockedDate
from app.models.booking import Booking, BookingStatus
from app.models.hall import Hall
from app.models.user import User, UserRole, VerificationStatus
from app.schemas.booking import (
    BlockedDateOut,
    BlockedDateRequest,
    BookedSlotOut,
    BookingCreateRequest,
    BookingDecisionRequest,
    BookingOut,
    HallAvailabilityOut,
)

router = APIRouter(prefix="/api/v1", tags=["Bookings & Availability"])


def slots_overlap(slot_a: str, slot_b: str) -> bool:
    """Return True if two time slots on the same date conflict."""
    if slot_a == "full_day" or slot_b == "full_day":
        return True
    return slot_a == slot_b


def _assert_slot_available(
    db: Session,
    hall_id: int,
    event_date: date,
    slot_type: str,
    exclude_booking_id: Optional[int] = None,
) -> None:
    blocked = (
        db.query(HallBlockedDate)
        .filter(HallBlockedDate.hall_id == hall_id, HallBlockedDate.blocked_date == event_date)
        .first()
    )
    if blocked is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Selected date is blocked by the hall host.",
        )

    q = db.query(Booking).filter(
        Booking.hall_id == hall_id,
        Booking.event_date == event_date,
        Booking.status == BookingStatus.CONFIRMED,
    )
    if exclude_booking_id is not None:
        q = q.filter(Booking.id != exclude_booking_id)

    for existing in q.all():
        if slots_overlap(existing.slot_type, slot_type):
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="This date and time slot already has a confirmed booking.",
            )


def _assert_can_approve_bookings(hall_id: int, current_user: User, db: Session) -> Hall:
    hall = verify_hall_management_access(hall_id=hall_id, db=db, current_user=current_user)
    if current_user.role == UserRole.OWNER:
        return hall
    auth = (
        db.query(HallAuthorisation)
        .filter(
            HallAuthorisation.hall_id == hall_id,
            HallAuthorisation.manager_id == current_user.id,
            HallAuthorisation.approval_status == AuthorisationStatus.APPROVED,
        )
        .first()
    )
    if auth is None or not auth.can_approve_bookings:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You do not have 'can_approve_bookings' permission for this hall.",
        )
    return hall


def _assert_can_manage_calendar(hall_id: int, current_user: User, db: Session) -> Hall:
    hall = verify_hall_management_access(hall_id=hall_id, db=db, current_user=current_user)
    if current_user.role == UserRole.OWNER:
        return hall
    auth = (
        db.query(HallAuthorisation)
        .filter(
            HallAuthorisation.hall_id == hall_id,
            HallAuthorisation.manager_id == current_user.id,
            HallAuthorisation.approval_status == AuthorisationStatus.APPROVED,
        )
        .first()
    )
    if auth is None or not auth.can_manage_calendar:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You do not have 'can_manage_calendar' permission for this hall.",
        )
    return hall


def _build_hall_availability(db: Session, hall_id: int) -> HallAvailabilityOut:
    confirmed = (
        db.query(Booking)
        .filter(Booking.hall_id == hall_id, Booking.status == BookingStatus.CONFIRMED)
        .all()
    )
    blocked = db.query(HallBlockedDate).filter(HallBlockedDate.hall_id == hall_id).all()

    return HallAvailabilityOut(
        hall_id=hall_id,
        booked_slots=[
            BookedSlotOut(event_date=b.event_date, slot_type=b.slot_type, booking_ref=b.booking_ref)
            for b in confirmed
        ],
        blocked_dates=[d.blocked_date for d in blocked],
    )


@router.get("/public/halls/{hall_id}/availability", response_model=HallAvailabilityOut, summary="Get hall availability calendar")
def get_hall_availability(hall_id: int, db: Session = Depends(get_db)):
    hall = (
        db.query(Hall)
        .filter(
            Hall.id == hall_id,
            Hall.is_publicly_bookable.is_(True),
            Hall.verification_status.in_([VerificationStatus.APPROVED, VerificationStatus.VERIFIED]),
        )
        .first()
    )
    if hall is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Approved hall not found.")

    return _build_hall_availability(db, hall_id)


@router.get("/halls/{hall_id}/availability", response_model=HallAvailabilityOut, summary="Get managed hall availability calendar (Owner/Manager)")
def get_managed_hall_availability(
    hall_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(UserRole.OWNER, UserRole.MANAGER)),
):
    verify_hall_management_access(hall_id=hall_id, db=db, current_user=current_user)
    return _build_hall_availability(db, hall_id)


@router.post("/halls/{hall_id}/blocked-dates", response_model=BlockedDateOut, status_code=status.HTTP_201_CREATED, summary="Block a hall date")
def block_hall_date(
    hall_id: int,
    payload: BlockedDateRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(UserRole.OWNER, UserRole.MANAGER)),
):
    _assert_can_manage_calendar(hall_id, current_user, db)

    confirmed = (
        db.query(Booking)
        .filter(
            Booking.hall_id == hall_id,
            Booking.event_date == payload.blocked_date,
            Booking.status == BookingStatus.CONFIRMED,
        )
        .first()
    )
    if confirmed is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Cannot block a date that already has a confirmed booking.",
        )

    existing = (
        db.query(HallBlockedDate)
        .filter(HallBlockedDate.hall_id == hall_id, HallBlockedDate.blocked_date == payload.blocked_date)
        .first()
    )
    if existing is not None:
        return existing

    entry = HallBlockedDate(
        hall_id=hall_id,
        blocked_date=payload.blocked_date,
        reason=payload.reason,
        created_by_user_id=current_user.id,
    )
    db.add(entry)
    db.commit()
    db.refresh(entry)
    return entry


@router.delete("/halls/{hall_id}/blocked-dates/{iso_date}", summary="Unblock a hall date")
def unblock_hall_date(
    hall_id: int,
    iso_date: date,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(UserRole.OWNER, UserRole.MANAGER)),
):
    _assert_can_manage_calendar(hall_id, current_user, db)
    entry = (
        db.query(HallBlockedDate)
        .filter(HallBlockedDate.hall_id == hall_id, HallBlockedDate.blocked_date == iso_date)
        .first()
    )
    if entry is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Blocked date not found.")
    db.delete(entry)
    db.commit()
    return {"success": True, "unblocked_date": str(iso_date)}


@router.post("/bookings", response_model=BookingOut, status_code=status.HTTP_201_CREATED, summary="Submit a customer booking request")
def create_booking_request(
    payload: BookingCreateRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(UserRole.CUSTOMER)),
):
    if payload.event_date < date.today():
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Event date cannot be in the past.")

    hall = (
        db.query(Hall)
        .filter(
            Hall.id == payload.hall_id,
            Hall.is_publicly_bookable.is_(True),
            Hall.verification_status.in_([VerificationStatus.APPROVED, VerificationStatus.VERIFIED]),
        )
        .first()
    )
    if hall is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Approved bookable hall not found.")

    if payload.guest_count > hall.capacity:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Guest count ({payload.guest_count}) exceeds hall capacity ({hall.capacity}).",
        )

    _assert_slot_available(db, hall.id, payload.event_date, payload.slot_type)

    base_amount = hall.price_per_day if payload.slot_type == "full_day" else (hall.half_day_price or round(hall.price_per_day * 0.6, 2))
    gst_amount = round((base_amount + payload.addons_amount) * 0.18, 2)
    total_amount = round(base_amount + payload.addons_amount + gst_amount, 2)
    booking_ref = f"SHB-{payload.event_date.year}-{uuid.uuid4().hex[:6].upper()}"

    booking = Booking(
        booking_ref=booking_ref,
        hall_id=hall.id,
        customer_id=current_user.id,
        event_type=payload.event_type.strip(),
        event_date=payload.event_date,
        slot_type=payload.slot_type,
        guest_count=payload.guest_count,
        special_notes=payload.special_notes,
        base_amount=base_amount,
        addons_amount=payload.addons_amount,
        gst_amount=gst_amount,
        total_amount=total_amount,
        status=BookingStatus.PENDING,
    )
    db.add(booking)
    db.commit()
    db.refresh(booking)
    return BookingOut.from_orm_booking(booking)


@router.get("/bookings/my", response_model=List[BookingOut], summary="Customer booking history and status tracking")
def list_my_bookings(
    status_filter: Optional[BookingStatus] = Query(default=None, alias="status"),
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(UserRole.CUSTOMER)),
):
    q = (
        db.query(Booking)
        .options(joinedload(Booking.hall), joinedload(Booking.customer))
        .filter(Booking.customer_id == current_user.id)
    )
    if status_filter is not None:
        q = q.filter(Booking.status == status_filter)
    rows = q.order_by(Booking.created_at.desc()).all()
    return [BookingOut.from_orm_booking(b) for b in rows]


@router.get("/host/bookings", response_model=List[BookingOut], summary="Host booking request dashboard and history")
def list_host_bookings(
    status_filter: Optional[BookingStatus] = Query(default=None, alias="status"),
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(UserRole.OWNER, UserRole.MANAGER)),
):
    if current_user.role == UserRole.OWNER:
        hall_ids = [h.id for h in db.query(Hall.id).filter(Hall.owner_id == current_user.id).all()]
    else:
        hall_ids = [
            a.hall_id
            for a in db.query(HallAuthorisation.hall_id)
            .filter(
                HallAuthorisation.manager_id == current_user.id,
                HallAuthorisation.approval_status == AuthorisationStatus.APPROVED,
            )
            .all()
        ]

    if not hall_ids:
        return []

    q = (
        db.query(Booking)
        .options(joinedload(Booking.hall), joinedload(Booking.customer))
        .filter(Booking.hall_id.in_(hall_ids))
    )
    if status_filter is not None:
        q = q.filter(Booking.status == status_filter)
    rows = q.order_by(Booking.created_at.desc()).all()
    return [BookingOut.from_orm_booking(b) for b in rows]


@router.get("/bookings/{booking_ref}", response_model=BookingOut, summary="Track booking details and status")
def get_booking_by_ref(
    booking_ref: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    booking = (
        db.query(Booking)
        .options(joinedload(Booking.hall), joinedload(Booking.customer))
        .filter(Booking.booking_ref == booking_ref)
        .first()
    )
    if booking is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Booking not found.")

    if current_user.role == UserRole.CUSTOMER:
        if booking.customer_id != current_user.id:
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied.")
    elif current_user.role in (UserRole.OWNER, UserRole.MANAGER):
        verify_hall_management_access(booking.hall_id, db, current_user)

    return BookingOut.from_orm_booking(booking)


@router.post("/bookings/{booking_ref}/decision", response_model=BookingOut, summary="Accept or reject a pending booking request")
def decide_booking_request(
    booking_ref: str,
    payload: BookingDecisionRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(UserRole.OWNER, UserRole.MANAGER)),
):
    with db.begin_nested():
        booking = (
            db.query(Booking)
            .options(joinedload(Booking.hall), joinedload(Booking.customer))
            .filter(Booking.booking_ref == booking_ref)
            .first()
        )
        if booking is None:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Booking not found.")

        _assert_can_approve_bookings(booking.hall_id, current_user, db)

        if booking.status != BookingStatus.PENDING:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Cannot change decision for a booking in '{booking.status.value}' status.",
            )

        if payload.decision == "confirmed":
            _assert_slot_available(
                db,
                hall_id=booking.hall_id,
                event_date=booking.event_date,
                slot_type=booking.slot_type,
                exclude_booking_id=booking.id,
            )
            booking.status = BookingStatus.CONFIRMED
            booking.approved_by_user_id = current_user.id
        else:
            booking.status = BookingStatus.REJECTED
            booking.approved_by_user_id = current_user.id

    db.commit()
    db.refresh(booking)
    return BookingOut.from_orm_booking(booking)


@router.post("/bookings/{booking_ref}/cancel", response_model=BookingOut, summary="Cancel a pending or confirmed booking")
def cancel_booking(
    booking_ref: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    booking = (
        db.query(Booking)
        .options(joinedload(Booking.hall), joinedload(Booking.customer))
        .filter(Booking.booking_ref == booking_ref)
        .first()
    )
    if booking is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Booking not found.")

    if current_user.role == UserRole.CUSTOMER:
        if booking.customer_id != current_user.id:
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="You can only cancel your own bookings.")
    elif current_user.role in (UserRole.OWNER, UserRole.MANAGER):
        _assert_can_approve_bookings(booking.hall_id, current_user, db)

    if booking.status not in (BookingStatus.PENDING, BookingStatus.CONFIRMED):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Cannot cancel a booking in '{booking.status.value}' status.",
        )

    booking.status = BookingStatus.CANCELLED
    db.commit()
    db.refresh(booking)
    return BookingOut.from_orm_booking(booking)


@router.post("/bookings/{booking_ref}/complete", response_model=BookingOut, summary="Mark a confirmed booking as completed")
def complete_booking(
    booking_ref: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(UserRole.OWNER, UserRole.MANAGER)),
):
    booking = (
        db.query(Booking)
        .options(joinedload(Booking.hall), joinedload(Booking.customer))
        .filter(Booking.booking_ref == booking_ref)
        .first()
    )
    if booking is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Booking not found.")

    _assert_can_approve_bookings(booking.hall_id, current_user, db)
    if booking.status != BookingStatus.CONFIRMED:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Only confirmed bookings can be marked as completed.",
        )

    booking.status = BookingStatus.COMPLETED
    db.commit()
    db.refresh(booking)
    return BookingOut.from_orm_booking(booking)
