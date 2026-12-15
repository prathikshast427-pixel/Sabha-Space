from datetime import date, timedelta
import secrets
from fastapi.testclient import TestClient
import pytest
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from app.core.config import settings
from app.db.database import Base, get_db
from app.main import app


@pytest.fixture()
def payment_client(tmp_path, monkeypatch):
    db_file = tmp_path / "test_payments.db"
    upload_dir = tmp_path / "uploads"
    monkeypatch.setattr(settings, "UPLOAD_DIR", str(upload_dir))

    engine = create_engine(
        f"sqlite:///{db_file.as_posix()}",
        connect_args={"check_same_thread": False},
    )
    TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
    Base.metadata.create_all(bind=engine)

    def override_get_db():
        db = TestingSessionLocal()
        try:
            yield db
        finally:
            db.close()

    app.dependency_overrides[get_db] = override_get_db
    with TestClient(app) as client:
        yield client
    app.dependency_overrides.clear()
    engine.dispose()


def _login(client: TestClient, email: str, password: str) -> str:
    res = client.post("/api/v1/auth/login", json={"email": email, "password": password})
    assert res.status_code == 200, res.text
    return res.json()["access_token"]


def _headers(token: str) -> dict:
    return {"Authorization": f"Bearer {token}"}


def test_mock_payment_success_failure_and_demo_receipt(payment_client):
    client = payment_client
    cust_pwd = secrets.token_urlsafe(12)
    owner_pwd = secrets.token_urlsafe(12)
    admin_pwd = secrets.token_urlsafe(12)

    assert client.post("/api/v1/auth/register/customer", json={"full_name": "Cust Pay", "email": "cp@p.in", "password": cust_pwd}).status_code == 201
    assert client.post("/api/v1/auth/register/owner", json={"full_name": "Owner Pay", "email": "op@p.in", "password": owner_pwd, "organization_name": "Trust"}).status_code == 201
    assert client.post("/api/v1/auth/admin/setup", headers={"X-Admin-Setup-Key": settings.ADMIN_SETUP_KEY}, json={"full_name": "Admin Pay", "email": "ap@p.in", "password": admin_pwd}).status_code == 201

    cust_token = _login(client, "cp@p.in", cust_pwd)
    owner_token = _login(client, "op@p.in", owner_pwd)
    admin_token = _login(client, "ap@p.in", admin_pwd)

    hall_id = client.post(
        "/api/v1/halls",
        headers=_headers(owner_token),
        json={
            "name": "Demo Pay Hall",
            "category": "mandapam",
            "address": "MG Rd",
            "locality": "Central",
            "city": "Bengaluru",
            "state": "Karnataka",
            "pincode": "560001",
            "capacity": 400,
            "price_per_day": 50000,
        },
    ).json()["id"]

    doc_id = client.post(
        f"/api/v1/owner/halls/{hall_id}/documents",
        headers=_headers(owner_token),
        data={"document_type": "Permit"},
        files={"file": ("permit.pdf", b"%PDF-1.4\nOK", "application/pdf")},
    ).json()["id"]
    client.post(
        f"/api/v1/admin/verifications/{doc_id}/decision",
        headers=_headers(admin_token),
        json={"decision": "approved", "admin_notes": "Approved"},
    )

    booking = client.post(
        "/api/v1/bookings",
        headers=_headers(cust_token),
        json={
            "hall_id": hall_id,
            "event_type": "Naming Ceremony",
            "event_date": (date.today() + timedelta(days=20)).isoformat(),
            "slot_type": "full_day",
            "guest_count": 200,
        },
    )
    assert booking.status_code == 201
    booking_id = booking.json()["id"]
    booking_ref = booking.json()["booking_ref"]
    total_amount = booking.json()["total_amount"]

    # 1. Simulate FAILED payment
    fail_res = client.post(
        "/api/v1/payments/mock/simulate",
        headers=_headers(cust_token),
        json={"booking_ref": booking_ref, "method": "card_demo", "simulate_outcome": "failed"},
    )
    assert fail_res.status_code == 200
    assert fail_res.json()["status"] == "failed"
    assert fail_res.json()["is_mock"] is True
    assert "DEMO" in fail_res.json()["demo_label"]
    assert fail_res.json()["booking_id"] == booking_id

    # 2. Retry and simulate SUCCESSFUL payment
    ok_res = client.post(
        "/api/v1/payments/mock/simulate",
        headers=_headers(cust_token),
        json={"booking_ref": booking_ref, "method": "upi_demo", "simulate_outcome": "success"},
    )
    assert ok_res.status_code == 200
    assert ok_res.json()["status"] == "paid_demo"
    assert ok_res.json()["amount"] == total_amount
    assert ok_res.json()["booking_id"] == booking_id
    assert ok_res.json()["paid_at"] is not None

    # 3. Check payment status endpoint
    status_res = client.get(f"/api/v1/payments/booking/{booking_ref}", headers=_headers(cust_token))
    assert status_res.status_code == 200
    assert status_res.json()["status"] == "paid_demo"

    # 4. Generate sample DEMO booking receipt
    receipt_res = client.get(f"/api/v1/payments/booking/{booking_ref}/receipt", headers=_headers(cust_token))
    assert receipt_res.status_code == 200
    receipt = receipt_res.json()
    assert "DEMO" in receipt["demo_banner"]
    assert receipt["booking_ref"] == booking_ref
    assert receipt["payment_status"] == "paid_demo"
    assert receipt["total_amount"] == total_amount
    assert receipt["is_mock"] is True
