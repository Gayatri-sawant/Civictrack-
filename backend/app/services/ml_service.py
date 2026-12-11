from typing import Dict, Optional

from sqlalchemy.orm import Session

from backend.app.ml.classifier import DEFAULT_CONFIDENCE_THRESHOLD, predict_category
from backend.app.ml.duplicate_detector import find_duplicate_complaint
from backend.app.ml.priority_predictor import predict_priority
from backend.app.models.assignment import Assignment, AssignmentStatus
from backend.app.models.category import Category
from backend.app.models.complaint import Complaint, ComplaintPriority
from backend.app.models.complaint_history import ComplaintHistory
from backend.app.models.ml_prediction import MLPrediction
from backend.app.models.user import StaffDesignation, User, UserRole
from backend.app.services.notification_service import create_notification


def analyze_complaint_ml(
    db: Session,
    title: str,
    description: str,
    category_id: Optional[int] = None,
    latitude: Optional[float] = None,
    longitude: Optional[float] = None,
    exclude_complaint_id: Optional[int] = None,
) -> Dict:
    """Run category classification, priority prediction, and duplicate detection."""
    cat_pred = predict_category(title, description)
    prio_pred = predict_priority(title, description)

    predicted_category_id = None
    if cat_pred["predicted_category_name"]:
        cat_row = (
            db.query(Category)
            .filter(
                Category.category_name == cat_pred["predicted_category_name"],
                Category.is_active == True,
            )
            .first()
        )
        if cat_row:
            predicted_category_id = cat_row.id

    dup_category_id = category_id if category_id is not None else predicted_category_id
    dup_match = find_duplicate_complaint(
        db=db,
        title=title,
        description=description,
        category_id=dup_category_id,
        latitude=latitude,
        longitude=longitude,
        exclude_complaint_id=exclude_complaint_id,
    )

    dup_comp = dup_match["duplicate_complaint"] if dup_match else None

    return {
        "predicted_category_id": predicted_category_id,
        "predicted_category_name": cat_pred["predicted_category_name"],
        "category_confidence": cat_pred["confidence"],
        "needs_manual_review": cat_pred["needs_manual_review"],
        "predicted_priority": prio_pred["predicted_priority"],
        "priority_confidence": prio_pred["confidence"],
        "potential_duplicate_id": dup_comp.id if dup_comp else None,
        "potential_duplicate_number": dup_comp.complaint_number if dup_comp else None,
        "duplicate_similarity": dup_match["similarity"] if dup_match else None,
        "distance_meters": dup_match["distance_meters"] if dup_match else None,
        "model_version": cat_pred["model_version"],
    }


def save_ml_prediction(
    db: Session,
    complaint_id: int,
    analysis: Dict,
) -> MLPrediction:
    """Persist ML category, priority, and duplicate results in ml_predictions."""
    record = MLPrediction(
        complaint_id=complaint_id,
        predicted_category_id=analysis.get("predicted_category_id"),
        predicted_priority=analysis["predicted_priority"].value,
        category_confidence=analysis.get("category_confidence"),
        duplicate_complaint_id=analysis.get("potential_duplicate_id"),
        duplicate_similarity=analysis.get("duplicate_similarity"),
        model_version=analysis.get("model_version"),
    )
    db.add(record)
    return record


def get_complaint_ml_prediction(
    db: Session,
    complaint_id: int,
    current_user: User,
) -> Dict:
    """Retrieve stored ML prediction alongside current effective priority."""
    complaint = db.query(Complaint).filter(Complaint.id == complaint_id).first()
    if not complaint:
        raise LookupError("Complaint not found.")

    if current_user.role == UserRole.CITIZEN and complaint.citizen_id != current_user.id:
        raise PermissionError("You are not authorized to view this complaint's ML prediction.")
    if current_user.role == UserRole.MUNICIPAL_STAFF:
        if current_user.staff_designation == StaffDesignation.DEPARTMENT_HEAD:
            if not complaint.category or complaint.category.department_id != current_user.department_id:
                raise PermissionError("Complaint does not belong to your department.")
        elif current_user.staff_designation == StaffDesignation.STAFF_MEMBER:
            assigned = (
                db.query(Assignment)
                .filter(
                    Assignment.complaint_id == complaint.id,
                    Assignment.staff_id == current_user.id,
                )
                .first()
            )
            if not assigned:
                raise PermissionError("You are not assigned to this complaint.")
        else:
            raise PermissionError("Access denied.")

    pred = (
        db.query(MLPrediction)
        .filter(MLPrediction.complaint_id == complaint.id)
        .order_by(MLPrediction.id.desc())
        .first()
    )
    if not pred:
        raise LookupError("No ML prediction found for this complaint.")

    return {
        "id": pred.id,
        "complaint_id": pred.complaint_id,
        "predicted_category_id": pred.predicted_category_id,
        "predicted_category_name": (
            pred.predicted_category.category_name if pred.predicted_category else None
        ),
        "predicted_priority": pred.predicted_priority,
        "effective_priority": complaint.priority,
        "is_priority_overridden": (
            pred.predicted_priority is not None
            and pred.predicted_priority != complaint.priority.value
        ),
        "category_confidence": pred.category_confidence,
        "needs_manual_review": (
            pred.category_confidence is None
            or pred.category_confidence < DEFAULT_CONFIDENCE_THRESHOLD
        ),
        "duplicate_complaint_id": pred.duplicate_complaint_id,
        "duplicate_complaint_number": (
            pred.duplicate_complaint.complaint_number
            if pred.duplicate_complaint
            else None
        ),
        "duplicate_similarity": pred.duplicate_similarity,
        "model_version": pred.model_version,
        "created_at": pred.created_at,
    }


def override_complaint_priority(
    db: Session,
    complaint_id: int,
    new_priority: ComplaintPriority,
    remarks: str,
    current_user: User,
) -> Complaint:
    """Allow Admin or owning Department Head to override complaint priority without mutating ml_predictions."""
    complaint = db.query(Complaint).filter(Complaint.id == complaint_id).first()
    if not complaint:
        raise LookupError("Complaint not found.")

    if current_user.role == UserRole.ADMIN:
        pass
    elif (
        current_user.role == UserRole.MUNICIPAL_STAFF
        and current_user.staff_designation == StaffDesignation.DEPARTMENT_HEAD
        and complaint.category is not None
        and complaint.category.department_id == current_user.department_id
    ):
        pass
    else:
        raise PermissionError("Only admins or the owning department head can override priority.")

    old_priority = complaint.priority
    if old_priority == new_priority:
        raise ValueError(f"Complaint priority is already {new_priority.value}.")

    try:
        complaint.priority = new_priority
        history = ComplaintHistory(
            complaint_id=complaint.id,
            old_status=complaint.status.value,
            new_status=complaint.status.value,
            remarks=(
                f"Priority overridden from {old_priority.value} to {new_priority.value}: "
                f"{remarks.strip()}"
            ),
            updated_by=current_user.id,
        )
        db.add(history)

        create_notification(
            db=db,
            user_id=complaint.citizen_id,
            title="Complaint Priority Updated",
            message=(
                f"Priority for complaint {complaint.complaint_number} was updated "
                f"from {old_priority.value} to {new_priority.value}."
            ),
        )

        active_assignment = (
            db.query(Assignment)
            .filter(
                Assignment.complaint_id == complaint.id,
                Assignment.assignment_status.in_([
                    AssignmentStatus.ASSIGNED,
                    AssignmentStatus.ACCEPTED,
                ]),
            )
            .first()
        )
        if active_assignment:
            create_notification(
                db=db,
                user_id=active_assignment.staff_id,
                title="Assigned Complaint Priority Changed",
                message=(
                    f"Complaint {complaint.complaint_number} priority updated to "
                    f"{new_priority.value}."
                ),
            )

        db.commit()
        db.refresh(complaint)
        return complaint
    except Exception:
        db.rollback()
        raise
