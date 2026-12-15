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
def e2e_client(tmp_path, monkeypatch):
    db_file = tmp_path / "test_e2e.db"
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


def test_full_end_to_end_system_lifecycle(e2e_client):
    client = e2e_client

    # 1-4. Register & login all 4 roles
    c_pwd = secrets.token_urlsafe(12)
    o_pwd = secrets.token_urlsafe(12)
    m_pwd = secrets.token_urlsafe(12)
    a_pwd = secrets.token_urlsafe(12)

    assert client.post("/api/v1/auth/register/customer", json={"full_name": "E2E Customer", "email": "e2e_c@test.in", "password": c_pwd}).status_code == 201
    assert client.post("/api/v1/auth/register/owner", json={"full_name": "E2E Owner", "email": "e2e_o@test.in", "password": o_pwd, "organization_name": "E2E Trust"}).status_code == 201
    assert client.post("/api/v1/auth/register/manager", json={"full_name": "E2E Manager", "email": "e2e_m@test.in", "password": m_pwd}).status_code == 201
    assert client.post("/api/v1/auth/admin/setup", headers={"X-Admin-Setup-Key": settings.ADMIN_SETUP_KEY}, json={"full_name": "E2E Admin", "email": "e2e_a@test.in", "password": a_pwd}).status_code == 201

    # Invalid form submission check (short password -> 422 structured error)
    bad_reg = client.post("/api/v1/auth/register/customer", json={"full_name": "X", "email": "bad-email", "password": "123"})
    assert bad_reg.status_code == 422
    assert bad_reg.json()["success"] is False
    assert bad_reg.json()["error"] == "ValidationError"

    c_tok = _login(client, "e2e_c@test.in", c_pwd)
    o_tok = _login(client, "e2e_o@test.in", o_pwd)
    m_tok = _login(client, "e2e_m@test.in", m_pwd)
    a_tok = _login(client, "e2e_a@test.in", a_pwd)

    # 5. Owner registers hall, uploads photo & private doc, Admin approves
    hall_id = client.post(
        "/api/v1/halls",
        headers=_headers(o_tok),
        json={
            "name": "E2E Heritage Mandapam",
            "category": "mandapam",
            "address": "100 Feet Road",
            "locality": "Indiranagar",
            "city": "Bengaluru",
            "state": "Karnataka",
            "pincode": "560038",
            "capacity": 500,
            "price_per_day": 85000,
        },
    ).json()["id"]

    photo_res = client.post(
        f"/api/v1/halls/{hall_id}/photos",
        headers=_headers(o_tok),
        data={"caption": "Facade", "is_primary": "true"},
        files={"file": ("facade.png", b"\x89PNG\r\n\x1a\nE2E", "image/png")},
    )
    assert photo_res.status_code == 201

    doc_id = client.post(
        f"/api/v1/owner/halls/{hall_id}/documents",
        headers=_headers(o_tok),
        data={"document_type": "Municipal Permit"},
        files={"file": ("permit.pdf", b"%PDF-1.4\nE2E", "application/pdf")},
    ).json()["id"]

    # Non-admin cannot review/download doc
    assert client.get(f"/api/v1/admin/verifications/{doc_id}/download", headers=_headers(c_tok)).status_code == 403
    assert client.post(f"/api/v1/admin/verifications/{doc_id}/decision", headers=_headers(a_tok), json={"decision": "approved", "admin_notes": "E2E OK"}).status_code == 200

    # 6. Public search & filtering
    search = client.get("/api/v1/public/halls?location=Bengaluru&min_capacity=400&max_price=90000")
    assert search.status_code == 200
    assert len(search.json()) == 1

    # 7-9. Owner authorises manager -> Customer books -> Manager confirms -> Overlapping booking blocked (409)
    client.post(
        f"/api/v1/owner/halls/{hall_id}/managers/invite",
        headers=_headers(o_tok),
        json={"manager_email": "e2e_m@test.in", "can_approve_bookings": True, "can_manage_calendar": True},
    )

    event_dt = (date.today() + timedelta(days=20)).isoformat()
    b1 = client.post(
        "/api/v1/bookings",
        headers=_headers(c_tok),
        json={"hall_id": hall_id, "event_type": "Wedding", "event_date": event_dt, "slot_type": "full_day", "guest_count": 300},
    )
    assert b1.status_code == 201
    ref1 = b1.json()["booking_ref"]

    # Manager confirms b1
    assert client.post(f"/api/v1/bookings/{ref1}/decision", headers=_headers(m_tok), json={"decision": "confirmed"}).status_code == 200

    # Overlapping booking rejected
    b2 = client.post(
        "/api/v1/bookings",
        headers=_headers(c_tok),
        json={"hall_id": hall_id, "event_type": "Reception", "event_date": event_dt, "slot_type": "evening_half", "guest_count": 200},
    )
    assert b2.status_code == 409

    # 10. Mock payment & receipt
    pay = client.post("/api/v1/payments/mock/simulate", headers=_headers(c_tok), json={"booking_ref": ref1, "method": "upi_demo", "simulate_outcome": "success"})
    assert pay.status_code == 200
    assert pay.json()["status"] == "paid_demo"
    rcpt = client.get(f"/api/v1/payments/booking/{ref1}/receipt", headers=_headers(c_tok))
    assert rcpt.status_code == 200
    assert "DEMO" in rcpt.json()["demo_banner"]

    # 11. Logout invalidates token
    assert client.post("/api/v1/auth/logout", headers=_headers(c_tok)).status_code == 200
    assert client.get("/api/v1/auth/me", headers=_headers(c_tok)).status_code == 401
