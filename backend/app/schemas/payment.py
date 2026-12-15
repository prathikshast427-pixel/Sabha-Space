from datetime import date, datetime
from typing import Literal, Optional
from pydantic import BaseModel, Field

from app.models.payment import PaymentStatus


class MockPaymentSimulateRequest(BaseModel):
    booking_ref: str = Field(..., min_length=4, max_length=40)
    method: Literal["upi_demo", "netbanking_demo", "card_demo"] = "upi_demo"
    simulate_outcome: Literal["success", "failed"] = "success"


class MockPaymentOut(BaseModel):
    id: int
    booking_id: int
    booking_ref: str
    payment_ref: str
    amount: float
    method: str
    status: PaymentStatus
    is_mock: bool = True
    demo_label: str = "DEMO PAYMENT — NO REAL TRANSACTION"
    paid_at: Optional[datetime]
    created_at: datetime


class DemoReceiptOut(BaseModel):
    receipt_number: str
    demo_banner: str = "DEMO RECEIPT — PROTOTYPE ONLY (NO REAL PAYMENT PROCESSED)"
    booking_ref: str
    payment_ref: str
    payment_status: PaymentStatus
    payment_method: str
    hall_name: str
    hall_location: str
    customer_name: str
    event_type: str
    event_date: date
    slot_type: str
    base_amount: float
    addons_amount: float
    gst_amount: float
    total_amount: float
    is_mock: bool = True
    paid_at: Optional[datetime]
