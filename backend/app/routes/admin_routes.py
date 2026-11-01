from typing import List

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from backend.app.database import get_db
from backend.app.models.user import VerificationStatus, User
from backend.app.schemas.auth_schema import UserResponse

from backend.app.services.admin_service import (
    get_pending_users,
    update_user_approval
)

from backend.app.dependencies.auth import get_current_admin


router = APIRouter(
    prefix="/admin",
    tags=["Admin"]
)


# ==========================================
# GET PENDING REGISTRATION REQUESTS
# ==========================================

@router.get(
    "/pending-users",
    response_model=List[UserResponse]
)
def pending_users(
    db: Session = Depends(get_db),
    admin: User = Depends(get_current_admin)
):

    return get_pending_users(db)


# ==========================================
# APPROVE USER
# ==========================================

@router.patch(
    "/users/{user_id}/approve",
    response_model=UserResponse
)
def approve_user(
    user_id: int,
    db: Session = Depends(get_db),
    admin: User = Depends(get_current_admin)
):

    try:
        return update_user_approval(
            db,
            user_id,
            VerificationStatus.APPROVED
        )

    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e)
        )


# ==========================================
# REJECT USER
# ==========================================

@router.patch(
    "/users/{user_id}/reject",
    response_model=UserResponse
)
def reject_user(
    user_id: int,
    db: Session = Depends(get_db),
    admin: User = Depends(get_current_admin)
):

    try:
        return update_user_approval(
            db,
            user_id,
            VerificationStatus.REJECTED
        )

    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e)
        )