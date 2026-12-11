from sqlalchemy.orm import Session

from backend.app.models.assignment import Assignment, AssignmentStatus
from backend.app.models.complaint import Complaint, ComplaintStatus
from backend.app.models.user import (
    User,
    UserRole,
    StaffDesignation,
    VerificationStatus
)
from backend.app.models.complaint_history import ComplaintHistory
from backend.app.services.notification_service import create_notification


def assign_complaint(
    db: Session,
    complaint_id: int,
    staff_id: int,
    current_user
):

    # 1. Verify department head
    if (
        current_user.role != UserRole.MUNICIPAL_STAFF
        or current_user.staff_designation != StaffDesignation.DEPARTMENT_HEAD
        or not current_user.is_active
        or current_user.verification_status != VerificationStatus.APPROVED
        or current_user.department_id is None
    ):
        raise PermissionError("Only approved department heads can assign complaints.")

    # 2. Find complaint
    complaint = db.query(Complaint).filter(
        Complaint.id == complaint_id
    ).first()

    if not complaint:
        raise LookupError("Complaint not found.")

    # 2b. Confirmed duplicate complaints must not receive separate assignments
    if complaint.duplicate_of_id is not None:
        raise ValueError("Duplicate complaints cannot be assigned separately.")

    # 2c. Verify complaint belongs to the department head's department
    if not complaint.category or complaint.category.department_id != current_user.department_id:
        raise PermissionError("Complaint does not belong to your department.")

    # 3. Find eligible staff
    staff = db.query(User).filter(
        User.id == staff_id,
        User.role == UserRole.MUNICIPAL_STAFF,
        User.staff_designation == StaffDesignation.STAFF_MEMBER,
        User.department_id == current_user.department_id,
        User.is_active == True,
        User.verification_status == VerificationStatus.APPROVED
    ).first()

    if not staff:
        raise ValueError("Eligible staff member not found in your department.")

    # 4. Prevent duplicate active assignments
    existing_assignment = db.query(Assignment).filter(
        Assignment.complaint_id == complaint_id,
        Assignment.assignment_status.in_([
            AssignmentStatus.ASSIGNED,
            AssignmentStatus.ACCEPTED
        ])
    ).first()

    if existing_assignment:
        raise ValueError("Complaint is already assigned.")

    # 5. Validate complaint status
    if complaint.status not in [
        ComplaintStatus.SUBMITTED,
        ComplaintStatus.REOPENED
    ]:
        raise ValueError("Complaint cannot be assigned in its current status.")

    try:
        old_status = complaint.status

        # 6. Create assignment
        assignment = Assignment(
            complaint_id=complaint_id,
            staff_id=staff_id,
            assigned_by=current_user.id,
            assignment_status=AssignmentStatus.ASSIGNED
        )

        db.add(assignment)

        # 7. Update complaint status
        complaint.status = ComplaintStatus.ASSIGNED

        # 8. Record complaint history
        history = ComplaintHistory(
            complaint_id=complaint_id,
            old_status=old_status.value,
            new_status=ComplaintStatus.ASSIGNED.value,
            remarks=f"Complaint assigned to {staff.full_name}.",
            updated_by=current_user.id
        )

        db.add(history)

        # 9. Notify assigned staff member and citizen
        create_notification(
            db=db,
            user_id=staff.id,
            title="New Complaint Assigned",
            message=(
                f"Complaint {complaint.complaint_number} "
                f"({complaint.title}) has been assigned to you."
            ),
        )
        create_notification(
            db=db,
            user_id=complaint.citizen_id,
            title="Complaint Assigned",
            message=(
                f"Your complaint {complaint.complaint_number} "
                f"has been assigned to {staff.full_name}."
            ),
        )

        db.commit()
        db.refresh(assignment)

        return assignment

    except Exception:
        db.rollback()
        raise