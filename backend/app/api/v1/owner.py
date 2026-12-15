from datetime import datetime, timezone
from typing import List
from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile, status
from sqlalchemy.orm import Session

from app.core.deps import require_roles
from app.core.storage import save_private_verification_file
from app.db.database import get_db
from app.models.authorisation import AuthorisationStatus, HallAuthorisation
from app.models.hall import Hall
from app.models.user import User, UserRole, VerificationStatus
from app.models.verification import VerificationRecord, VerificationTargetType
from app.schemas.verification import (
    AuthorisationOut,
    AuthorisationPermissionUpdate,
    HallCreateRequest,
    HallOut,
    ManagerInviteRequest,
    OwnerVerificationStatusOut,
    VerificationSummaryOut,
)

router = APIRouter(prefix="/api/v1/owner", tags=["Owner Verification & Hall Management"])


@router.post("/halls", response_model=HallOut, status_code=status.HTTP_201_CREATED, summary="Register a new community hall")
def register_hall(
    payload: HallCreateRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(UserRole.OWNER)),
):
    hall = Hall(
        owner_id=current_user.id,
        name=payload.name.strip(),
        category=payload.category.strip().lower(),
        description=payload.description,
        address=payload.address,
        locality=payload.locality,
        city=payload.city,
        state=payload.state,
        pincode=payload.pincode,
        capacity=payload.capacity,
        dining_capacity=payload.dining_capacity,
        parking_count=payload.parking_count,
        price_per_day=payload.price_per_day,
        half_day_price=payload.half_day_price,
        security_deposit=payload.security_deposit,
        verification_status=VerificationStatus.PENDING,
        is_publicly_bookable=False,
    )
    db.add(hall)
    db.commit()
    db.refresh(hall)
    return hall


@router.post(
    "/halls/{hall_id}/documents",
    response_model=VerificationSummaryOut,
    status_code=status.HTTP_201_CREATED,
    summary="Submit private ownership or compliance evidence for a hall",
)
async def submit_hall_document(
    hall_id: int,
    document_type: str = Form(..., min_length=2, max_length=120),
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(UserRole.OWNER)),
):
    hall = db.query(Hall).filter(Hall.id == hall_id).first()
    if hall is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Hall not found.")
    if hall.owner_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="You can only upload documents for your own halls.")

    original_name, stored_path = await save_private_verification_file(file)
    record = VerificationRecord(
        target_type=VerificationTargetType.HALL_DOCUMENT,
        user_id=current_user.id,
        hall_id=hall.id,
        document_type=document_type.strip(),
        document_name=original_name,
        file_path=stored_path,
        decision=VerificationStatus.PENDING,
    )
    hall.verification_status = VerificationStatus.PENDING
    hall.is_publicly_bookable = False
    db.add(record)
    db.commit()
    db.refresh(record)
    return record


@router.post(
    "/verification-documents",
    response_model=VerificationSummaryOut,
    status_code=status.HTTP_201_CREATED,
    summary="Submit owner identity verification evidence (private)",
)
async def submit_owner_identity_document(
    document_type: str = Form(..., min_length=2, max_length=120),
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(UserRole.OWNER)),
):
    original_name, stored_path = await save_private_verification_file(file)
    record = VerificationRecord(
        target_type=VerificationTargetType.HOST,
        user_id=current_user.id,
        hall_id=None,
        document_type=document_type.strip(),
        document_name=original_name,
        file_path=stored_path,
        decision=VerificationStatus.PENDING,
    )
    current_user.verification_status = VerificationStatus.PENDING
    db.add(record)
    db.commit()
    db.refresh(record)
    return record


@router.get("/verification-status", response_model=OwnerVerificationStatusOut, summary="View owner and hall verification status")
def get_owner_verification_status(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(UserRole.OWNER)),
):
    halls = db.query(Hall).filter(Hall.owner_id == current_user.id).all()
    records = (
        db.query(VerificationRecord)
        .filter(VerificationRecord.user_id == current_user.id)
        .order_by(VerificationRecord.created_at.desc())
        .all()
    )
    return OwnerVerificationStatusOut(
        owner_id=current_user.id,
        owner_verification_status=current_user.verification_status,
        halls=halls,
        submitted_records=records,
    )


@router.post(
    "/halls/{hall_id}/managers/invite",
    response_model=AuthorisationOut,
    status_code=status.HTTP_201_CREATED,
    summary="Invite or add an authorised manager to a hall",
)
def invite_manager(
    hall_id: int,
    payload: ManagerInviteRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(UserRole.OWNER)),
):
    hall = db.query(Hall).filter(Hall.id == hall_id).first()
    if hall is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Hall not found.")
    if hall.owner_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="You can only invite managers to your own halls.")

    manager = (
        db.query(User)
        .filter(User.email == payload.manager_email.strip().lower(), User.role == UserRole.MANAGER)
        .first()
    )
    if manager is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Registered manager account not found.")

    existing = (
        db.query(HallAuthorisation)
        .filter(HallAuthorisation.hall_id == hall.id, HallAuthorisation.manager_id == manager.id)
        .first()
    )
    now = datetime.now(timezone.utc)
    if existing is not None:
        existing.approval_status = AuthorisationStatus.APPROVED
        existing.can_approve_bookings = payload.can_approve_bookings
        existing.can_manage_calendar = payload.can_manage_calendar
        existing.can_edit_hall_details = payload.can_edit_hall_details
        existing.can_view_financials = payload.can_view_financials
        existing.can_upload_documents = payload.can_upload_documents
        existing.approved_at = now
        existing.revoked_at = None
        db.commit()
        db.refresh(existing)
        return existing

    auth = HallAuthorisation(
        hall_id=hall.id,
        owner_id=current_user.id,
        manager_id=manager.id,
        approval_status=AuthorisationStatus.APPROVED,
        can_approve_bookings=payload.can_approve_bookings,
        can_manage_calendar=payload.can_manage_calendar,
        can_edit_hall_details=payload.can_edit_hall_details,
        can_view_financials=payload.can_view_financials,
        can_upload_documents=payload.can_upload_documents,
        approved_at=now,
    )
    db.add(auth)
    db.commit()
    db.refresh(auth)
    return auth


@router.put(
    "/authorisations/{auth_id}",
    response_model=AuthorisationOut,
    summary="Grant, update, or revoke manager permissions for a hall",
)
def update_manager_authorisation(
    auth_id: int,
    payload: AuthorisationPermissionUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(UserRole.OWNER)),
):
    auth = db.query(HallAuthorisation).filter(HallAuthorisation.id == auth_id).first()
    if auth is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Authorisation record not found.")
    if auth.owner_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="You can only manage authorisations for your own halls.")

    now = datetime.now(timezone.utc)
    auth.approval_status = payload.approval_status
    if payload.approval_status == AuthorisationStatus.REVOKED:
        auth.can_approve_bookings = False
        auth.can_manage_calendar = False
        auth.can_edit_hall_details = False
        auth.can_view_financials = False
        auth.can_upload_documents = False
        auth.revoked_at = now
    else:
        auth.can_approve_bookings = payload.can_approve_bookings
        auth.can_manage_calendar = payload.can_manage_calendar
        auth.can_edit_hall_details = payload.can_edit_hall_details
        auth.can_view_financials = payload.can_view_financials
        auth.can_upload_documents = payload.can_upload_documents
        if payload.approval_status == AuthorisationStatus.APPROVED:
            auth.approved_at = now
            auth.revoked_at = None

    db.commit()
    db.refresh(auth)
    return auth


@router.get("/authorisations", response_model=List[AuthorisationOut], summary="List all manager authorisations for owned halls")
def list_owner_authorisations(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(UserRole.OWNER)),
):
    return (
        db.query(HallAuthorisation)
        .filter(HallAuthorisation.owner_id == current_user.id)
        .order_by(HallAuthorisation.created_at.desc())
        .all()
    )
