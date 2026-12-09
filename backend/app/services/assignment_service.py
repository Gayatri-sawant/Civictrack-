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
    ):
        raise ValueError("Only approved department heads can assign complaints.")

    # 2. Find complaint
    complaint = db.query(Complaint).filter(
        Complaint.id == complaint_id
    ).first()

    if not complaint:
        raise ValueError("Complaint not found.")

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
            remarks="Complaint assigned to municipal staff.",
            updated_by=current_user.id
        )

        db.add(history)

        db.commit()
        db.refresh(assignment)

        return assignment

    except Exception:
        db.rollback()
        raise