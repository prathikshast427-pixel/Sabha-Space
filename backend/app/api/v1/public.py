import json
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import or_
from sqlalchemy.orm import Session, joinedload

from app.db.database import get_db
from app.models.hall import Hall
from app.models.user import VerificationStatus
from app.schemas.hall import HallDetailOut

router = APIRouter(prefix="/api/v1/public", tags=["Public Hall Discovery"])


def _approved_halls_query(db: Session):
    return (
        db.query(Hall)
        .options(joinedload(Hall.owner), joinedload(Hall.photos))
        .filter(
            Hall.is_publicly_bookable.is_(True),
            Hall.verification_status.in_([VerificationStatus.APPROVED, VerificationStatus.VERIFIED]),
        )
    )


@router.get("/halls", response_model=List[HallDetailOut], summary="Browse and filter approved halls")
def list_public_halls(
    location: Optional[str] = Query(default=None, description="Filter by city, locality, address, or hall name"),
    category: Optional[str] = Query(default=None, description="Filter by category: mandapam, banquet, courtyard"),
    min_capacity: Optional[int] = Query(default=None, ge=1),
    min_price: Optional[float] = Query(default=None, ge=0),
    max_price: Optional[float] = Query(default=None, ge=0),
    facilities: Optional[str] = Query(default=None, description="Comma-separated facility names"),
    sort: str = Query(default="recommended", description="recommended, price_asc, price_desc, capacity_desc"),
    db: Session = Depends(get_db),
):
    query = _approved_halls_query(db)

    if location and location.strip():
        term = f"%{location.strip()}%"
        query = query.filter(
            or_(
                Hall.city.ilike(term),
                Hall.locality.ilike(term),
                Hall.address.ilike(term),
                Hall.name.ilike(term),
            )
        )

    if category and category.strip() and category.strip().lower() != "all":
        query = query.filter(Hall.category == category.strip().lower())

    if min_capacity is not None:
        query = query.filter(Hall.capacity >= min_capacity)

    if min_price is not None:
        query = query.filter(Hall.price_per_day >= min_price)

    if max_price is not None:
        query = query.filter(Hall.price_per_day <= max_price)

    if sort == "price_asc":
        query = query.order_by(Hall.price_per_day.asc())
    elif sort == "price_desc":
        query = query.order_by(Hall.price_per_day.desc())
    elif sort == "capacity_desc":
        query = query.order_by(Hall.capacity.desc())
    else:
        query = query.order_by(Hall.created_at.desc())

    halls = query.all()

    if facilities and facilities.strip():
        required = [f.strip().lower() for f in facilities.split(",") if f.strip()]
        filtered = []
        for h in halls:
            try:
                hall_amenities = [a.lower() for a in json.loads(h.amenities_json or "[]")]
            except (ValueError, TypeError):
                hall_amenities = []
            if all(any(req in a for a in hall_amenities) for req in required):
                filtered.append(h)
        halls = filtered

    return [HallDetailOut.from_orm_hall(h) for h in halls]


@router.get("/halls/{hall_id}", response_model=HallDetailOut, summary="View public details for an approved hall")
def get_public_hall_detail(hall_id: int, db: Session = Depends(get_db)):
    hall = _approved_halls_query(db).filter(Hall.id == hall_id).first()
    if hall is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Verified hall not found or not currently bookable.",
        )
    return HallDetailOut.from_orm_hall(hall)
