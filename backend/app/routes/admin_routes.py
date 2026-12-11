from datetime import date
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from backend.app.database import get_db
from backend.app.dependencies.auth import get_current_admin
from backend.app.models.complaint import ComplaintPriority, ComplaintStatus
from backend.app.models.user import User, UserRole, VerificationStatus
from backend.app.schemas.admin_schema import (
    AdminAnalyticsResponse,
    AdminComplaintItem,
    StaffDesignationRequest,
)
from backend.app.schemas.auth_schema import UserResponse
from backend.app.services.admin_service import (
    get_pending_users,
    update_staff_designation,
    update_user_approval,
)
from backend.app.services.analytics_service import (
    get_admin_analytics,
    list_admin_complaints,
    list_admin_users,
)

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


# ==========================================
# ASSIGN MUNICIPAL STAFF DESIGNATION
# ==========================================

@router.patch(
    "/users/{user_id}/designation",
    response_model=UserResponse
)
def assign_staff_designation(
    user_id: int,
    payload: StaffDesignationRequest,
    db: Session = Depends(get_db),
    admin: User = Depends(get_current_admin)
):
    try:
        return update_staff_designation(
            db,
            user_id,
            payload.staff_designation
        )
    except LookupError as e:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=str(e)
        )
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e)
        )


# ==========================================
# LIST USERS, COMPLAINTS & ANALYTICS
# ==========================================

@router.get("/users", response_model=List[UserResponse])
def admin_list_users(
    role: Optional[UserRole] = Query(default=None),
    verification_status: Optional[VerificationStatus] = Query(default=None),
    department_id: Optional[int] = Query(default=None),
    db: Session = Depends(get_db),
    admin: User = Depends(get_current_admin),
):
    return list_admin_users(
        db=db,
        role=role,
        verification_status=verification_status,
        department_id=department_id,
    )


@router.get("/complaints", response_model=List[AdminComplaintItem])
def admin_list_complaints(
    status_filter: Optional[ComplaintStatus] = Query(default=None),
    priority_filter: Optional[ComplaintPriority] = Query(default=None),
    department_id: Optional[int] = Query(default=None),
    category_id: Optional[int] = Query(default=None),
    search: Optional[str] = Query(default=None),
    db: Session = Depends(get_db),
    admin: User = Depends(get_current_admin),
):
    return list_admin_complaints(
        db=db,
        status_filter=status_filter,
        priority_filter=priority_filter,
        department_id=department_id,
        category_id=category_id,
        search=search,
    )


@router.get("/analytics", response_model=AdminAnalyticsResponse)
def admin_analytics(
    start_date: Optional[date] = Query(default=None),
    end_date: Optional[date] = Query(default=None),
    department_id: Optional[int] = Query(default=None),
    db: Session = Depends(get_db),
    admin: User = Depends(get_current_admin),
):
    return get_admin_analytics(
        db=db,
        start_date=start_date,
        end_date=end_date,
        department_id=department_id,
    )
