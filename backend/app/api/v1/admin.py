from datetime import datetime, timezone
from pathlib import Path
from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session

from app.core.deps import require_roles
from app.db.database import get_db
from app.models.hall import Hall
from app.models.user import User, UserRole, VerificationStatus
from app.models.verification import VerificationAuditLog, VerificationRecord, VerificationTargetType
from app.schemas.verification import (
    AdminVerificationDecisionRequest,
    VerificationAuditLogOut,
    VerificationSummaryOut,
)

router = APIRouter(prefix="/api/v1/admin/verifications", tags=["Admin Verification Governance"])

ALLOWED_DECISIONS = {
    VerificationStatus.APPROVED,
    VerificationStatus.REJECTED,
    VerificationStatus.ADDITIONAL_INFO_REQUIRED,
}


@router.get("/pending", response_model=List[VerificationSummaryOut], summary="View pending & info-required verification requests")
def list_pending_verifications(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(UserRole.ADMIN)),
):
    return (
        db.query(VerificationRecord)
        .filter(
            VerificationRecord.decision.in_(
                [VerificationStatus.PENDING, VerificationStatus.ADDITIONAL_INFO_REQUIRED]
            )
        )
        .order_by(VerificationRecord.created_at.asc())
        .all()
    )


@router.get("/history", response_model=List[VerificationAuditLogOut], summary="View immutable verification audit history")
def get_verification_history(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(UserRole.ADMIN)),
):
    return (
        db.query(VerificationAuditLog)
        .order_by(VerificationAuditLog.created_at.desc())
        .all()
    )


@router.get("/{record_id}", response_model=VerificationSummaryOut, summary="Inspect a verification request (Admin only)")
def get_verification_record(
    record_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(UserRole.ADMIN)),
):
    record = db.query(VerificationRecord).filter(VerificationRecord.id == record_id).first()
    if record is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Verification record not found.")
    return record


@router.get("/{record_id}/download", summary="Securely download private verification document (Admin only)")
def download_verification_document(
    record_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(UserRole.ADMIN)),
):
    record = db.query(VerificationRecord).filter(VerificationRecord.id == record_id).first()
    if record is None or not record.file_path:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Verification document not found.")

    file_path = Path(record.file_path)
    if not file_path.exists():
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Stored document file is missing.")

    return FileResponse(path=str(file_path), filename=record.document_name)


@router.post(
    "/{record_id}/decision",
    response_model=VerificationSummaryOut,
    summary="Approve, reject, or request additional info with remarks",
)
def decide_verification(
    record_id: int,
    payload: AdminVerificationDecisionRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(UserRole.ADMIN)),
):
    if payload.decision not in ALLOWED_DECISIONS:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Decision must be 'approved', 'rejected', or 'additional_info_required'.",
        )

    record = db.query(VerificationRecord).filter(VerificationRecord.id == record_id).first()
    if record is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Verification record not found.")

    now = datetime.now(timezone.utc)
    record.decision = payload.decision
    record.admin_notes = payload.admin_notes.strip()
    record.reviewed_by_admin_id = current_user.id
    record.reviewed_at = now

    if record.target_type == VerificationTargetType.HOST and record.user_id is not None:
        user = db.query(User).filter(User.id == record.user_id).first()
        if user is not None:
            user.verification_status = payload.decision

    if record.target_type == VerificationTargetType.HALL_DOCUMENT and record.hall_id is not None:
        hall = db.query(Hall).filter(Hall.id == record.hall_id).first()
        if hall is not None:
            hall.verification_status = payload.decision
            hall.is_publicly_bookable = payload.decision == VerificationStatus.APPROVED

    audit_entry = VerificationAuditLog(
        verification_record_id=record.id,
        reviewed_by_admin_id=current_user.id,
        decision=payload.decision,
        admin_notes=record.admin_notes,
    )
    db.add(audit_entry)
    db.commit()
    db.refresh(record)
    return record
