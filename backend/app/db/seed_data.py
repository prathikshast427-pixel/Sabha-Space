from datetime import date, datetime, timedelta, timezone
import json
import secrets
from app.core.security import hash_password
from app.db.database import SessionLocal
from app.db.init_db import init_db
from app.models.authorisation import AuthorisationStatus, HallAuthorisation
from app.models.booking import Booking, BookingStatus
from app.models.hall import Hall
from app.models.payment import Payment, PaymentStatus
from app.models.review import Review
from app.models.user import User, UserRole, VerificationStatus
from app.models.verification import VerificationAuditLog, VerificationRecord, VerificationTargetType


def _get_or_create_user(db, *, email: str, full_name: str, phone: str, role: UserRole, verification_status: VerificationStatus, city: str, org: str | None = None) -> User:
    user = db.query(User).filter(User.email == email).first()
    if user is None:
        user = User(
            full_name=full_name,
            email=email,
            phone=phone,
            password_hash=hash_password(secrets.token_urlsafe(16)),
            role=role,
            verification_status=verification_status,
            city=city,
            organization_name=org,
            is_active=True,
        )
        db.add(user)
        db.commit()
        db.refresh(user)
    return user


def seed_demo_halls() -> None:
    """Seed initial verified community halls, users, bookings, payments, and reviews into SQLite."""
    init_db()
    with SessionLocal() as db:
        customer = _get_or_create_user(
            db,
            email="ananya.d@example.in",
            full_name="Ananya Deshmukh",
            phone="+91 98450 11234",
            role=UserRole.CUSTOMER,
            verification_status=VerificationStatus.VERIFIED,
            city="Bengaluru",
        )
        owner = _get_or_create_user(
            db,
            email="raghavendra.rao@sabhaspace.in",
            full_name="Raghavendra Rao",
            phone="+91 98450 00111",
            role=UserRole.OWNER,
            verification_status=VerificationStatus.APPROVED,
            city="Bengaluru",
            org="Sri Venkateshwara Trust",
        )
        manager = _get_or_create_user(
            db,
            email="karthik.nair@sabhaspace.in",
            full_name="Karthik Nair",
            phone="+91 98455 30192",
            role=UserRole.MANAGER,
            verification_status=VerificationStatus.APPROVED,
            city="Bengaluru",
        )
        admin = _get_or_create_user(
            db,
            email="meera.admin@sabhaspace.in",
            full_name="Meera Iyer",
            phone="+91 98000 00001",
            role=UserRole.ADMIN,
            verification_status=VerificationStatus.VERIFIED,
            city="Bengaluru",
            org="SabhaSpace Governance",
        )

        if db.query(Hall).count() == 0:
            sample_halls = [
                Hall(
                    owner_id=owner.id,
                    name="Sri Venkateshwara Kalyana Mandapam",
                    category="mandapam",
                    description="Heritage-inspired Kalyana Mandapam in Indiranagar with central AC and a 350-seat dining floor.",
                    address="100 Feet Road, HAL 2nd Stage, Indiranagar, Bengaluru 560038",
                    locality="Indiranagar",
                    city="Bengaluru",
                    state="Karnataka",
                    pincode="560038",
                    capacity=650,
                    dining_capacity=350,
                    parking_count=80,
                    price_per_day=85000,
                    half_day_price=52000,
                    security_deposit=20000,
                    amenities_json=json.dumps([
                        "Central Air Conditioning",
                        "350-Seat Dining Hall",
                        "Valet Parking",
                        "Bridal & Groom Suites",
                        "100% DG Power Backup",
                    ]),
                    image_url="https://lh3.googleusercontent.com/aida/ALJJyrBvUNzrPtZOW4xRt1KTUGzzAFfxdhWzKQO0L2DR0SS2_ClzzJNb8BEXzdNXtjLXeSiXWgOUPuKcCgc7vC6vC1VVisekkTzXCbbS-v7RUjunpsMsHuMqPSBDS4TDndbpu9FaLHm3_xkcDuA1r9NDw21xNfZquPLRED-AqJ3_qDZZ3GbWlNig8UMuZ45kLqcL2cnWdKFDNr97U44RoiYkUqjtfRh6KnUtQi4tCyunHXZXFL7RZuX5he6ZED7MIPYOjHXGMg",
                    verification_status=VerificationStatus.APPROVED,
                    is_publicly_bookable=True,
                ),
                Hall(
                    owner_id=owner.id,
                    name="Sahyadri Samaj Banquet Hall",
                    category="banquet",
                    description="Urban banquet venue near Shivaji Park with acoustic ceiling and in-house catering.",
                    address="Ranade Road, Dadar West, Mumbai 400028",
                    locality="Dadar West",
                    city="Mumbai",
                    state="Maharashtra",
                    pincode="400028",
                    capacity=450,
                    dining_capacity=220,
                    parking_count=45,
                    price_per_day=110000,
                    half_day_price=68000,
                    security_deposit=25000,
                    amenities_json=json.dumps([
                        "Acoustic Coffered Ceiling",
                        "In-House Veg Catering",
                        "Bridal Suite",
                        "High-Speed Wi-Fi & AV",
                        "Elevator Access",
                    ]),
                    image_url="https://lh3.googleusercontent.com/aida/ALJJyrAKtxKZMkwJSNUgknXqgT8Va7pHfJCfdtnqiAunBWgHOke7EEmiMlmpVcNK0NMvTDPVTq7RX7VXZ6otbaEMPiafBqG2s85Il2Ar-LUdu2K0XUC5scO45WSMqI-Snt98DIlMhRjeElcIila7TXH2keM2VsAt8waEU8z32eRQS6DTlMYk7gD_PJyt_TnoGoOCNLlMghm89iE4BIY20DWNUIC1TnmeIPXrZBtcJ1GNp_bBUb5-YnePYyGkZsAtNBc",
                    verification_status=VerificationStatus.APPROVED,
                    is_publicly_bookable=True,
                ),
                Hall(
                    owner_id=owner.id,
                    name="Thiruvalluvar Convention Centre",
                    category="courtyard",
                    description="Spacious community convention centre in Adyar with concert-grade AV rig and wheelchair access.",
                    address="LB Road, Adyar, Chennai 600020",
                    locality="Adyar",
                    city="Chennai",
                    state="Tamil Nadu",
                    pincode="600020",
                    capacity=1100,
                    dining_capacity=500,
                    parking_count=120,
                    price_per_day=95000,
                    half_day_price=58000,
                    security_deposit=20000,
                    amenities_json=json.dumps([
                        "1,100-Seat Auditorium",
                        "500-Seat Dining Hall",
                        "Concert-Grade AV Rig",
                        "Wheelchair Ramps & Lift",
                        "120-Car Basement Parking",
                    ]),
                    image_url="https://lh3.googleusercontent.com/aida/ALJJyrB6-jIzEh7AibFgJ73xOubIbP0MQEvsCB1eGvkhQq4DPL3q647mCDz4PyBA3XeRncmNftSvV7w5Ip6Jg6eVhld-hklDhxc63Uw9CrgsSaFnp0JtDpWfyrEb69U69QhF5V3ai2jqnFMG7-Yk76IZU8AWMPc0NspRlu70Rakoi1-L6saB7d23uFYtjGkz4Vd50clhBmsDF22pkuy8Wi_KZ5QxexGVIO0wgQ-2u48iYprCQiuAcUheJ-syK8adHmjnWZq_Aw",
                    verification_status=VerificationStatus.APPROVED,
                    is_publicly_bookable=True,
                ),
            ]
            db.add_all(sample_halls)
            db.commit()

        halls = db.query(Hall).order_by(Hall.id.asc()).all()
        if halls and db.query(HallAuthorisation).count() == 0:
            db.add(
                HallAuthorisation(
                    hall_id=halls[0].id,
                    owner_id=owner.id,
                    manager_id=manager.id,
                    approval_status=AuthorisationStatus.APPROVED,
                    can_approve_bookings=True,
                    can_manage_calendar=True,
                    can_edit_hall_details=True,
                    can_view_financials=False,
                    can_upload_documents=True,
                    approved_at=datetime.now(timezone.utc),
                )
            )
            db.commit()

        if halls and db.query(Booking).count() == 0:
            b1 = Booking(
                booking_ref="SHB-2027-DEMO01",
                hall_id=halls[0].id,
                customer_id=customer.id,
                approved_by_user_id=owner.id,
                event_type="Wedding Reception",
                event_date=date.today() + timedelta(days=25),
                slot_type="full_day",
                guest_count=550,
                base_amount=85000,
                addons_amount=12000,
                gst_amount=17460,
                total_amount=114460,
                status=BookingStatus.CONFIRMED,
            )
            b2 = Booking(
                booking_ref="SHB-2027-DEMO02",
                hall_id=halls[1].id,
                customer_id=customer.id,
                event_type="Naming Ceremony",
                event_date=date.today() + timedelta(days=40),
                slot_type="morning_half",
                guest_count=220,
                base_amount=68000,
                addons_amount=0,
                gst_amount=12240,
                total_amount=80240,
                status=BookingStatus.PENDING,
            )
            db.add_all([b1, b2])
            db.commit()
            db.refresh(b1)

            db.add(
                Payment(
                    booking_id=b1.id,
                    payment_ref="DEMO-PAY-SEED01",
                    amount=b1.total_amount,
                    method="upi_demo",
                    status=PaymentStatus.PAID_DEMO,
                    is_mock=True,
                    paid_at=datetime.now(timezone.utc),
                )
            )
            db.add(
                Review(
                    hall_id=halls[0].id,
                    customer_id=customer.id,
                    booking_id=b1.id,
                    rating=5,
                    comment="Spotless dining floor, transparent rates, and smooth valet parking.",
                )
            )
            vr = VerificationRecord(
                target_type=VerificationTargetType.HALL_DOCUMENT,
                user_id=owner.id,
                hall_id=halls[0].id,
                document_type="Municipal Permit (Seeded)",
                document_name="seed_permit.pdf",
                decision=VerificationStatus.APPROVED,
                admin_notes="Verified during initial platform setup.",
                reviewed_by_admin_id=admin.id,
                reviewed_at=datetime.now(timezone.utc),
            )
            db.add(vr)
            db.commit()
            db.refresh(vr)

            db.add(
                VerificationAuditLog(
                    verification_record_id=vr.id,
                    reviewed_by_admin_id=admin.id,
                    decision=VerificationStatus.APPROVED,
                    admin_notes="Verified during initial platform setup.",
                )
            )
            db.commit()

        print("Database seeded with multi-role data successfully.")


if __name__ == "__main__":
    seed_demo_halls()
