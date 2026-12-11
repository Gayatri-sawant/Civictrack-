from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from sqlalchemy.orm import Session

from backend.app.database import get_db
from backend.app.models.user import (
    User,
    UserRole,
    VerificationStatus,
    StaffDesignation,
)
from backend.app.utils.security import verify_access_token


security = HTTPBearer()


# Get currently logged-in user
def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(security),
    db: Session = Depends(get_db)
):

    token = credentials.credentials

    payload = verify_access_token(token)

    if not payload:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired token."
        )

    user_id = payload.get("sub")

    if not user_id:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid token payload."
        )

    user = db.query(User).filter(
        User.id == int(user_id)
    ).first()

    if not user or not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="User account is inactive."
        )

    if user.verification_status != VerificationStatus.APPROVED:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Account is not approved."
        )

    return user


# Verify admin role
def get_current_admin(
    current_user: User = Depends(get_current_user)
):

    if current_user.role != UserRole.ADMIN:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Admin access required."
        )

    return current_user


def get_current_citizen(
    current_user: User = Depends(get_current_user)
):
    if current_user.role != UserRole.CITIZEN:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Citizen access required."
        )
    return current_user


def get_current_municipal_staff(
    current_user: User = Depends(get_current_user)
):
    if current_user.role != UserRole.MUNICIPAL_STAFF or current_user.department_id is None:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Municipal staff access required."
        )
    return current_user


def get_current_department_head(
    current_user: User = Depends(get_current_municipal_staff)
):
    if current_user.staff_designation != StaffDesignation.DEPARTMENT_HEAD:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only approved department heads can access this resource."
        )
    return current_user


def get_current_staff_member(
    current_user: User = Depends(get_current_municipal_staff)
):
    if current_user.staff_designation != StaffDesignation.STAFF_MEMBER:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only approved municipal staff members can access this resource."
        )
    return current_user