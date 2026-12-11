from sqlalchemy.orm import Session

from backend.app.models.assignment import Assignment
from backend.app.models.complaint import Complaint, ComplaintStatus
from backend.app.models.feedback import Feedback
from backend.app.models.user import StaffDesignation, User, UserRole
from backend.app.schemas.feedback_schema import FeedbackCreate
from backend.app.services.notification_service import create_notification


def submit_feedback(
    db: Session,
    complaint_id: int,
    payload: FeedbackCreate,
    current_user: User,
) -> dict:
    """Allow the owning citizen to submit one feedback entry for a resolved complaint."""
    if current_user.role != UserRole.CITIZEN:
        raise PermissionError("Only citizens can submit feedback.")

    complaint = db.query(Complaint).filter(Complaint.id == complaint_id).first()
    if not complaint:
        raise LookupError("Complaint not found.")

    if complaint.citizen_id != current_user.id:
        raise PermissionError("You can only submit feedback for your own complaints.")

    if complaint.status != ComplaintStatus.RESOLVED:
        raise ValueError("Feedback can only be submitted after the complaint is resolved.")

    existing = (
        db.query(Feedback)
        .filter(Feedback.complaint_id == complaint_id)
        .first()
    )
    if existing:
        raise ValueError("Feedback has already been submitted for this complaint.")

    try:
        feedback = Feedback(
            complaint_id=complaint_id,
            citizen_id=current_user.id,
            rating=payload.rating,
            comments=payload.comments.strip() if payload.comments else None,
        )
        db.add(feedback)

        latest_assignment = (
            db.query(Assignment)
            .filter(Assignment.complaint_id == complaint_id)
            .order_by(Assignment.id.desc())
            .first()
        )
        if latest_assignment:
            create_notification(
                db=db,
                user_id=latest_assignment.staff_id,
                title="Citizen Feedback Received",
                message=(
                    f"Citizen rated complaint {complaint.complaint_number} "
                    f"{payload.rating}/5."
                ),
            )

        db.commit()
        db.refresh(feedback)
        return {
            "id": feedback.id,
            "complaint_id": feedback.complaint_id,
            "citizen_id": feedback.citizen_id,
            "citizen_name": current_user.full_name,
            "rating": feedback.rating,
            "comments": feedback.comments,
            "created_at": feedback.created_at,
        }
    except Exception:
        db.rollback()
        raise


def get_complaint_feedback(
    db: Session,
    complaint_id: int,
    current_user: User,
) -> dict:
    """Retrieve feedback for a complaint if the user is authorized to view that complaint."""
    complaint = db.query(Complaint).filter(Complaint.id == complaint_id).first()
    if not complaint:
        raise LookupError("Complaint not found.")

    if current_user.role == UserRole.CITIZEN and complaint.citizen_id != current_user.id:
        raise PermissionError("You are not authorized to view feedback for this complaint.")
    elif current_user.role == UserRole.MUNICIPAL_STAFF:
        if current_user.staff_designation == StaffDesignation.DEPARTMENT_HEAD:
            if not complaint.category or complaint.category.department_id != current_user.department_id:
                raise PermissionError("Complaint does not belong to your department.")
        elif current_user.staff_designation == StaffDesignation.STAFF_MEMBER:
            assigned = (
                db.query(Assignment)
                .filter(
                    Assignment.complaint_id == complaint_id,
                    Assignment.staff_id == current_user.id,
                )
                .first()
            )
            if not assigned:
                raise PermissionError("You are not assigned to this complaint.")
        else:
            raise PermissionError("Access denied.")

    feedback = (
        db.query(Feedback)
        .filter(Feedback.complaint_id == complaint_id)
        .first()
    )
    if not feedback:
        raise LookupError("Feedback has not been submitted for this complaint yet.")

    return {
        "id": feedback.id,
        "complaint_id": feedback.complaint_id,
        "citizen_id": feedback.citizen_id,
        "citizen_name": feedback.citizen.full_name if feedback.citizen else None,
        "rating": feedback.rating,
        "comments": feedback.comments,
        "created_at": feedback.created_at,
    }
