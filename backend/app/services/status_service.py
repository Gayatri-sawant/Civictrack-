from datetime import datetime
from typing import Dict, Optional, Set

from sqlalchemy.orm import Session

from backend.app.models.assignment import Assignment, AssignmentStatus
from backend.app.models.complaint import Complaint, ComplaintStatus
from backend.app.models.complaint_history import ComplaintHistory
from backend.app.models.user import StaffDesignation, User, UserRole
from backend.app.services.notification_service import create_notification


ALLOWED_STATUS_TRANSITIONS: Dict[ComplaintStatus, Set[ComplaintStatus]] = {
    ComplaintStatus.SUBMITTED: {
        ComplaintStatus.ASSIGNED,
        ComplaintStatus.REJECTED,
    },
    ComplaintStatus.ASSIGNED: {
        ComplaintStatus.IN_PROGRESS,
        ComplaintStatus.REJECTED,
    },
    ComplaintStatus.IN_PROGRESS: {
        ComplaintStatus.RESOLVED,
        ComplaintStatus.REJECTED,
    },
    ComplaintStatus.RESOLVED: {
        ComplaintStatus.REOPENED,
    },
    ComplaintStatus.REOPENED: {
        ComplaintStatus.ASSIGNED,
        ComplaintStatus.REJECTED,
    },
    ComplaintStatus.REJECTED: set(),
}


def _get_active_assignment(db: Session, complaint_id: int) -> Optional[Assignment]:
    return (
        db.query(Assignment)
        .filter(
            Assignment.complaint_id == complaint_id,
            Assignment.assignment_status.in_([
                AssignmentStatus.ASSIGNED,
                AssignmentStatus.ACCEPTED,
            ])
        )
        .order_by(Assignment.assigned_at.desc(), Assignment.id.desc())
        .first()
    )


def _authorize_transition(
    db: Session,
    complaint: Complaint,
    new_status: ComplaintStatus,
    current_user: User,
    active_assignment: Optional[Assignment],
):
    """Verify that current_user is authorized to perform the requested status transition."""
    if complaint.duplicate_of_id is not None and new_status != ComplaintStatus.REJECTED:
        raise ValueError(
            "Confirmed duplicate complaints track the original complaint status and cannot be transitioned independently."
        )

    if new_status == ComplaintStatus.ASSIGNED:
        raise ValueError("Use the assignment workflow to assign complaints to municipal staff.")

    if new_status in (ComplaintStatus.IN_PROGRESS, ComplaintStatus.RESOLVED):
        if (
            current_user.role != UserRole.MUNICIPAL_STAFF
            or current_user.staff_designation != StaffDesignation.STAFF_MEMBER
        ):
            raise PermissionError("Only the assigned municipal staff member can perform this update.")
        if not active_assignment or active_assignment.staff_id != current_user.id:
            raise PermissionError("You are not assigned to this complaint.")
        if active_assignment.assignment_status != AssignmentStatus.ACCEPTED and new_status == ComplaintStatus.IN_PROGRESS:
            # Accepting or already accepted is required before starting work
            pass
        return

    if new_status == ComplaintStatus.REJECTED:
        if current_user.role == UserRole.ADMIN:
            return
        if (
            current_user.role == UserRole.MUNICIPAL_STAFF
            and current_user.staff_designation == StaffDesignation.DEPARTMENT_HEAD
            and complaint.category is not None
            and complaint.category.department_id == current_user.department_id
        ):
            return
        raise PermissionError("Only an admin or the complaint's department head can reject this complaint.")

    if new_status == ComplaintStatus.REOPENED:
        if current_user.role == UserRole.ADMIN:
            return
        if current_user.role == UserRole.CITIZEN and complaint.citizen_id == current_user.id:
            return
        raise PermissionError("Only the complaint owner or an admin can reopen a resolved complaint.")

    raise PermissionError("You are not authorized to perform this status transition.")


def transition_complaint_status(
    db: Session,
    complaint_id: int,
    new_status: ComplaintStatus,
    current_user: User,
    remarks: Optional[str] = None,
    commit: bool = True,
) -> Complaint:
    """Validate and execute a controlled complaint status transition with history and notifications."""
    complaint = db.query(Complaint).filter(Complaint.id == complaint_id).first()
    if not complaint:
        raise LookupError("Complaint not found.")

    old_status = complaint.status

    if old_status == new_status:
        raise ValueError(f"Complaint is already in {new_status.value} status.")

    allowed_targets = ALLOWED_STATUS_TRANSITIONS.get(old_status, set())
    if new_status not in allowed_targets:
        raise ValueError(
            f"Invalid status transition from {old_status.value} to {new_status.value}."
        )

    active_assignment = _get_active_assignment(db, complaint.id)
    _authorize_transition(db, complaint, new_status, current_user, active_assignment)

    now = datetime.now()

    try:
        complaint.status = new_status

        if new_status == ComplaintStatus.IN_PROGRESS and active_assignment:
            if active_assignment.assignment_status == AssignmentStatus.ASSIGNED:
                active_assignment.assignment_status = AssignmentStatus.ACCEPTED
                active_assignment.accepted_at = active_assignment.accepted_at or now

        elif new_status == ComplaintStatus.RESOLVED:
            complaint.resolved_at = now
            if active_assignment:
                active_assignment.assignment_status = AssignmentStatus.COMPLETED
                active_assignment.completed_at = now

        elif new_status == ComplaintStatus.REJECTED:
            if active_assignment:
                active_assignment.assignment_status = AssignmentStatus.CANCELLED

        elif new_status == ComplaintStatus.REOPENED:
            complaint.resolved_at = None

        history_remarks = (remarks or "").strip() or f"Complaint status updated to {new_status.value}."
        history = ComplaintHistory(
            complaint_id=complaint.id,
            old_status=old_status.value,
            new_status=new_status.value,
            remarks=history_remarks,
            updated_by=current_user.id,
        )
        db.add(history)

        # Emit notifications
        if new_status == ComplaintStatus.IN_PROGRESS:
            create_notification(
                db=db,
                user_id=complaint.citizen_id,
                title="Work Started on Complaint",
                message=f"Work has started on your complaint {complaint.complaint_number}.",
            )
        elif new_status == ComplaintStatus.RESOLVED:
            create_notification(
                db=db,
                user_id=complaint.citizen_id,
                title="Complaint Resolved",
                message=(
                    f"Your complaint {complaint.complaint_number} has been marked as resolved. "
                    "You can now submit feedback."
                ),
            )
            if active_assignment:
                create_notification(
                    db=db,
                    user_id=active_assignment.assigned_by,
                    title="Complaint Resolved by Staff",
                    message=(
                        f"Complaint {complaint.complaint_number} was resolved by "
                        f"{current_user.full_name}."
                    ),
                )
        elif new_status == ComplaintStatus.REJECTED:
            create_notification(
                db=db,
                user_id=complaint.citizen_id,
                title="Complaint Rejected",
                message=(
                    f"Your complaint {complaint.complaint_number} was rejected. "
                    f"Remarks: {history_remarks}"
                ),
            )
            if active_assignment:
                create_notification(
                    db=db,
                    user_id=active_assignment.staff_id,
                    title="Assigned Complaint Rejected",
                    message=(
                        f"Complaint {complaint.complaint_number} has been rejected and "
                        "its assignment was cancelled."
                    ),
                )
        elif new_status == ComplaintStatus.REOPENED:
            create_notification(
                db=db,
                user_id=complaint.citizen_id,
                title="Complaint Reopened",
                message=f"Complaint {complaint.complaint_number} has been reopened for review.",
            )
            if complaint.category is not None:
                dept_heads = (
                    db.query(User)
                    .filter(
                        User.role == UserRole.MUNICIPAL_STAFF,
                        User.staff_designation == StaffDesignation.DEPARTMENT_HEAD,
                        User.department_id == complaint.category.department_id,
                        User.is_active == True,
                    )
                    .all()
                )
                for head in dept_heads:
                    create_notification(
                        db=db,
                        user_id=head.id,
                        title="Complaint Reopened",
                        message=(
                            f"Complaint {complaint.complaint_number} ({complaint.title}) "
                            "has been reopened and requires reassignment."
                        ),
                    )

        if commit:
            db.commit()
            db.refresh(complaint)
        else:
            db.flush()

        return complaint

    except Exception:
        if commit:
            db.rollback()
        raise
