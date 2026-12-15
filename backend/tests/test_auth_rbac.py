import secrets
from fastapi.testclient import TestClient
import pytest
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from app.core.config import settings
from app.db.database import Base, get_db
from app.main import app
from app.models.authorisation import AuthorisationStatus, HallAuthorisation
from app.models.hall import Hall
from app.models.user import VerificationStatus


@pytest.fixture()
def test_client(tmp_path):
    db_file = tmp_path / "test_sabhaspace.db"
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
        yield client, TestingSessionLocal
    app.dependency_overrides.clear()
    engine.dispose()


def _login(client: TestClient, email: str, password: str) -> str:
    res = client.post("/api/v1/auth/login", json={"email": email, "password": password})
    assert res.status_code == 200, res.text
    return res.json()["access_token"]


def _auth_headers(token: str) -> dict:
    return {"Authorization": f"Bearer {token}"}


def test_all_four_roles_and_rbac(test_client):
    client, SessionLocal = test_client

    cust_pwd = secrets.token_urlsafe(12)
    owner1_pwd = secrets.token_urlsafe(12)
    owner2_pwd = secrets.token_urlsafe(12)
    mgr_pwd = secrets.token_urlsafe(12)
    admin_pwd = secrets.token_urlsafe(12)

    # 1. Customer registration & RBAC
    r = client.post(
        "/api/v1/auth/register/customer",
        json={"full_name": "Ananya Customer", "email": "cust@test.in", "password": cust_pwd},
    )
    assert r.status_code == 201, r.text
    assert r.json()["role"] == "customer"
    cust_token = _login(client, "cust@test.in", cust_pwd)

    assert client.get("/api/v1/auth/me", headers=_auth_headers(cust_token)).status_code == 200
    assert client.get("/api/v1/customer/dashboard", headers=_auth_headers(cust_token)).status_code == 200
    assert client.get("/api/v1/host/dashboard", headers=_auth_headers(cust_token)).status_code == 403
    assert client.get("/api/v1/manager/dashboard", headers=_auth_headers(cust_token)).status_code == 403
    assert client.get("/api/v1/admin/dashboard", headers=_auth_headers(cust_token)).status_code == 403

    # 2. Owners registration & hall ownership isolation
    r = client.post(
        "/api/v1/auth/register/owner",
        json={
            "full_name": "Raghav Owner",
            "email": "owner1@test.in",
            "password": owner1_pwd,
            "organization_name": "Sri Trust",
        },
    )
    assert r.status_code == 201, r.text
    owner1_id = r.json()["id"]
    owner1_token = _login(client, "owner1@test.in", owner1_pwd)

    r = client.post(
        "/api/v1/auth/register/owner",
        json={
            "full_name": "Other Owner",
            "email": "owner2@test.in",
            "password": owner2_pwd,
            "organization_name": "Other Trust",
        },
    )
    assert r.status_code == 201, r.text
    owner2_id = r.json()["id"]
    owner2_token = _login(client, "owner2@test.in", owner2_pwd)

    # 3. Authorised Manager registration
    r = client.post(
        "/api/v1/auth/register/manager",
        json={"full_name": "Karthik Manager", "email": "manager@test.in", "password": mgr_pwd},
    )
    assert r.status_code == 201, r.text
    mgr_id = r.json()["id"]
    mgr_token = _login(client, "manager@test.in", mgr_pwd)

    # Seed two halls and assign manager ONLY to hall1 (approved)
    with SessionLocal() as db:
        hall1 = Hall(
            owner_id=owner1_id,
            name="Hall One",
            category="mandapam",
            address="1st Main",
            locality="Indiranagar",
            city="Bengaluru",
            state="Karnataka",
            pincode="560038",
            capacity=500,
            price_per_day=80000,
            verification_status=VerificationStatus.VERIFIED,
            is_publicly_bookable=True,
        )
        hall2 = Hall(
            owner_id=owner2_id,
            name="Hall Two",
            category="banquet",
            address="2nd Main",
            locality="Dadar",
            city="Mumbai",
            state="Maharashtra",
            pincode="400028",
            capacity=400,
            price_per_day=90000,
            verification_status=VerificationStatus.VERIFIED,
            is_publicly_bookable=True,
        )
        db.add_all([hall1, hall2])
        db.commit()
        db.refresh(hall1)
        db.refresh(hall2)
        hall1_id, hall2_id = hall1.id, hall2.id

        # Before approval, manager cannot access hall1
        assert (
            client.get(f"/api/v1/halls/{hall1_id}/manage", headers=_auth_headers(mgr_token)).status_code
            == 403
        )

        auth = HallAuthorisation(
            hall_id=hall1_id,
            owner_id=owner1_id,
            manager_id=mgr_id,
            approval_status=AuthorisationStatus.APPROVED,
            can_approve_bookings=True,
        )
        db.add(auth)
        db.commit()

    # Owner RBAC
    assert client.get("/api/v1/host/dashboard", headers=_auth_headers(owner1_token)).status_code == 200
    assert client.get(f"/api/v1/halls/{hall1_id}/manage", headers=_auth_headers(owner1_token)).status_code == 200
    assert client.get(f"/api/v1/halls/{hall2_id}/manage", headers=_auth_headers(owner1_token)).status_code == 403
    assert client.get("/api/v1/admin/dashboard", headers=_auth_headers(owner1_token)).status_code == 403

    # Manager RBAC
    assert client.get("/api/v1/host/dashboard", headers=_auth_headers(mgr_token)).status_code == 200
    assert client.get("/api/v1/manager/dashboard", headers=_auth_headers(mgr_token)).status_code == 200
    assert client.get(f"/api/v1/halls/{hall1_id}/manage", headers=_auth_headers(mgr_token)).status_code == 200
    assert client.get(f"/api/v1/halls/{hall2_id}/manage", headers=_auth_headers(mgr_token)).status_code == 403
    assert client.get("/api/v1/admin/dashboard", headers=_auth_headers(mgr_token)).status_code == 403

    # 4. Administrator setup & protection
    assert client.get("/api/v1/admin/dashboard").status_code == 401
    bad_admin = client.post(
        "/api/v1/auth/admin/setup",
        headers={"X-Admin-Setup-Key": "wrong-setup-key"},
        json={"full_name": "Meera Admin", "email": "admin@test.in", "password": admin_pwd},
    )
    assert bad_admin.status_code == 403

    good_admin = client.post(
        "/api/v1/auth/admin/setup",
        headers={"X-Admin-Setup-Key": settings.ADMIN_SETUP_KEY},
        json={"full_name": "Meera Admin", "email": "admin@test.in", "password": admin_pwd},
    )
    assert good_admin.status_code == 201, good_admin.text
    admin_token = _login(client, "admin@test.in", admin_pwd)
    assert client.get("/api/v1/admin/dashboard", headers=_auth_headers(admin_token)).status_code == 200

    # 5. Logout & token revocation
    logout_res = client.post("/api/v1/auth/logout", headers=_auth_headers(cust_token))
    assert logout_res.status_code == 200
    assert client.get("/api/v1/auth/me", headers=_auth_headers(cust_token)).status_code == 401
