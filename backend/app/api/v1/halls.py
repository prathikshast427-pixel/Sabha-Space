import json
from typing import List, Optional
from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile, status
from sqlalchemy.orm import Session, joinedload

from app.core.deps import require_roles, verify_hall_management_access
from app.core.storage import save_hall_photo_file
from app.db.database import get_db
from app.models.authorisation import AuthorisationStatus, HallAuthorisation
from app.models.hall import Hall
from app.models.hall_photo import HallPhoto
from app.models.user import User, UserRole, VerificationStatus
from app.schemas.hall import HallDetailOut, HallPhotoOut, HallStatusUpdateRequest, HallUpdateRequest
from app.schemas.verification import HallCreateRequest

router = APIRouter(prefix="/api/v1/halls", tags=["Host Hall Management"])


def _assert_can_edit_hall(hall: Hall, current_user: User, db: Session) -> None:
    if current_user.role == UserRole.OWNER:
        return
    auth = (
        db.query(HallAuthorisation)
        .filter(
            HallAuthorisation.hall_id == hall.id,
            HallAuthorisation.manager_id == current_user.id,
            HallAuthorisation.approval_status == AuthorisationStatus.APPROVED,
        )
        .first()
    )
    if auth is None or not auth.can_edit_hall_details:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You do not have 'can_edit_hall_details' permission for this hall.",
        )


@router.get("/my", response_model=List[HallDetailOut], summary="List halls owned by or assigned to the host")
def list_my_halls(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(UserRole.OWNER, UserRole.MANAGER)),
):
    if current_user.role == UserRole.OWNER:
        halls = (
            db.query(Hall)
            .options(joinedload(Hall.owner), joinedload(Hall.photos))
            .filter(Hall.owner_id == current_user.id)
            .order_by(Hall.created_at.desc())
            .all()
        )
    else:
        halls = (
            db.query(Hall)
            .options(joinedload(Hall.owner), joinedload(Hall.photos))
            .join(HallAuthorisation, HallAuthorisation.hall_id == Hall.id)
            .filter(
                HallAuthorisation.manager_id == current_user.id,
                HallAuthorisation.approval_status == AuthorisationStatus.APPROVED,
            )
            .order_by(Hall.created_at.desc())
            .all()
        )
    return [HallDetailOut.from_orm_hall(h) for h in halls]


@router.post("", response_model=HallDetailOut, status_code=status.HTTP_201_CREATED, summary="Create a new hall listing")
def create_hall(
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
    return HallDetailOut.from_orm_hall(hall)


@router.put("/{hall_id}", response_model=HallDetailOut, summary="Edit hall info, pricing, capacity, facilities, or location")
def update_hall(
    hall_id: int,
    payload: HallUpdateRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(UserRole.OWNER, UserRole.MANAGER)),
):
    hall = verify_hall_management_access(hall_id=hall_id, db=db, current_user=current_user)
    _assert_can_edit_hall(hall, current_user, db)

    data = payload.model_dump(exclude_unset=True)
    amenities = data.pop("amenities", None)
    if amenities is not None:
        hall.amenities_json = json.dumps([a.strip() for a in amenities if a.strip()])

    for field, value in data.items():
        setattr(hall, field, value)

    db.commit()
    db.refresh(hall)
    return HallDetailOut.from_orm_hall(hall)


@router.patch("/{hall_id}/status", response_model=HallDetailOut, summary="Activate or pause a verified hall listing")
def update_hall_listing_status(
    hall_id: int,
    payload: HallStatusUpdateRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(UserRole.OWNER, UserRole.MANAGER)),
):
    hall = verify_hall_management_access(hall_id=hall_id, db=db, current_user=current_user)
    _assert_can_edit_hall(hall, current_user, db)

    if payload.is_publicly_bookable and hall.verification_status not in (
        VerificationStatus.APPROVED,
        VerificationStatus.VERIFIED,
    ):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Only admin-approved halls can be made publicly bookable.",
        )

    hall.is_publicly_bookable = payload.is_publicly_bookable
    db.commit()
    db.refresh(hall)
    return HallDetailOut.from_orm_hall(hall)


@router.post(
    "/{hall_id}/photos",
    response_model=HallPhotoOut,
    status_code=status.HTTP_201_CREATED,
    summary="Upload a public hall photograph",
)
async def upload_hall_photo(
    hall_id: int,
    caption: Optional[str] = Form(default=None, max_length=200),
    is_primary: bool = Form(default=False),
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(UserRole.OWNER, UserRole.MANAGER)),
):
    hall = verify_hall_management_access(hall_id=hall_id, db=db, current_user=current_user)
    _assert_can_edit_hall(hall, current_user, db)

    public_url = await save_hall_photo_file(file)
    if is_primary or not hall.image_url:
        if is_primary:
            db.query(HallPhoto).filter(HallPhoto.hall_id == hall.id).update({"is_primary": False})
        hall.image_url = public_url

    photo = HallPhoto(
        hall_id=hall.id,
        url=public_url,
        caption=caption,
        is_primary=is_primary or not hall.image_url,
    )
    db.add(photo)
    db.commit()
    db.refresh(photo)
    return photo
