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
from app.schemas.verification import AuthorisationOut, HallOut, VerificationSummaryOut

router = APIRouter(prefix="/api/v1/manager", tags=["Authorised Manager Workflows"])


@router.post(
    "/verification-documents",
    response_model=VerificationSummaryOut,
    status_code=status.HTTP_201_CREATED,
    summary="Submit manager identity and authorisation evidence (private)",
)
async def submit_manager_verification_document(
    document_type: str = Form(..., min_length=2, max_length=120),
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(UserRole.MANAGER)),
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


@router.post(
    "/halls/{hall_id}/request-access",
    response_model=AuthorisationOut,
    status_code=status.HTTP_201_CREATED,
    summary="Request owner approval to manage a hall",
)
def request_hall_access(
    hall_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(UserRole.MANAGER)),
):
    hall = db.query(Hall).filter(Hall.id == hall_id).first()
    if hall is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Hall not found.")

    existing = (
        db.query(HallAuthorisation)
        .filter(HallAuthorisation.hall_id == hall.id, HallAuthorisation.manager_id == current_user.id)
        .first()
    )
    if existing is not None:
        return existing

    auth = HallAuthorisation(
        hall_id=hall.id,
        owner_id=hall.owner_id,
        manager_id=current_user.id,
        approval_status=AuthorisationStatus.PENDING,
    )
    db.add(auth)
    db.commit()
    db.refresh(auth)
    return auth


@router.get("/authorisations", response_model=List[AuthorisationOut], summary="View manager access requests and permissions")
def list_manager_authorisations(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(UserRole.MANAGER)),
):
    return (
        db.query(HallAuthorisation)
        .filter(HallAuthorisation.manager_id == current_user.id)
        .order_by(HallAuthorisation.created_at.desc())
        .all()
    )


@router.get("/halls", response_model=List[HallOut], summary="List only owner-approved assigned halls")
def list_approved_assigned_halls(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(UserRole.MANAGER)),
):
    return (
        db.query(Hall)
        .join(HallAuthorisation, HallAuthorisation.hall_id == Hall.id)
        .filter(
            HallAuthorisation.manager_id == current_user.id,
            HallAuthorisation.approval_status == AuthorisationStatus.APPROVED,
        )
        .all()
    )
