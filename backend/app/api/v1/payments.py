from datetime import datetime, timezone
import uuid
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session, joinedload

from app.core.deps import get_current_user, require_roles, verify_hall_management_access
from app.db.database import get_db
from app.models.booking import Booking
from app.models.payment import Payment, PaymentStatus
from app.models.user import User, UserRole
from app.schemas.payment import DemoReceiptOut, MockPaymentOut, MockPaymentSimulateRequest

router = APIRouter(prefix="/api/v1/payments", tags=["Prototype Mock Payments"])


def _to_payment_out(payment: Payment, booking_ref: str) -> MockPaymentOut:
    return MockPaymentOut(
        id=payment.id,
        booking_id=payment.booking_id,
        booking_ref=booking_ref,
        payment_ref=payment.payment_ref,
        amount=payment.amount,
        method=payment.method,
        status=payment.status,
        is_mock=True,
        demo_label="DEMO PAYMENT — NO REAL TRANSACTION",
        paid_at=payment.paid_at,
        created_at=payment.created_at,
    )


def _authorize_booking_view(booking: Booking, current_user: User, db: Session) -> None:
    if current_user.role == UserRole.CUSTOMER:
        if booking.customer_id != current_user.id:
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied.")
    elif current_user.role in (UserRole.OWNER, UserRole.MANAGER):
        verify_hall_management_access(booking.hall_id, db, current_user)


@router.post("/mock/simulate", response_model=MockPaymentOut, summary="Simulate a DEMO payment (success or failed)")
def simulate_mock_payment(
    payload: MockPaymentSimulateRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(UserRole.CUSTOMER)),
):
    booking = db.query(Booking).filter(Booking.booking_ref == payload.booking_ref).first()
    if booking is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Booking not found.")
    if booking.customer_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="You can only pay for your own bookings.")

    now = datetime.now(timezone.utc)
    new_status = PaymentStatus.PAID_DEMO if payload.simulate_outcome == "success" else PaymentStatus.FAILED
    paid_at = now if new_status == PaymentStatus.PAID_DEMO else None

    payment = db.query(Payment).filter(Payment.booking_id == booking.id).first()
    if payment is None:
        payment = Payment(
            booking_id=booking.id,
            payment_ref=f"DEMO-PAY-{uuid.uuid4().hex[:8].upper()}",
            amount=booking.total_amount,
            method=payload.method,
            status=new_status,
            is_mock=True,
            paid_at=paid_at,
        )
        db.add(payment)
    else:
        payment.method = payload.method
        payment.amount = booking.total_amount
        payment.status = new_status
        payment.is_mock = True
        payment.paid_at = paid_at

    db.commit()
    db.refresh(payment)
    return _to_payment_out(payment, booking.booking_ref)


@router.get("/booking/{booking_ref}", response_model=MockPaymentOut, summary="Get DEMO payment status for a booking")
def get_booking_payment(
    booking_ref: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    booking = db.query(Booking).filter(Booking.booking_ref == booking_ref).first()
    if booking is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Booking not found.")
    _authorize_booking_view(booking, current_user, db)

    payment = db.query(Payment).filter(Payment.booking_id == booking.id).first()
    if payment is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="No DEMO payment record found for this booking.")

    return _to_payment_out(payment, booking.booking_ref)


@router.get("/booking/{booking_ref}/receipt", response_model=DemoReceiptOut, summary="Generate a sample DEMO booking receipt")
def get_demo_receipt(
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
    _authorize_booking_view(booking, current_user, db)

    payment = db.query(Payment).filter(Payment.booking_id == booking.id).first()
    if payment is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="No DEMO payment record found for receipt generation.")

    return DemoReceiptOut(
        receipt_number=f"RCPT-DEMO-{booking.booking_ref}",
        booking_ref=booking.booking_ref,
        payment_ref=payment.payment_ref,
        payment_status=payment.status,
        payment_method=payment.method,
        hall_name=booking.hall.name if booking.hall else "Community Hall",
        hall_location=f"{booking.hall.locality}, {booking.hall.city}" if booking.hall else "",
        customer_name=booking.customer.full_name if booking.customer else "Customer",
        event_type=booking.event_type,
        event_date=booking.event_date,
        slot_type=booking.slot_type,
        base_amount=booking.base_amount,
        addons_amount=booking.addons_amount,
        gst_amount=booking.gst_amount,
        total_amount=booking.total_amount,
        is_mock=True,
        paid_at=payment.paid_at,
    )
