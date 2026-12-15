from datetime import datetime, timezone
from typing import Callable, Tuple
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
import jwt
from sqlalchemy.orm import Session

from app.core.security import decode_access_token
from app.db.database import get_db
from app.models.authorisation import AuthorisationStatus, HallAuthorisation
from app.models.hall import Hall
from app.models.token import RevokedToken
from app.models.user import User, UserRole


bearer_scheme = HTTPBearer(auto_error=False)


def get_token_payload(
    credentials: HTTPAuthorizationCredentials = Depends(bearer_scheme),
    db: Session = Depends(get_db),
) -> Tuple[dict, User]:
    """Validate Bearer JWT, check revocation list, and load the active user."""
    if credentials is None or credentials.scheme.lower() != "bearer":
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication credentials were not provided.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    try:
        payload = decode_access_token(credentials.credentials)
    except jwt.ExpiredSignatureError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication token has expired.",
            headers={"WWW-Authenticate": "Bearer"},
        )
    except jwt.InvalidTokenError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid authentication token.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    jti = payload.get("jti")
    sub = payload.get("sub")
    if not jti or not sub:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Malformed authentication token.",
        )

    revoked = db.query(RevokedToken).filter(RevokedToken.jti == jti).first()
    if revoked is not None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Token has been revoked. Please log in again.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    user = db.query(User).filter(User.id == int(sub)).first()
    if user is None or not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="User account not found or inactive.",
        )

    return payload, user


def get_current_user(auth_data: Tuple[dict, User] = Depends(get_token_payload)) -> User:
    return auth_data[1]


def require_roles(*allowed_roles: UserRole) -> Callable[[User], User]:
    """Dependency enforcing role-based access control."""

    def _role_checker(current_user: User = Depends(get_current_user)) -> User:
        if current_user.role not in allowed_roles:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Access denied for role '{current_user.role.value}'.",
            )
        return current_user

    return _role_checker


def verify_hall_management_access(
    hall_id: int,
    db: Session,
    current_user: User,
) -> Hall:
    """Enforce that only the hall owner or an owner-approved assigned manager can access the hall."""
    hall = db.query(Hall).filter(Hall.id == hall_id).first()
    if hall is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Hall not found.")

    if current_user.role == UserRole.OWNER:
        if hall.owner_id != current_user.id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Owners can only manage their own halls.",
            )
        return hall

    if current_user.role == UserRole.MANAGER:
        auth = (
            db.query(HallAuthorisation)
            .filter(
                HallAuthorisation.hall_id == hall.id,
                HallAuthorisation.manager_id == current_user.id,
                HallAuthorisation.approval_status == AuthorisationStatus.APPROVED,
            )
            .first()
        )
        if auth is None:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Managers can access only halls explicitly assigned and approved by the owner.",
            )
        return hall

    raise HTTPException(
        status_code=status.HTTP_403_FORBIDDEN,
        detail="Only hall owners and approved assigned managers can manage halls.",
    )
