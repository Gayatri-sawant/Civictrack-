from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from backend.app.database import get_db
from backend.app.dependencies.auth import (
    get_current_department_head,
    get_current_staff_member,
)
from backend.app.models.assignment import AssignmentStatus
from backend.app.models.complaint import ComplaintStatus
from backend.app.models.user import User
from backend.app.schemas.municipal_schema import (
    AssignmentDetailItem,
    ComplaintProgressDetailResponse,
    DepartmentComplaintItem,
    DepartmentDashboardResponse,
    EligibleStaffResponse,
    StaffDashboardResponse,
    StaffOptionalRemarksRequest,
    StaffWorkActionRequest,
)
from backend.app.services.municipal_service import (
    accept_staff_assignment,
    add_staff_progress_update,
    get_department_complaint_progress,
    get_department_dashboard,
    get_staff_assignment_detail,
    get_staff_dashboard,
    list_department_assignments,
    list_department_complaints,
    list_eligible_department_staff,
    list_staff_assignments,
    resolve_staff_assignment,
    start_staff_work,
)

department_router = APIRouter(
    prefix="/department",
    tags=["Department Head"]
)

staff_router = APIRouter(
    prefix="/staff",
    tags=["Municipal Staff"]
)


# ==========================================
# DEPARTMENT HEAD ROUTES
# ==========================================

@department_router.get("/dashboard", response_model=DepartmentDashboardResponse)
def department_dashboard(
    db: Session = Depends(get_db),
    head: User = Depends(get_current_department_head),
):
    return get_department_dashboard(db=db, department_head=head)


@department_router.get("/complaints", response_model=List[DepartmentComplaintItem])
def department_complaints(
    status_filter: Optional[ComplaintStatus] = Query(default=None),
    db: Session = Depends(get_db),
    head: User = Depends(get_current_department_head),
):
    return list_department_complaints(
        db=db,
        department_head=head,
        status_filter=status_filter,
    )


@department_router.get(
    "/complaints/unassigned",
    response_model=List[DepartmentComplaintItem],
)
def department_unassigned_complaints(
    db: Session = Depends(get_db),
    head: User = Depends(get_current_department_head),
):
    return list_department_complaints(
        db=db,
        department_head=head,
        unassigned_only=True,
    )


@department_router.get(
    "/complaints/{complaint_id}/progress",
    response_model=ComplaintProgressDetailResponse,
)
def department_complaint_progress(
    complaint_id: int,
    db: Session = Depends(get_db),
    head: User = Depends(get_current_department_head),
):
    try:
        return get_department_complaint_progress(
            db=db,
            department_head=head,
            complaint_id=complaint_id,
        )
    except LookupError as e:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(e))
    except PermissionError as e:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=str(e))


@department_router.get("/staff", response_model=List[EligibleStaffResponse])
def department_eligible_staff(
    db: Session = Depends(get_db),
    head: User = Depends(get_current_department_head),
):
    return list_eligible_department_staff(db=db, department_head=head)


@department_router.get("/assignments", response_model=List[AssignmentDetailItem])
def department_assignments(
    status_filter: Optional[AssignmentStatus] = Query(default=None),
    db: Session = Depends(get_db),
    head: User = Depends(get_current_department_head),
):
    return list_department_assignments(
        db=db,
        department_head=head,
        status_filter=status_filter,
    )


# ==========================================
# STAFF MEMBER ROUTES
# ==========================================

@staff_router.get("/dashboard", response_model=StaffDashboardResponse)
def staff_dashboard(
    db: Session = Depends(get_db),
    staff_user: User = Depends(get_current_staff_member),
):
    return get_staff_dashboard(db=db, staff_user=staff_user)


@staff_router.get("/assignments", response_model=List[AssignmentDetailItem])
def staff_assignments(
    status_filter: Optional[AssignmentStatus] = Query(default=None),
    db: Session = Depends(get_db),
    staff_user: User = Depends(get_current_staff_member),
):
    return list_staff_assignments(
        db=db,
        staff_user=staff_user,
        status_filter=status_filter,
    )


@staff_router.get("/assignments/{assignment_id}", response_model=AssignmentDetailItem)
def staff_assignment_detail(
    assignment_id: int,
    db: Session = Depends(get_db),
    staff_user: User = Depends(get_current_staff_member),
):
    try:
        return get_staff_assignment_detail(
            db=db,
            assignment_id=assignment_id,
            staff_user=staff_user,
        )
    except LookupError as e:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(e))
    except PermissionError as e:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=str(e))


@staff_router.post(
    "/assignments/{assignment_id}/accept",
    response_model=AssignmentDetailItem,
)
def staff_accept_assignment(
    assignment_id: int,
    payload: Optional[StaffOptionalRemarksRequest] = None,
    db: Session = Depends(get_db),
    staff_user: User = Depends(get_current_staff_member),
):
    try:
        return accept_staff_assignment(
            db=db,
            assignment_id=assignment_id,
            staff_user=staff_user,
            remarks=payload.remarks if payload else None,
        )
    except LookupError as e:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(e))
    except PermissionError as e:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=str(e))
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))


@staff_router.post(
    "/assignments/{assignment_id}/start",
    response_model=AssignmentDetailItem,
)
def staff_start_work(
    assignment_id: int,
    payload: Optional[StaffOptionalRemarksRequest] = None,
    db: Session = Depends(get_db),
    staff_user: User = Depends(get_current_staff_member),
):
    try:
        return start_staff_work(
            db=db,
            assignment_id=assignment_id,
            staff_user=staff_user,
            remarks=payload.remarks if payload else None,
        )
    except LookupError as e:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(e))
    except PermissionError as e:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=str(e))
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))


@staff_router.post(
    "/assignments/{assignment_id}/progress",
    response_model=AssignmentDetailItem,
)
def staff_add_progress(
    assignment_id: int,
    payload: StaffWorkActionRequest,
    db: Session = Depends(get_db),
    staff_user: User = Depends(get_current_staff_member),
):
    try:
        return add_staff_progress_update(
            db=db,
            assignment_id=assignment_id,
            staff_user=staff_user,
            remarks=payload.remarks,
        )
    except LookupError as e:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(e))
    except PermissionError as e:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=str(e))
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))


@staff_router.post(
    "/assignments/{assignment_id}/resolve",
    response_model=AssignmentDetailItem,
)
def staff_resolve_complaint(
    assignment_id: int,
    payload: StaffWorkActionRequest,
    db: Session = Depends(get_db),
    staff_user: User = Depends(get_current_staff_member),
):
    try:
        return resolve_staff_assignment(
            db=db,
            assignment_id=assignment_id,
            staff_user=staff_user,
            remarks=payload.remarks,
        )
    except LookupError as e:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(e))
    except PermissionError as e:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=str(e))
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))
