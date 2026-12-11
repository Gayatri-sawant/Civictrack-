import uuid

from sqlalchemy.orm import Session, joinedload

from backend.app.models.assignment import Assignment, AssignmentStatus
from backend.app.models.category import Category
from backend.app.models.complaint import (
    Complaint,
    ComplaintStatus,
    ComplaintPriority
)

from backend.app.models.complaint_image import ComplaintImage

from backend.app.models.user import StaffDesignation, UserRole

from backend.app.services.image_service import upload_complaint_image
from backend.app.services.ml_service import analyze_complaint_ml, save_ml_prediction
from backend.app.services.notification_service import create_notification
from backend.app.schemas.complaint_schema import ComplaintCreate
from backend.app.models.complaint_history import ComplaintHistory


def create_complaint(
    db: Session,
    complaint_data: ComplaintCreate,
    current_user,
    images=None
):

    if current_user.role != UserRole.CITIZEN:
        raise ValueError("Only citizens can submit complaints.")

    if complaint_data.category_id is not None:
        selected_cat = (
            db.query(Category)
            .filter(
                Category.id == complaint_data.category_id,
                Category.is_active == True,
            )
            .first()
        )
        if not selected_cat:
            raise ValueError("Selected category is invalid or inactive.")

    ml_analysis = analyze_complaint_ml(
        db=db,
        title=complaint_data.title,
        description=complaint_data.description,
        category_id=complaint_data.category_id,
        latitude=complaint_data.latitude,
        longitude=complaint_data.longitude,
    )

    # Never silently override a citizen-selected category.
    # Auto-assign category only when citizen left it empty and confidence is sufficient.
    effective_category_id = complaint_data.category_id
    if effective_category_id is None and not ml_analysis["needs_manual_review"]:
        effective_category_id = ml_analysis["predicted_category_id"]

    duplicate_of_id = ml_analysis["potential_duplicate_id"]
    duplicate_number = ml_analysis["potential_duplicate_number"]

    uploaded_images = []

    try:

        # Generate unique complaint number
        complaint_number = (
            "CT-" + uuid.uuid4().hex[:10].upper()
        )

        # Create complaint
        new_complaint = Complaint(

            complaint_number=complaint_number,

            citizen_id=current_user.id,

            title=complaint_data.title,

            description=complaint_data.description,

            category_id=effective_category_id,

            latitude=complaint_data.latitude,

            longitude=complaint_data.longitude,

            address=complaint_data.address,

            priority=ml_analysis["predicted_priority"] or ComplaintPriority.MEDIUM,

            status=ComplaintStatus.SUBMITTED,

            duplicate_of_id=duplicate_of_id,
        )
        db.add(new_complaint)

        # Save complaint first to obtain its ID
        db.flush()

        remarks = "Complaint submitted successfully."
        if duplicate_of_id is not None and duplicate_number:
            remarks = (
                f"Complaint submitted and linked as a duplicate of {duplicate_number}."
            )

        initial_history = ComplaintHistory(
            complaint_id=new_complaint.id,
            old_status=None,
            new_status=ComplaintStatus.SUBMITTED.value,
            remarks=remarks,
            updated_by=current_user.id
        )

        db.add(initial_history)

        save_ml_prediction(db=db, complaint_id=new_complaint.id, analysis=ml_analysis)

        notif_msg = (
            f"Your complaint {complaint_number} ({complaint_data.title}) "
            "has been submitted successfully."
        )
        if duplicate_of_id is not None and duplicate_number:
            notif_msg = (
                f"Your complaint {complaint_number} was submitted and linked to "
                f"existing complaint {duplicate_number} for unified resolution tracking."
            )

        create_notification(
            db=db,
            user_id=current_user.id,
            title="Complaint Submitted",
            message=notif_msg,
        )

        # Upload images to Cloudinary
        if images:

            for image in images:

                if not image.filename:
                    continue

                image_data = upload_complaint_image(image)

                uploaded_images.append(image_data)

                complaint_image = ComplaintImage(

                    complaint_id=new_complaint.id,

                    image_url=image_data["image_url"],

                    public_id=image_data["public_id"]
                )

                db.add(complaint_image)

        db.commit()

        db.refresh(new_complaint)

        return new_complaint

    except Exception:

        db.rollback()

        # Delete already uploaded images if database operation fails
        from backend.app.services.image_service import delete_complaint_image

        for image in uploaded_images:

            try:
                delete_complaint_image(image["public_id"])

            except Exception:
                pass

        raise


#get complaints
def get_my_complaints(db: Session, current_user):

    complaints = (
        db.query(Complaint)
        .filter(Complaint.citizen_id == current_user.id)
        .order_by(Complaint.created_at.desc())
        .all()
    )

    return complaints

# ==========================================
# GET COMPLAINT DETAILS
# ==========================================

def get_complaint_by_id(
    db: Session,
    complaint_id: int,
    current_user
):
    complaint = (
        db.query(Complaint)
        .filter(
            Complaint.id == complaint_id,
            Complaint.citizen_id == current_user.id
        )
        .first()
    )

    return complaint

# ==========================================
# GET COMPLAINT HISTORY
# ==========================================

def get_complaint_history(
    db: Session,
    complaint_id: int,
    current_user
):
    # Verify complaint ownership
    complaint = (
        db.query(Complaint)
        .filter(
            Complaint.id == complaint_id,
            Complaint.citizen_id == current_user.id
        )
        .first()
    )

    if not complaint:
        return None

    # Fetch complaint history
    history = (
        db.query(ComplaintHistory)
        .filter(ComplaintHistory.complaint_id == complaint_id)
        .order_by(ComplaintHistory.created_at.asc())
        .all()
    )

    return history


def _format_history_items(history_rows) -> list:
    items = []
    for h in history_rows:
        u = h.updated_by_user
        role_label = None
        if u:
            role_label = (
                u.staff_designation.value
                if u.staff_designation is not None
                else u.role.value
            )
        items.append({
            "id": h.id,
            "old_status": h.old_status,
            "new_status": h.new_status,
            "remarks": h.remarks,
            "updated_by": h.updated_by,
            "updated_by_name": u.full_name if u else None,
            "updated_by_role": role_label,
            "created_at": h.created_at,
        })
    return items


def _latest_assignment_and_resolution_remarks(complaint: Complaint):
    assignments_sorted = sorted(
        complaint.assignments, key=lambda a: a.id, reverse=True
    )
    active_or_latest = None
    for a in assignments_sorted:
        if a.assignment_status != AssignmentStatus.CANCELLED:
            active_or_latest = a
            break
    if not active_or_latest and assignments_sorted:
        active_or_latest = assignments_sorted[0]

    resolution_remarks = None
    for h in sorted(complaint.history, key=lambda item: item.id, reverse=True):
        if h.new_status == ComplaintStatus.RESOLVED.value:
            resolution_remarks = h.remarks
            break

    return active_or_latest, resolution_remarks


def get_complaint_tracking(
    db: Session,
    complaint_id: int,
    current_user,
) -> dict:
    """Return full complaint tracking payload with timeline, assignment, ML, and duplicate original."""
    complaint = (
        db.query(Complaint)
        .options(
            joinedload(Complaint.citizen),
            joinedload(Complaint.category).joinedload(Category.department),
            joinedload(Complaint.images),
            joinedload(Complaint.assignments).joinedload(Assignment.staff),
            joinedload(Complaint.history).joinedload(ComplaintHistory.updated_by_user),
            joinedload(Complaint.predictions),
            joinedload(Complaint.feedback),
        )
        .filter(Complaint.id == complaint_id)
        .first()
    )
    if not complaint:
        raise LookupError("Complaint not found.")

    if current_user.role == UserRole.CITIZEN:
        if complaint.citizen_id != current_user.id:
            raise PermissionError("You can only track your own complaints.")
    elif current_user.role == UserRole.MUNICIPAL_STAFF:
        if current_user.staff_designation == StaffDesignation.DEPARTMENT_HEAD:
            if not complaint.category or complaint.category.department_id != current_user.department_id:
                raise PermissionError("Complaint does not belong to your department.")
        elif current_user.staff_designation == StaffDesignation.STAFF_MEMBER:
            is_assigned = any(a.staff_id == current_user.id for a in complaint.assignments)
            if not is_assigned:
                raise PermissionError("You can only track complaints assigned to you.")
        else:
            raise PermissionError("Access denied.")
    elif current_user.role != UserRole.ADMIN:
        raise PermissionError("Access denied.")

    latest_assignment, resolution_remarks = _latest_assignment_and_resolution_remarks(complaint)
    history_sorted = sorted(complaint.history, key=lambda item: (item.created_at or 0, item.id))

    latest_pred = (
        sorted(complaint.predictions, key=lambda p: p.id, reverse=True)[0]
        if complaint.predictions
        else None
    )

    original_summary = None
    duplicate_of_number = None
    if complaint.duplicate_of_id is not None:
        orig = (
            db.query(Complaint)
            .options(
                joinedload(Complaint.category).joinedload(Category.department),
                joinedload(Complaint.assignments).joinedload(Assignment.staff),
                joinedload(Complaint.history).joinedload(ComplaintHistory.updated_by_user),
            )
            .filter(Complaint.id == complaint.duplicate_of_id)
            .first()
        )
        if orig:
            duplicate_of_number = orig.complaint_number
            orig_assign, orig_res_remarks = _latest_assignment_and_resolution_remarks(orig)
            orig_hist = sorted(orig.history, key=lambda item: (item.created_at or 0, item.id))
            original_summary = {
                "id": orig.id,
                "complaint_number": orig.complaint_number,
                "title": orig.title,
                "status": orig.status,
                "priority": orig.priority,
                "department_name": (
                    orig.category.department.department_name
                    if orig.category and orig.category.department
                    else None
                ),
                "assigned_staff_name": (
                    orig_assign.staff.full_name
                    if orig_assign and orig_assign.staff
                    else None
                ),
                "assigned_at": orig_assign.assigned_at if orig_assign else None,
                "accepted_at": orig_assign.accepted_at if orig_assign else None,
                "resolved_at": orig.resolved_at,
                "resolution_remarks": orig_res_remarks,
                "history": _format_history_items(orig_hist),
            }

    feedback_data = None
    if complaint.feedback:
        fb = complaint.feedback
        feedback_data = {
            "id": fb.id,
            "complaint_id": fb.complaint_id,
            "citizen_id": fb.citizen_id,
            "citizen_name": complaint.citizen.full_name if complaint.citizen else None,
            "rating": fb.rating,
            "comments": fb.comments,
            "created_at": fb.created_at,
        }

    return {
        "id": complaint.id,
        "complaint_number": complaint.complaint_number,
        "citizen_id": complaint.citizen_id,
        "citizen_name": complaint.citizen.full_name if complaint.citizen else None,
        "title": complaint.title,
        "description": complaint.description,
        "category_id": complaint.category_id,
        "category_name": complaint.category.category_name if complaint.category else None,
        "department_id": complaint.category.department_id if complaint.category else None,
        "department_name": (
            complaint.category.department.department_name
            if complaint.category and complaint.category.department
            else None
        ),
        "priority": complaint.priority,
        "status": complaint.status,
        "latitude": float(complaint.latitude) if complaint.latitude is not None else None,
        "longitude": float(complaint.longitude) if complaint.longitude is not None else None,
        "address": complaint.address,
        "submission_date": complaint.created_at,
        "updated_at": complaint.updated_at,
        "assignment_id": latest_assignment.id if latest_assignment else None,
        "assignment_status": latest_assignment.assignment_status if latest_assignment else None,
        "assigned_staff_id": latest_assignment.staff_id if latest_assignment else None,
        "assigned_staff_name": (
            latest_assignment.staff.full_name
            if latest_assignment and latest_assignment.staff
            else None
        ),
        "assignment_date": latest_assignment.assigned_at if latest_assignment else None,
        "work_acceptance_date": latest_assignment.accepted_at if latest_assignment else None,
        "resolution_date": complaint.resolved_at or (
            latest_assignment.completed_at if latest_assignment else None
        ),
        "resolution_remarks": resolution_remarks,
        "images": complaint.images,
        "history": _format_history_items(history_sorted),
        "duplicate_of_id": complaint.duplicate_of_id,
        "duplicate_of_number": duplicate_of_number,
        "original_complaint": original_summary,
        "predicted_category_name": (
            latest_pred.predicted_category.category_name
            if latest_pred and latest_pred.predicted_category
            else None
        ),
        "category_confidence": latest_pred.category_confidence if latest_pred else None,
        "predicted_priority": latest_pred.predicted_priority if latest_pred else None,
        "feedback": feedback_data,
    }