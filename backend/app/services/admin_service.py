from sqlalchemy.orm import Session

from backend.app.models.user import (
    User,
    UserRole,
    VerificationStatus,
    StaffDesignation
)
from backend.app.services.notification_service import create_notification


# ==========================================
# GET PENDING REGISTRATION REQUESTS
# ==========================================

def get_pending_users(db: Session):

    return db.query(User).filter(
        User.verification_status == VerificationStatus.PENDING,
        User.role.in_([
            UserRole.CITIZEN,
            UserRole.MUNICIPAL_STAFF
        ])
    ).order_by(User.created_at.desc()).all()


# ==========================================
# APPROVE OR REJECT USER
# ==========================================

def update_user_approval(
    db: Session,
    user_id: int,
    decision: VerificationStatus
):

    # Admin cannot submit PENDING as a decision
    if decision == VerificationStatus.PENDING:
        raise ValueError("Invalid approval decision.")

    # Find user
    user = db.query(User).filter(
        User.id == user_id
    ).first()

    if not user:
        raise ValueError("User not found.")

    # Only citizen and municipal staff can be reviewed
    if user.role == UserRole.ADMIN:
        raise ValueError("Admin accounts cannot be reviewed here.")

    # Only pending users can be reviewed
    if user.verification_status != VerificationStatus.PENDING:
        raise ValueError("This registration has already been reviewed.")

    # Update approval status
    user.verification_status = decision

    if decision == VerificationStatus.APPROVED:
        user.is_active = True
        create_notification(
            db=db,
            user_id=user.id,
            title="Account Approved",
            message="Your CivicTrack account has been approved by the administrator."
        )

    elif decision == VerificationStatus.REJECTED:
        user.is_active = False
        create_notification(
            db=db,
            user_id=user.id,
            title="Registration Rejected",
            message="Your CivicTrack registration request was rejected by the administrator."
        )

    try:
        db.commit()
        db.refresh(user)

        return user

    except Exception:
        db.rollback()
        raise


# ==========================================
# ASSIGN OR UPDATE STAFF DESIGNATION
# ==========================================

def update_staff_designation(
    db: Session,
    user_id: int,
    staff_designation: StaffDesignation
):

    user = db.query(User).filter(User.id == user_id).first()

    if not user:
        raise LookupError("User not found.")

    if user.role != UserRole.MUNICIPAL_STAFF:
        raise ValueError("Staff designation can only be assigned to municipal staff accounts.")

    if user.department_id is None:
        raise ValueError("Municipal staff user must belong to a department before assigning designation.")

    user.staff_designation = staff_designation

    try:
        db.commit()
        db.refresh(user)
        return user

    except Exception:
        db.rollback()
        raise