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
def booking_client(tmp_path, monkeypatch):
    db_file = tmp_path / "test_bookings.db"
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


def test_overlapping_bookings_availability_and_host_decisions(booking_client):
    client = booking_client
    c1_pwd = secrets.token_urlsafe(12)
    c2_pwd = secrets.token_urlsafe(12)
    owner_pwd = secrets.token_urlsafe(12)
    mgr_pwd = secrets.token_urlsafe(12)
    admin_pwd = secrets.token_urlsafe(12)

    assert client.post("/api/v1/auth/register/customer", json={"full_name": "Cust 1", "email": "c1@b.in", "password": c1_pwd}).status_code == 201
    assert client.post("/api/v1/auth/register/customer", json={"full_name": "Cust 2", "email": "c2@b.in", "password": c2_pwd}).status_code == 201
    assert client.post("/api/v1/auth/register/owner", json={"full_name": "Owner", "email": "o@b.in", "password": owner_pwd, "organization_name": "Trust"}).status_code == 201
    assert client.post("/api/v1/auth/register/manager", json={"full_name": "Manager", "email": "m@b.in", "password": mgr_pwd}).status_code == 201
    assert client.post("/api/v1/auth/admin/setup", headers={"X-Admin-Setup-Key": settings.ADMIN_SETUP_KEY}, json={"full_name": "Admin", "email": "a@b.in", "password": admin_pwd}).status_code == 201

    c1_token = _login(client, "c1@b.in", c1_pwd)
    c2_token = _login(client, "c2@b.in", c2_pwd)
    owner_token = _login(client, "o@b.in", owner_pwd)
    mgr_token = _login(client, "m@b.in", mgr_pwd)
    admin_token = _login(client, "a@b.in", admin_pwd)

    # Create & approve a hall
    hall_id = client.post(
        "/api/v1/halls",
        headers=_headers(owner_token),
        json={
            "name": "Shanti Sabha",
            "category": "mandapam",
            "address": "Main Rd",
            "locality": "Jayanagar",
            "city": "Bengaluru",
            "state": "Karnataka",
            "pincode": "560041",
            "capacity": 500,
            "price_per_day": 80000,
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

    future_date = (date.today() + timedelta(days=30)).isoformat()
    blocked_date = (date.today() + timedelta(days=35)).isoformat()
    past_date = (date.today() - timedelta(days=2)).isoformat()

    # 1. Host blocks a date -> customer cannot book it
    assert (
        client.post(
            f"/api/v1/halls/{hall_id}/blocked-dates",
            headers=_headers(owner_token),
            json={"blocked_date": blocked_date, "reason": "Maintenance"},
        ).status_code
        == 201
    )
    assert (
        client.post(
            "/api/v1/bookings",
            headers=_headers(c1_token),
            json={"hall_id": hall_id, "event_type": "Wedding", "event_date": blocked_date, "slot_type": "full_day", "guest_count": 200},
        ).status_code
        == 409
    )

    # Past date & over-capacity validation
    assert (
        client.post(
            "/api/v1/bookings",
            headers=_headers(c1_token),
            json={"hall_id": hall_id, "event_type": "Wedding", "event_date": past_date, "slot_type": "full_day", "guest_count": 200},
        ).status_code
        == 400
    )
    assert (
        client.post(
            "/api/v1/bookings",
            headers=_headers(c1_token),
            json={"hall_id": hall_id, "event_type": "Wedding", "event_date": future_date, "slot_type": "full_day", "guest_count": 900},
        ).status_code
        == 400
    )

    # 2. Two overlapping pending booking requests for the same date
    b1 = client.post(
        "/api/v1/bookings",
        headers=_headers(c1_token),
        json={"hall_id": hall_id, "event_type": "Wedding", "event_date": future_date, "slot_type": "full_day", "guest_count": 300},
    )
    assert b1.status_code == 201, b1.text
    ref1 = b1.json()["booking_ref"]

    b2 = client.post(
        "/api/v1/bookings",
        headers=_headers(c2_token),
        json={"hall_id": hall_id, "event_type": "Engagement", "event_date": future_date, "slot_type": "morning_half", "guest_count": 200},
    )
    assert b2.status_code == 201, b2.text
    ref2 = b2.json()["booking_ref"]

    # Unauthorised manager & customers cannot accept bookings
    assert client.post(f"/api/v1/bookings/{ref1}/decision", headers=_headers(c1_token), json={"decision": "confirmed"}).status_code == 403
    assert client.post(f"/api/v1/bookings/{ref1}/decision", headers=_headers(mgr_token), json={"decision": "confirmed"}).status_code == 403

    # 3. Owner confirms booking 1
    confirm1 = client.post(f"/api/v1/bookings/{ref1}/decision", headers=_headers(owner_token), json={"decision": "confirmed"})
    assert confirm1.status_code == 200
    assert confirm1.json()["status"] == "confirmed"

    # 4. Attempting to confirm overlapping booking 2 MUST fail with 409 Conflict!
    confirm2 = client.post(f"/api/v1/bookings/{ref2}/decision", headers=_headers(owner_token), json={"decision": "confirmed"})
    assert confirm2.status_code == 409

    # New booking request on already confirmed slot MUST also fail with 409 Conflict!
    b3 = client.post(
        "/api/v1/bookings",
        headers=_headers(c2_token),
        json={"hall_id": hall_id, "event_type": "Reception", "event_date": future_date, "slot_type": "evening_half", "guest_count": 150},
    )
    assert b3.status_code == 409

    # Availability endpoint reflects confirmed slot & blocked date
    avail = client.get(f"/api/v1/public/halls/{hall_id}/availability").json()
    assert len(avail["booked_slots"]) == 1
    assert avail["booked_slots"][0]["booking_ref"] == ref1
    assert blocked_date in avail["blocked_dates"]

    # Host availability endpoint respects RBAC & reflects unblock immediately
    assert client.get(f"/api/v1/halls/{hall_id}/availability", headers=_headers(c1_token)).status_code == 403
    assert client.get(f"/api/v1/halls/{hall_id}/availability", headers=_headers(mgr_token)).status_code == 403
    host_avail = client.get(f"/api/v1/halls/{hall_id}/availability", headers=_headers(owner_token))
    assert host_avail.status_code == 200
    assert blocked_date in host_avail.json()["blocked_dates"]

    unblock_res = client.delete(
        f"/api/v1/halls/{hall_id}/blocked-dates/{blocked_date}",
        headers=_headers(owner_token),
    )
    assert unblock_res.status_code == 200
    assert blocked_date not in client.get(f"/api/v1/public/halls/{hall_id}/availability").json()["blocked_dates"]
    assert blocked_date not in client.get(f"/api/v1/halls/{hall_id}/availability", headers=_headers(owner_token)).json()["blocked_dates"]

    # 5. Customer cancels booking 1 -> frees the slot so booking 2 can now be confirmed!
    cancel1 = client.post(f"/api/v1/bookings/{ref1}/cancel", headers=_headers(c1_token))
    assert cancel1.status_code == 200
    assert cancel1.json()["status"] == "cancelled"

    confirm2_after_cancel = client.post(f"/api/v1/bookings/{ref2}/decision", headers=_headers(owner_token), json={"decision": "confirmed"})
    assert confirm2_after_cancel.status_code == 200
    assert confirm2_after_cancel.json()["status"] == "confirmed"

    # Owner marks booking 2 as completed
    complete2 = client.post(f"/api/v1/bookings/{ref2}/complete", headers=_headers(owner_token))
    assert complete2.status_code == 200
    assert complete2.json()["status"] == "completed"

    # Booking history check
    c1_history = client.get("/api/v1/bookings/my", headers=_headers(c1_token)).json()
    assert len(c1_history) == 1
    assert c1_history[0]["status"] == "cancelled"
