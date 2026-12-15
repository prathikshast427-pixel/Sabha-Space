from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session, joinedload

from app.core.deps import require_roles
from app.db.database import get_db
from app.models.hall import Hall
from app.models.review import Review
from app.models.user import User, UserRole
from app.schemas.review import ReviewCreateRequest, ReviewOut

router = APIRouter(prefix="/api/v1", tags=["Reviews"])


@router.post("/reviews", response_model=ReviewOut, status_code=status.HTTP_201_CREATED, summary="Submit a hall review (Customer)")
def create_review(
    payload: ReviewCreateRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(UserRole.CUSTOMER)),
):
    hall = db.query(Hall).filter(Hall.id == payload.hall_id).first()
    if hall is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Hall not found.")

    review = Review(
        hall_id=payload.hall_id,
        customer_id=current_user.id,
        booking_id=payload.booking_id,
        rating=payload.rating,
        comment=payload.comment,
    )
    db.add(review)
    db.commit()
    db.refresh(review)
    return ReviewOut.from_orm_review(review)


@router.get("/reviews/my", response_model=List[ReviewOut], summary="List reviews written by the current customer")
def list_my_reviews(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(UserRole.CUSTOMER)),
):
    rows = (
        db.query(Review)
        .options(joinedload(Review.hall), joinedload(Review.customer))
        .filter(Review.customer_id == current_user.id)
        .order_by(Review.created_at.desc())
        .all()
    )
    return [ReviewOut.from_orm_review(r) for r in rows]


@router.get("/public/halls/{hall_id}/reviews", response_model=List[ReviewOut], summary="List public reviews for a hall")
def list_hall_reviews(hall_id: int, db: Session = Depends(get_db)):
    rows = (
        db.query(Review)
        .options(joinedload(Review.hall), joinedload(Review.customer))
        .filter(Review.hall_id == hall_id)
        .order_by(Review.created_at.desc())
        .all()
    )
    return [ReviewOut.from_orm_review(r) for r in rows]
