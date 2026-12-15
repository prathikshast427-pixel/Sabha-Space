import secrets
from fastapi.testclient import TestClient
import pytest
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from app.core.config import settings
from app.db.database import Base, get_db
from app.main import app


@pytest.fixture()
def workflow_client(tmp_path, monkeypatch):
    db_file = tmp_path / "test_verification.db"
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
        yield client, upload_dir
    app.dependency_overrides.clear()
    engine.dispose()


def _login(client: TestClient, email: str, password: str) -> str:
    res = client.post("/api/v1/auth/login", json={"email": email, "password": password})
    assert res.status_code == 200, res.text
    return res.json()["access_token"]


def _headers(token: str) -> dict:
    return {"Authorization": f"Bearer {token}"}


def test_complete_owner_manager_admin_verification_workflow(workflow_client):
    client, upload_dir = workflow_client

    cust_pwd = secrets.token_urlsafe(12)
    owner_pwd = secrets.token_urlsafe(12)
    mgr_pwd = secrets.token_urlsafe(12)
    admin_pwd = secrets.token_urlsafe(12)

    # Register accounts
    assert client.post(
        "/api/v1/auth/register/customer",
        json={"full_name": "Customer One", "email": "cust@wf.in", "password": cust_pwd},
    ).status_code == 201
    assert client.post(
        "/api/v1/auth/register/owner",
        json={
            "full_name": "Owner One",
            "email": "owner@wf.in",
            "password": owner_pwd,
            "organization_name": "Kaveri Trust",
        },
    ).status_code == 201
    assert client.post(
        "/api/v1/auth/register/manager",
        json={"full_name": "Manager One", "email": "mgr@wf.in", "password": mgr_pwd},
    ).status_code == 201
    assert client.post(
        "/api/v1/auth/admin/setup",
        headers={"X-Admin-Setup-Key": settings.ADMIN_SETUP_KEY},
        json={"full_name": "Admin One", "email": "admin@wf.in", "password": admin_pwd},
    ).status_code == 201

    cust_token = _login(client, "cust@wf.in", cust_pwd)
    owner_token = _login(client, "owner@wf.in", owner_pwd)
    mgr_token = _login(client, "mgr@wf.in", mgr_pwd)
    admin_token = _login(client, "admin@wf.in", admin_pwd)

    # 1. Owner registers a hall (starts pending & not publicly bookable)
    hall_res = client.post(
        "/api/v1/owner/halls",
        headers=_headers(owner_token),
        json={
            "name": "Kaveri Community Bhavan",
            "category": "mandapam",
            "address": "11th Main, Jayanagar",
            "locality": "Jayanagar",
            "city": "Bengaluru",
            "state": "Karnataka",
            "pincode": "560041",
            "capacity": 500,
            "price_per_day": 75000,
        },
    )
    assert hall_res.status_code == 201, hall_res.text
    hall_id = hall_res.json()["id"]
    assert hall_res.json()["verification_status"] == "pending"
    assert hall_res.json()["is_publicly_bookable"] is False

    # Not in public search yet
    assert client.get("/api/v1/public/halls").json() == []

    # 2. File validation: reject .exe and >5MB
    bad_ext = client.post(
        f"/api/v1/owner/halls/{hall_id}/documents",
        headers=_headers(owner_token),
        data={"document_type": "Ownership Deed"},
        files={"file": ("malware.exe", b"MZ", "application/octet-stream")},
    )
    assert bad_ext.status_code == 400

    too_big = client.post(
        f"/api/v1/owner/halls/{hall_id}/documents",
        headers=_headers(owner_token),
        data={"document_type": "Ownership Deed"},
        files={"file": ("huge.pdf", b"x" * (5 * 1024 * 1024 + 10), "application/pdf")},
    )
    assert too_big.status_code == 413

    # 3. Owner submits valid dummy ownership evidence & owner identity
    dummy_pdf_bytes = b"%PDF-1.4\n% Dummy Ownership Deed for Prototype Testing\n"
    doc_res = client.post(
        f"/api/v1/owner/halls/{hall_id}/documents",
        headers=_headers(owner_token),
        data={"document_type": "Ownership Deed"},
        files={"file": ("dummy_deed.pdf", dummy_pdf_bytes, "application/pdf")},
    )
    assert doc_res.status_code == 201, doc_res.text
    hall_doc_id = doc_res.json()["id"]
    assert "file_path" not in doc_res.json()

    owner_id_doc = client.post(
        "/api/v1/owner/verification-documents",
        headers=_headers(owner_token),
        data={"document_type": "Host Identity (Dummy)"},
        files={"file": ("dummy_owner_id.png", b"\x89PNG\r\n\x1a\nDUMMY", "image/png")},
    )
    assert owner_id_doc.status_code == 201

    status_res = client.get("/api/v1/owner/verification-status", headers=_headers(owner_token))
    assert status_res.status_code == 200
    assert status_res.json()["owner_verification_status"] == "pending"
    assert len(status_res.json()["submitted_records"]) == 2

    # 4. Manager submits evidence and requests hall access
    mgr_doc_res = client.post(
        "/api/v1/manager/verification-documents",
        headers=_headers(mgr_token),
        data={"document_type": "Manager Authorisation Letter (Dummy)"},
        files={"file": ("dummy_mgr_auth.pdf", b"%PDF-1.4\nDummy Mgr", "application/pdf")},
    )
    assert mgr_doc_res.status_code == 201
    mgr_doc_id = mgr_doc_res.json()["id"]

    req_access = client.post(
        f"/api/v1/manager/halls/{hall_id}/request-access",
        headers=_headers(mgr_token),
    )
    assert req_access.status_code == 201
    auth_id = req_access.json()["id"]
    assert req_access.json()["approval_status"] == "pending"

    # Before owner approval, manager cannot access the hall
    assert client.get("/api/v1/manager/halls", headers=_headers(mgr_token)).json() == []
    assert client.get(f"/api/v1/halls/{hall_id}/manage", headers=_headers(mgr_token)).status_code == 403

    # 5. Owner approves manager & grants permissions, then tests revoke
    grant_res = client.put(
        f"/api/v1/owner/authorisations/{auth_id}",
        headers=_headers(owner_token),
        json={
            "approval_status": "approved",
            "can_approve_bookings": True,
            "can_manage_calendar": True,
            "can_edit_hall_details": False,
            "can_view_financials": False,
            "can_upload_documents": True,
        },
    )
    assert grant_res.status_code == 200
    assert grant_res.json()["approval_status"] == "approved"
    assert grant_res.json()["can_approve_bookings"] is True

    assert len(client.get("/api/v1/manager/halls", headers=_headers(mgr_token)).json()) == 1
    assert client.get(f"/api/v1/halls/{hall_id}/manage", headers=_headers(mgr_token)).status_code == 200

    # Revoke access
    revoke_res = client.put(
        f"/api/v1/owner/authorisations/{auth_id}",
        headers=_headers(owner_token),
        json={"approval_status": "revoked"},
    )
    assert revoke_res.status_code == 200
    assert revoke_res.json()["approval_status"] == "revoked"
    assert revoke_res.json()["can_approve_bookings"] is False
    assert client.get(f"/api/v1/halls/{hall_id}/manage", headers=_headers(mgr_token)).status_code == 403

    # Re-invite via owner invite endpoint
    reinvite_res = client.post(
        f"/api/v1/owner/halls/{hall_id}/managers/invite",
        headers=_headers(owner_token),
        json={"manager_email": "mgr@wf.in", "can_approve_bookings": True},
    )
    assert reinvite_res.status_code == 201
    assert reinvite_res.json()["approval_status"] == "approved"

    # 6. Admin security: non-admins cannot access admin verification endpoints or private downloads
    for token in (cust_token, owner_token, mgr_token):
        assert client.get("/api/v1/admin/verifications/pending", headers=_headers(token)).status_code == 403
        assert client.get(f"/api/v1/admin/verifications/{hall_doc_id}/download", headers=_headers(token)).status_code == 403

    # Admin views pending queue and downloads private dummy PDF
    pending_list = client.get("/api/v1/admin/verifications/pending", headers=_headers(admin_token))
    assert pending_list.status_code == 200
    assert len(pending_list.json()) == 3

    dl = client.get(f"/api/v1/admin/verifications/{hall_doc_id}/download", headers=_headers(admin_token))
    assert dl.status_code == 200
    assert dl.content == dummy_pdf_bytes

    # Admin requests additional info on hall document
    info_req = client.post(
        f"/api/v1/admin/verifications/{hall_doc_id}/decision",
        headers=_headers(admin_token),
        json={"decision": "additional_info_required", "admin_notes": "Please include municipal seal page."},
    )
    assert info_req.status_code == 200
    assert info_req.json()["decision"] == "additional_info_required"
    assert client.get("/api/v1/public/halls").json() == []

    # Admin approves hall document -> hall becomes publicly bookable (no docs exposed)
    approve_hall = client.post(
        f"/api/v1/admin/verifications/{hall_doc_id}/decision",
        headers=_headers(admin_token),
        json={"decision": "approved", "admin_notes": "Ownership deed verified."},
    )
    assert approve_hall.status_code == 200
    assert approve_hall.json()["decision"] == "approved"

    public_halls = client.get("/api/v1/public/halls").json()
    assert len(public_halls) == 1
    assert public_halls[0]["id"] == hall_id
    assert public_halls[0]["is_publicly_bookable"] is True
    assert "documents" not in public_halls[0]
    assert "file_path" not in public_halls[0]

    # Admin rejects manager doc -> recorded in audit history
    reject_mgr = client.post(
        f"/api/v1/admin/verifications/{mgr_doc_id}/decision",
        headers=_headers(admin_token),
        json={"decision": "rejected", "admin_notes": "Sample letter signature missing."},
    )
    assert reject_mgr.status_code == 200

    history = client.get("/api/v1/admin/verifications/history", headers=_headers(admin_token)).json()
    assert len(history) == 3
    decisions = [h["decision"] for h in history]
    assert "rejected" in decisions
    assert "approved" in decisions
    assert "additional_info_required" in decisions
