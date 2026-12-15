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
def dash_client(tmp_path, monkeypatch):
    db_file = tmp_path / "test_dashboards.db"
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


def test_all_four_role_dashboards_with_real_db_data(dash_client):
    client = dash_client
    cust_pwd = secrets.token_urlsafe(12)
    owner_pwd = secrets.token_urlsafe(12)
    mgr_pwd = secrets.token_urlsafe(12)
    admin_pwd = secrets.token_urlsafe(12)

    assert client.post("/api/v1/auth/register/customer", json={"full_name": "Cust", "email": "c@d.in", "password": cust_pwd}).status_code == 201
    assert client.post("/api/v1/auth/register/owner", json={"full_name": "Owner", "email": "o@d.in", "password": owner_pwd, "organization_name": "Trust"}).status_code == 201
    assert client.post("/api/v1/auth/register/manager", json={"full_name": "Mgr", "email": "m@d.in", "password": mgr_pwd}).status_code == 201
    assert client.post("/api/v1/auth/admin/setup", headers={"X-Admin-Setup-Key": settings.ADMIN_SETUP_KEY}, json={"full_name": "Admin", "email": "a@d.in", "password": admin_pwd}).status_code == 201

    c_tok = _login(client, "c@d.in", cust_pwd)
    o_tok = _login(client, "o@d.in", owner_pwd)
    m_tok = _login(client, "m@d.in", mgr_pwd)
    a_tok = _login(client, "a@d.in", admin_pwd)

    # Create & approve hall
    hall_id = client.post(
        "/api/v1/halls",
        headers=_headers(o_tok),
        json={
            "name": "Dashboard Hall",
            "category": "mandapam",
            "address": "MG Rd",
            "locality": "Central",
            "city": "Bengaluru",
            "state": "Karnataka",
            "pincode": "560001",
            "capacity": 500,
            "price_per_day": 60000,
        },
    ).json()["id"]

    doc_id = client.post(
        f"/api/v1/owner/halls/{hall_id}/documents",
        headers=_headers(o_tok),
        data={"document_type": "Permit"},
        files={"file": ("permit.pdf", b"%PDF-1.4\nOK", "application/pdf")},
    ).json()["id"]
    client.post(
        f"/api/v1/admin/verifications/{doc_id}/decision",
        headers=_headers(a_tok),
        json={"decision": "approved", "admin_notes": "Approved"},
    )

    # Invite manager with permissions
    client.post(
        f"/api/v1/owner/halls/{hall_id}/managers/invite",
        headers=_headers(o_tok),
        json={"manager_email": "m@d.in", "can_approve_bookings": True, "can_manage_calendar": True},
    )

    # Customer submits booking + review
    b = client.post(
        "/api/v1/bookings",
        headers=_headers(c_tok),
        json={
            "hall_id": hall_id,
            "event_type": "Wedding",
            "event_date": (date.today() + timedelta(days=15)).isoformat(),
            "slot_type": "full_day",
            "guest_count": 250,
        },
    ).json()

    rev = client.post(
        "/api/v1/reviews",
        headers=_headers(c_tok),
        json={"hall_id": hall_id, "booking_id": b["id"], "rating": 5, "comment": "Great hall!"},
    )
    assert rev.status_code == 201

    # 1. Customer dashboard
    c_dash = client.get("/api/v1/customer/dashboard", headers=_headers(c_tok))
    assert c_dash.status_code == 200
    assert len(c_dash.json()["upcoming_bookings"]) == 1
    assert len(c_dash.json()["booking_history"]) == 1
    assert len(c_dash.json()["reviews"]) == 1

    # 2. Owner dashboard
    o_dash = client.get("/api/v1/owner/dashboard", headers=_headers(o_tok))
    assert o_dash.status_code == 200
    assert len(o_dash.json()["registered_halls"]) == 1
    assert len(o_dash.json()["manager_authorisations"]) == 1
    assert len(o_dash.json()["booking_requests"]) == 1

    # 3. Manager dashboard
    m_dash = client.get("/api/v1/manager/dashboard", headers=_headers(m_tok))
    assert m_dash.status_code == 200
    assert len(m_dash.json()["assigned_halls"]) == 1
    assert len(m_dash.json()["permissions"]) == 1
    assert len(m_dash.json()["booking_requests"]) == 1

    # 4. Admin dashboard & admin lists
    a_dash = client.get("/api/v1/admin/dashboard", headers=_headers(a_tok))
    assert a_dash.status_code == 200
    assert a_dash.json()["total_users"] == 4
    assert a_dash.json()["total_halls"] == 1
    assert a_dash.json()["approved_listings"] == 1
    assert a_dash.json()["booking_stats"]["total"] == 1
    assert len(a_dash.json()["verification_history"]) == 1

    assert len(client.get("/api/v1/admin/users", headers=_headers(a_tok)).json()) == 4
    assert len(client.get("/api/v1/admin/halls", headers=_headers(a_tok)).json()) == 1
    assert len(client.get("/api/v1/admin/bookings", headers=_headers(a_tok)).json()) == 1
