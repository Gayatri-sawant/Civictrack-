from datetime import datetime
from typing import List, Optional

from sqlalchemy import func
from sqlalchemy.orm import Session, joinedload

from backend.app.models.assignment import Assignment, AssignmentStatus
from backend.app.models.category import Category
from backend.app.models.complaint import Complaint, ComplaintStatus
from backend.app.models.complaint_history import ComplaintHistory
from backend.app.models.department import Department
from backend.app.models.user import (
    StaffDesignation,
    User,
    UserRole,
    VerificationStatus,
)
from backend.app.services.notification_service import (
    create_notification,
    get_unread_notification_count,
)
from backend.app.services.status_service import transition_complaint_status


def _serialize_department_complaint(complaint: Complaint) -> dict:
    active_assignment = None
    for a in sorted(complaint.assignments, key=lambda item: item.id, reverse=True):
        if a.assignment_status in (
            AssignmentStatus.ASSIGNED,
            AssignmentStatus.ACCEPTED,
            AssignmentStatus.COMPLETED,
        ):
            active_assignment = a
            break

    return {
        "id": complaint.id,
        "complaint_number": complaint.complaint_number,
        "title": complaint.title,
        "description": complaint.description,
        "category_id": complaint.category_id,
        "category_name": complaint.category.category_name if complaint.category else None,
        "priority": complaint.priority,
        "status": complaint.status,
        "address": complaint.address,
        "latitude": float(complaint.latitude) if complaint.latitude is not None else None,
        "longitude": float(complaint.longitude) if complaint.longitude is not None else None,
        "citizen_id": complaint.citizen_id,
        "citizen_name": complaint.citizen.full_name if complaint.citizen else None,
        "duplicate_of_id": complaint.duplicate_of_id,
        "created_at": complaint.created_at,
        "updated_at": complaint.updated_at,
        "resolved_at": complaint.resolved_at,
        "active_assignment_id": active_assignment.id if active_assignment else None,
        "assigned_staff_id": active_assignment.staff_id if active_assignment else None,
        "assigned_staff_name": (
            active_assignment.staff.full_name
            if active_assignment and active_assignment.staff
            else None
        ),
        "assignment_status": active_assignment.assignment_status if active_assignment else None,
    }


def _serialize_assignment_detail(assignment: Assignment) -> dict:
    c = assignment.complaint
    return {
        "id": assignment.id,
        "complaint_id": assignment.complaint_id,
        "complaint_number": c.complaint_number if c else "",
        "complaint_title": c.title if c else "",
        "complaint_description": c.description if c else "",
        "complaint_status": c.status if c else ComplaintStatus.ASSIGNED,
        "complaint_priority": c.priority if c else None,
        "category_name": c.category.category_name if c and c.category else None,
        "address": c.address if c else None,
        "latitude": float(c.latitude) if c and c.latitude is not None else None,
        "longitude": float(c.longitude) if c and c.longitude is not None else None,
        "citizen_name": c.citizen.full_name if c and c.citizen else None,
        "staff_id": assignment.staff_id,
        "staff_name": assignment.staff.full_name if assignment.staff else "",
        "assigned_by": assignment.assigned_by,
        "assigned_by_name": (
            assignment.assigned_by_user.full_name if assignment.assigned_by_user else ""
        ),
        "assignment_status": assignment.assignment_status,
        "assigned_at": assignment.assigned_at,
        "accepted_at": assignment.accepted_at,
        "completed_at": assignment.completed_at,
    }


# ==========================================
# DEPARTMENT HEAD WORKFLOW
# ==========================================

def get_department_dashboard(db: Session, department_head: User) -> dict:
    dept = db.query(Department).filter(Department.id == department_head.department_id).first()
    dept_name = dept.department_name if dept else "Department"

    base_q = (
        db.query(Complaint)
        .join(Category, Complaint.category_id == Category.id)
        .filter(Category.department_id == department_head.department_id)
    )

    total_complaints = base_q.count()
    assigned_complaints = base_q.filter(Complaint.status == ComplaintStatus.ASSIGNED).count()
    in_progress_complaints = base_q.filter(Complaint.status == ComplaintStatus.IN_PROGRESS).count()
    resolved_complaints = base_q.filter(Complaint.status == ComplaintStatus.RESOLVED).count()
    rejected_complaints = base_q.filter(Complaint.status == ComplaintStatus.REJECTED).count()
    reopened_complaints = base_q.filter(Complaint.status == ComplaintStatus.REOPENED).count()

    active_assigned_ids = (
        db.query(Assignment.complaint_id)
        .filter(
            Assignment.assignment_status.in_([
                AssignmentStatus.ASSIGNED,
                AssignmentStatus.ACCEPTED,
            ])
        )
    )
    unassigned_complaints = (
        base_q.filter(
            Complaint.status.in_([ComplaintStatus.SUBMITTED, ComplaintStatus.REOPENED]),
            Complaint.duplicate_of_id.is_(None),
            ~Complaint.id.in_(active_assigned_ids),
        ).count()
    )

    active_assignments = (
        db.query(Assignment)
        .join(Complaint, Assignment.complaint_id == Complaint.id)
        .join(Category, Complaint.category_id == Category.id)
        .filter(
            Category.department_id == department_head.department_id,
            Assignment.assignment_status.in_([
                AssignmentStatus.ASSIGNED,
                AssignmentStatus.ACCEPTED,
            ]),
        )
        .count()
    )

    eligible_staff_count = (
        db.query(User)
        .filter(
            User.role == UserRole.MUNICIPAL_STAFF,
            User.staff_designation == StaffDesignation.STAFF_MEMBER,
            User.department_id == department_head.department_id,
            User.is_active == True,
            User.verification_status == VerificationStatus.APPROVED,
        )
        .count()
    )

    return {
        "department_id": department_head.department_id,
        "department_name": dept_name,
        "total_complaints": total_complaints,
        "unassigned_complaints": unassigned_complaints,
        "assigned_complaints": assigned_complaints,
        "in_progress_complaints": in_progress_complaints,
        "resolved_complaints": resolved_complaints,
        "rejected_complaints": rejected_complaints,
        "reopened_complaints": reopened_complaints,
        "active_assignments": active_assignments,
        "eligible_staff_count": eligible_staff_count,
    }


def list_department_complaints(
    db: Session,
    department_head: User,
    status_filter: Optional[ComplaintStatus] = None,
    unassigned_only: bool = False,
) -> List[dict]:
    query = (
        db.query(Complaint)
        .join(Category, Complaint.category_id == Category.id)
        .options(
            joinedload(Complaint.category),
            joinedload(Complaint.citizen),
            joinedload(Complaint.assignments).joinedload(Assignment.staff),
        )
        .filter(Category.department_id == department_head.department_id)
    )

    if status_filter is not None:
        query = query.filter(Complaint.status == status_filter)

    if unassigned_only:
        active_assigned_ids = (
            db.query(Assignment.complaint_id)
            .filter(
                Assignment.assignment_status.in_([
                    AssignmentStatus.ASSIGNED,
                    AssignmentStatus.ACCEPTED,
                ])
            )
        )
        query = query.filter(
            Complaint.status.in_([ComplaintStatus.SUBMITTED, ComplaintStatus.REOPENED]),
            Complaint.duplicate_of_id.is_(None),
            ~Complaint.id.in_(active_assigned_ids),
        )

    complaints = query.order_by(Complaint.created_at.desc(), Complaint.id.desc()).all()
    return [_serialize_department_complaint(c) for c in complaints]


def list_eligible_department_staff(db: Session, department_head: User) -> List[dict]:
    staff_members = (
        db.query(User)
        .filter(
            User.role == UserRole.MUNICIPAL_STAFF,
            User.staff_designation == StaffDesignation.STAFF_MEMBER,
            User.department_id == department_head.department_id,
            User.is_active == True,
            User.verification_status == VerificationStatus.APPROVED,
        )
        .order_by(User.full_name.asc())
        .all()
    )

    active_counts_rows = (
        db.query(Assignment.staff_id, func.count(Assignment.id))
        .filter(
            Assignment.assignment_status.in_([
                AssignmentStatus.ASSIGNED,
                AssignmentStatus.ACCEPTED,
            ])
        )
        .group_by(Assignment.staff_id)
        .all()
    )
    active_counts = {staff_id: count for staff_id, count in active_counts_rows}

    return [
        {
            "id": staff.id,
            "full_name": staff.full_name,
            "email": staff.email,
            "phone": staff.phone,
            "department_id": staff.department_id,
            "active_assignments_count": active_counts.get(staff.id, 0),
        }
        for staff in staff_members
    ]


def list_department_assignments(
    db: Session,
    department_head: User,
    status_filter: Optional[AssignmentStatus] = None,
) -> List[dict]:
    query = (
        db.query(Assignment)
        .join(Complaint, Assignment.complaint_id == Complaint.id)
        .join(Category, Complaint.category_id == Category.id)
        .options(
            joinedload(Assignment.complaint).joinedload(Complaint.category),
            joinedload(Assignment.complaint).joinedload(Complaint.citizen),
            joinedload(Assignment.staff),
            joinedload(Assignment.assigned_by_user),
        )
        .filter(Category.department_id == department_head.department_id)
    )

    if status_filter is not None:
        query = query.filter(Assignment.assignment_status == status_filter)

    assignments = query.order_by(Assignment.assigned_at.desc(), Assignment.id.desc()).all()
    return [_serialize_assignment_detail(a) for a in assignments]


def get_department_complaint_progress(
    db: Session,
    department_head: User,
    complaint_id: int,
) -> dict:
    complaint = (
        db.query(Complaint)
        .options(
            joinedload(Complaint.category),
            joinedload(Complaint.citizen),
            joinedload(Complaint.assignments).joinedload(Assignment.staff),
        )
        .filter(Complaint.id == complaint_id)
        .first()
    )
    if not complaint:
        raise LookupError("Complaint not found.")

    if not complaint.category or complaint.category.department_id != department_head.department_id:
        raise PermissionError("Complaint does not belong to your department.")

    history = (
        db.query(ComplaintHistory)
        .filter(ComplaintHistory.complaint_id == complaint.id)
        .order_by(ComplaintHistory.created_at.asc(), ComplaintHistory.id.asc())
        .all()
    )

    return {
        "complaint": _serialize_department_complaint(complaint),
        "history": history,
    }


# ==========================================
# STAFF MEMBER WORKFLOW
# ==========================================

def get_staff_dashboard(db: Session, staff_user: User) -> dict:
    dept = db.query(Department).filter(Department.id == staff_user.department_id).first()
    dept_name = dept.department_name if dept else "Department"

    base_q = db.query(Assignment).filter(Assignment.staff_id == staff_user.id)
    total_assignments = base_q.count()
    pending_acceptance = base_q.filter(
        Assignment.assignment_status == AssignmentStatus.ASSIGNED
    ).count()
    accepted_assignments = base_q.filter(
        Assignment.assignment_status == AssignmentStatus.ACCEPTED
    ).count()
    completed_assignments = base_q.filter(
        Assignment.assignment_status == AssignmentStatus.COMPLETED
    ).count()
    in_progress_complaints = (
        db.query(Assignment)
        .join(Complaint, Assignment.complaint_id == Complaint.id)
        .filter(
            Assignment.staff_id == staff_user.id,
            Assignment.assignment_status == AssignmentStatus.ACCEPTED,
            Complaint.status == ComplaintStatus.IN_PROGRESS,
        )
        .count()
    )
    unread_notifications = get_unread_notification_count(db, staff_user.id)

    return {
        "staff_id": staff_user.id,
        "department_id": staff_user.department_id,
        "department_name": dept_name,
        "total_assignments": total_assignments,
        "pending_acceptance": pending_acceptance,
        "accepted_assignments": accepted_assignments,
        "in_progress_complaints": in_progress_complaints,
        "completed_assignments": completed_assignments,
        "unread_notifications": unread_notifications,
    }


def list_staff_assignments(
    db: Session,
    staff_user: User,
    status_filter: Optional[AssignmentStatus] = None,
) -> List[dict]:
    query = (
        db.query(Assignment)
        .options(
            joinedload(Assignment.complaint).joinedload(Complaint.category),
            joinedload(Assignment.complaint).joinedload(Complaint.citizen),
            joinedload(Assignment.staff),
            joinedload(Assignment.assigned_by_user),
        )
        .filter(Assignment.staff_id == staff_user.id)
    )

    if status_filter is not None:
        query = query.filter(Assignment.assignment_status == status_filter)

    assignments = query.order_by(Assignment.assigned_at.desc(), Assignment.id.desc()).all()
    return [_serialize_assignment_detail(a) for a in assignments]


def _get_owned_assignment(
    db: Session,
    assignment_id: int,
    staff_user: User,
) -> Assignment:
    assignment = (
        db.query(Assignment)
        .options(
            joinedload(Assignment.complaint).joinedload(Complaint.category),
            joinedload(Assignment.complaint).joinedload(Complaint.citizen),
            joinedload(Assignment.staff),
            joinedload(Assignment.assigned_by_user),
        )
        .filter(Assignment.id == assignment_id)
        .first()
    )
    if not assignment:
        raise LookupError("Assignment not found.")
    if assignment.staff_id != staff_user.id:
        raise PermissionError("You can only access your own assignments.")
    return assignment


def get_staff_assignment_detail(
    db: Session,
    assignment_id: int,
    staff_user: User,
) -> dict:
    assignment = _get_owned_assignment(db, assignment_id, staff_user)
    return _serialize_assignment_detail(assignment)


def accept_staff_assignment(
    db: Session,
    assignment_id: int,
    staff_user: User,
    remarks: Optional[str] = None,
) -> dict:
    assignment = _get_owned_assignment(db, assignment_id, staff_user)

    if assignment.assignment_status != AssignmentStatus.ASSIGNED:
        raise ValueError("Only newly assigned tasks can be accepted.")

    complaint = assignment.complaint
    if not complaint or complaint.status != ComplaintStatus.ASSIGNED:
        raise ValueError("Complaint is not in ASSIGNED state.")

    now = datetime.now()
    try:
        assignment.assignment_status = AssignmentStatus.ACCEPTED
        assignment.accepted_at = now

        note = (remarks or "").strip() or f"Assignment accepted by {staff_user.full_name}."
        history = ComplaintHistory(
            complaint_id=complaint.id,
            old_status=complaint.status.value,
            new_status=complaint.status.value,
            remarks=note,
            updated_by=staff_user.id,
        )
        db.add(history)

        create_notification(
            db=db,
            user_id=assignment.assigned_by,
            title="Assignment Accepted",
            message=(
                f"{staff_user.full_name} accepted assignment for complaint "
                f"{complaint.complaint_number}."
            ),
        )
        create_notification(
            db=db,
            user_id=complaint.citizen_id,
            title="Staff Accepted Complaint",
            message=(
                f"{staff_user.full_name} has accepted your complaint "
                f"{complaint.complaint_number}."
            ),
        )

        db.commit()
        db.refresh(assignment)
        return _serialize_assignment_detail(assignment)
    except Exception:
        db.rollback()
        raise


def start_staff_work(
    db: Session,
    assignment_id: int,
    staff_user: User,
    remarks: Optional[str] = None,
) -> dict:
    assignment = _get_owned_assignment(db, assignment_id, staff_user)

    if assignment.assignment_status not in (
        AssignmentStatus.ASSIGNED,
        AssignmentStatus.ACCEPTED,
    ):
        raise ValueError("Cannot start work on this assignment in its current status.")

    transition_complaint_status(
        db=db,
        complaint_id=assignment.complaint_id,
        new_status=ComplaintStatus.IN_PROGRESS,
        current_user=staff_user,
        remarks=(remarks or "").strip() or f"Work started by {staff_user.full_name}.",
        commit=True,
    )
    db.refresh(assignment)
    return _serialize_assignment_detail(assignment)


def add_staff_progress_update(
    db: Session,
    assignment_id: int,
    staff_user: User,
    remarks: str,
) -> dict:
    assignment = _get_owned_assignment(db, assignment_id, staff_user)

    if assignment.assignment_status not in (
        AssignmentStatus.ASSIGNED,
        AssignmentStatus.ACCEPTED,
    ):
        raise ValueError("Progress remarks can only be added to active assignments.")

    complaint = assignment.complaint
    if not complaint or complaint.status not in (
        ComplaintStatus.ASSIGNED,
        ComplaintStatus.IN_PROGRESS,
    ):
        raise ValueError("Progress remarks can only be added while complaint is active.")

    try:
        history = ComplaintHistory(
            complaint_id=complaint.id,
            old_status=complaint.status.value,
            new_status=complaint.status.value,
            remarks=remarks.strip(),
            updated_by=staff_user.id,
        )
        db.add(history)

        create_notification(
            db=db,
            user_id=complaint.citizen_id,
            title="Complaint Progress Update",
            message=(
                f"Update on {complaint.complaint_number}: {remarks.strip()}"
            ),
        )
        db.commit()
        db.refresh(assignment)
        return _serialize_assignment_detail(assignment)
    except Exception:
        db.rollback()
        raise


def resolve_staff_assignment(
    db: Session,
    assignment_id: int,
    staff_user: User,
    remarks: str,
) -> dict:
    assignment = _get_owned_assignment(db, assignment_id, staff_user)

    if assignment.assignment_status not in (
        AssignmentStatus.ASSIGNED,
        AssignmentStatus.ACCEPTED,
    ):
        raise ValueError("Only active assignments can be resolved.")

    complaint = assignment.complaint
    if complaint and complaint.status == ComplaintStatus.ASSIGNED:
        # Enforce controlled transition path ASSIGNED -> IN_PROGRESS -> RESOLVED
        transition_complaint_status(
            db=db,
            complaint_id=complaint.id,
            new_status=ComplaintStatus.IN_PROGRESS,
            current_user=staff_user,
            remarks="Work started prior to resolution.",
            commit=False,
        )

    transition_complaint_status(
        db=db,
        complaint_id=assignment.complaint_id,
        new_status=ComplaintStatus.RESOLVED,
        current_user=staff_user,
        remarks=remarks.strip(),
        commit=True,
    )
    db.refresh(assignment)
    return _serialize_assignment_detail(assignment)
