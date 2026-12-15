from datetime import datetime, timezone
import secrets
from typing import Tuple
from fastapi import APIRouter, Depends, Header, HTTPException, status
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.deps import get_current_user, get_token_payload
from app.core.security import create_access_token, hash_password, verify_password
from app.db.database import get_db
from app.models.token import RevokedToken
from app.models.user import User, UserRole, VerificationStatus
from app.schemas.auth import (
    AdminSetupRequest,
    CustomerRegisterRequest,
    LoginRequest,
    LogoutResponse,
    ManagerRegisterRequest,
    OwnerRegisterRequest,
    TokenResponse,
    UserOut,
)

router = APIRouter(prefix="/api/v1/auth", tags=["Authentication & Roles"])


def _create_user_account(
    db: Session,
    *,
    full_name: str,
    email: str,
    phone: str | None,
    password: str,
    city: str | None,
    organization_name: str | None,
    role: UserRole,
    verification_status: VerificationStatus,
) -> User:
    normalized_email = email.strip().lower()
    existing = db.query(User).filter(User.email == normalized_email).first()
    if existing is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An account with this email address already exists.",
        )

    user = User(
        full_name=full_name.strip(),
        email=normalized_email,
        phone=phone,
        password_hash=hash_password(password),
        role=role,
        verification_status=verification_status,
        city=city,
        organization_name=organization_name,
        is_active=True,
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return user


@router.post(
    "/register/customer",
    response_model=UserOut,
    status_code=status.HTTP_201_CREATED,
    summary="Register a Customer account",
)
def register_customer(payload: CustomerRegisterRequest, db: Session = Depends(get_db)):
    return _create_user_account(
        db,
        full_name=payload.full_name,
        email=payload.email,
        phone=payload.phone,
        password=payload.password,
        city=payload.city,
        organization_name=None,
        role=UserRole.CUSTOMER,
        verification_status=VerificationStatus.VERIFIED,
    )


@router.post(
    "/register/owner",
    response_model=UserOut,
    status_code=status.HTTP_201_CREATED,
    summary="Register a Hall Owner account (starts in pending verification)",
)
def register_owner(payload: OwnerRegisterRequest, db: Session = Depends(get_db)):
    return _create_user_account(
        db,
        full_name=payload.full_name,
        email=payload.email,
        phone=payload.phone,
        password=payload.password,
        city=payload.city,
        organization_name=payload.organization_name,
        role=UserRole.OWNER,
        verification_status=VerificationStatus.PENDING,
    )


@router.post(
    "/register/manager",
    response_model=UserOut,
    status_code=status.HTTP_201_CREATED,
    summary="Register an Authorised Hall Manager account (starts in pending verification)",
)
def register_manager(payload: ManagerRegisterRequest, db: Session = Depends(get_db)):
    return _create_user_account(
        db,
        full_name=payload.full_name,
        email=payload.email,
        phone=payload.phone,
        password=payload.password,
        city=payload.city,
        organization_name=payload.organization_name,
        role=UserRole.MANAGER,
        verification_status=VerificationStatus.PENDING,
    )


@router.post(
    "/admin/setup",
    response_model=UserOut,
    status_code=status.HTTP_201_CREATED,
    summary="Initialise an Administrator account using the environment setup key",
)
def setup_admin(
    payload: AdminSetupRequest,
    x_admin_setup_key: str = Header(..., alias="X-Admin-Setup-Key"),
    db: Session = Depends(get_db),
):
    if not secrets.compare_digest(x_admin_setup_key, settings.ADMIN_SETUP_KEY):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Invalid administrator setup key.",
        )

    return _create_user_account(
        db,
        full_name=payload.full_name,
        email=payload.email,
        phone=payload.phone,
        password=payload.password,
        city=payload.city,
        organization_name="SabhaSpace Governance",
        role=UserRole.ADMIN,
        verification_status=VerificationStatus.VERIFIED,
    )


@router.post("/login", response_model=TokenResponse, summary="Authenticate and issue a Bearer JWT")
def login(payload: LoginRequest, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == payload.email.strip().lower()).first()
    if user is None or not verify_password(payload.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password.",
            headers={"WWW-Authenticate": "Bearer"},
        )
    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="This user account is deactivated.",
        )

    token_data = create_access_token(subject=str(user.id), role=user.role.value)
    return TokenResponse(
        access_token=token_data["access_token"],
        expires_at=token_data["expires_at"],
        user=UserOut.model_validate(user),
    )


@router.post("/logout", response_model=LogoutResponse, summary="Revoke the current Bearer JWT")
def logout(
    auth_data: Tuple[dict, User] = Depends(get_token_payload),
    db: Session = Depends(get_db),
):
    payload, _ = auth_data
    jti = payload["jti"]
    exp_ts = payload["exp"]
    expires_at = datetime.fromtimestamp(exp_ts, tz=timezone.utc)

    existing = db.query(RevokedToken).filter(RevokedToken.jti == jti).first()
    if existing is None:
        db.add(RevokedToken(jti=jti, expires_at=expires_at))
        db.commit()

    return LogoutResponse()


@router.get("/me", response_model=UserOut, summary="Get the currently authenticated user profile")
def get_me(current_user: User = Depends(get_current_user)):
    return current_user
