import uuid

from sqlalchemy.orm import Session

from backend.app.models.complaint import (
    Complaint,
    ComplaintStatus,
    ComplaintPriority
)

from backend.app.models.complaint_image import ComplaintImage

from backend.app.models.user import UserRole

from backend.app.services.image_service import upload_complaint_image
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

            category_id=complaint_data.category_id,

            latitude=complaint_data.latitude,

            longitude=complaint_data.longitude,

            address=complaint_data.address,

            priority=ComplaintPriority.MEDIUM,

            status=ComplaintStatus.SUBMITTED
        )
        print("DATABASE:", db.bind.url.database)
        print("CITIZEN ID:", current_user.id)
        db.add(new_complaint)

        # Save complaint first to obtain its ID
        db.flush()
        initial_history = ComplaintHistory(
        complaint_id=new_complaint.id,
        old_status=None,
        new_status=ComplaintStatus.SUBMITTED.value,
        remarks="Complaint submitted successfully.",
        updated_by=current_user.id
)

        db.add(initial_history)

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