import secrets
from fastapi.testclient import TestClient
import pytest
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from app.core.config import settings
from app.db.database import Base, get_db
from app.main import app


@pytest.fixture()
def hall_client(tmp_path, monkeypatch):
    db_file = tmp_path / "test_halls.db"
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


def test_hall_management_photos_and_public_discovery(hall_client):
    client = hall_client
    owner_pwd = secrets.token_urlsafe(12)
    mgr_pwd = secrets.token_urlsafe(12)
    admin_pwd = secrets.token_urlsafe(12)

    assert client.post(
        "/api/v1/auth/register/owner",
        json={"full_name": "Owner", "email": "o@halls.in", "password": owner_pwd, "organization_name": "Trust"},
    ).status_code == 201
    assert client.post(
        "/api/v1/auth/register/manager",
        json={"full_name": "Manager", "email": "m@halls.in", "password": mgr_pwd},
    ).status_code == 201
    assert client.post(
        "/api/v1/auth/admin/setup",
        headers={"X-Admin-Setup-Key": settings.ADMIN_SETUP_KEY},
        json={"full_name": "Admin", "email": "a@halls.in", "password": admin_pwd},
    ).status_code == 201

    owner_token = _login(client, "o@halls.in", owner_pwd)
    mgr_token = _login(client, "m@halls.in", mgr_pwd)
    admin_token = _login(client, "a@halls.in", admin_pwd)

    # 1. Owner creates two halls
    h1 = client.post(
        "/api/v1/halls",
        headers=_headers(owner_token),
        json={
            "name": "Lotus Mandapam",
            "category": "mandapam",
            "address": "MG Road",
            "locality": "Indiranagar",
            "city": "Bengaluru",
            "state": "Karnataka",
            "pincode": "560038",
            "capacity": 600,
            "price_per_day": 85000,
        },
    )
    assert h1.status_code == 201, h1.text
    h1_id = h1.json()["id"]

    h2 = client.post(
        "/api/v1/halls",
        headers=_headers(owner_token),
        json={
            "name": "Deccan Banquet",
            "category": "banquet",
            "address": "FC Road",
            "locality": "Deccan",
            "city": "Pune",
            "state": "Maharashtra",
            "pincode": "411004",
            "capacity": 300,
            "price_per_day": 55000,
        },
    )
    assert h2.status_code == 201
    h2_id = h2.json()["id"]

    # 2. Owner edits h1 (pricing, capacity, facilities, location)
    upd = client.put(
        f"/api/v1/halls/{h1_id}",
        headers=_headers(owner_token),
        json={
            "price_per_day": 90000,
            "capacity": 700,
            "dining_capacity": 350,
            "parking_count": 80,
            "amenities": ["Central Air Conditioning", "Valet Parking", "Dining Hall"],
            "locality": "Koramangala",
        },
    )
    assert upd.status_code == 200
    assert upd.json()["price_per_day"] == 90000
    assert upd.json()["capacity"] == 700
    assert upd.json()["locality"] == "Koramangala"
    assert "Central Air Conditioning" in upd.json()["amenities"]

    # 3. Upload hall photo
    bad_photo = client.post(
        f"/api/v1/halls/{h1_id}/photos",
        headers=_headers(owner_token),
        files={"file": ("bad.txt", b"hello", "text/plain")},
    )
    assert bad_photo.status_code == 400

    photo_res = client.post(
        f"/api/v1/halls/{h1_id}/photos",
        headers=_headers(owner_token),
        data={"caption": "Main Mandapam Stage", "is_primary": "true"},
        files={"file": ("hall.png", b"\x89PNG\r\n\x1a\nPHOTO", "image/png")},
    )
    assert photo_res.status_code == 201
    assert photo_res.json()["url"].startswith("/media/hall_photos/")

    # 4. Cannot publish unapproved hall
    assert (
        client.patch(
            f"/api/v1/halls/{h1_id}/status",
            headers=_headers(owner_token),
            json={"is_publicly_bookable": True},
        ).status_code
        == 400
    )

    # 5. Manager permission check for editing
    invite = client.post(
        f"/api/v1/owner/halls/{h1_id}/managers/invite",
        headers=_headers(owner_token),
        json={"manager_email": "m@halls.in", "can_edit_hall_details": False},
    )
    assert invite.status_code == 201
    auth_id = invite.json()["id"]
    assert (
        client.put(f"/api/v1/halls/{h1_id}", headers=_headers(mgr_token), json={"capacity": 720}).status_code == 403
    )

    client.put(
        f"/api/v1/owner/authorisations/{auth_id}",
        headers=_headers(owner_token),
        json={"approval_status": "approved", "can_edit_hall_details": True},
    )
    assert (
        client.put(f"/api/v1/halls/{h1_id}", headers=_headers(mgr_token), json={"capacity": 720}).status_code == 200
    )

    # 6. Admin approves h1 (h2 stays pending)
    doc1 = client.post(
        f"/api/v1/owner/halls/{h1_id}/documents",
        headers=_headers(owner_token),
        data={"document_type": "Municipal Permit"},
        files={"file": ("permit.pdf", b"%PDF-1.4\nPermit", "application/pdf")},
    ).json()["id"]
    client.post(
        f"/api/v1/admin/verifications/{doc1}/decision",
        headers=_headers(admin_token),
        json={"decision": "approved", "admin_notes": "Approved for listing."},
    )

    # 7. Public search & filters: only h1 is returned, never h2
    assert len(client.get("/api/v1/public/halls").json()) == 1
    assert len(client.get("/api/v1/public/halls?location=Koramangala").json()) == 1
    assert len(client.get("/api/v1/public/halls?location=Pune").json()) == 0
    assert len(client.get("/api/v1/public/halls?min_capacity=600&max_price=95000").json()) == 1
    assert len(client.get("/api/v1/public/halls?max_price=50000").json()) == 0
    assert len(client.get("/api/v1/public/halls?facilities=Central Air Conditioning,Valet Parking").json()) == 1
    assert len(client.get("/api/v1/public/halls?facilities=Swimming Pool").json()) == 0

    # View hall details
    assert client.get(f"/api/v1/public/halls/{h1_id}").status_code == 200
    assert client.get(f"/api/v1/public/halls/{h2_id}").status_code == 404

    # Owner pauses h1 -> hidden from public search
    pause = client.patch(
        f"/api/v1/halls/{h1_id}/status",
        headers=_headers(owner_token),
        json={"is_publicly_bookable": False},
    )
    assert pause.status_code == 200
    assert client.get("/api/v1/public/halls").json() == []
