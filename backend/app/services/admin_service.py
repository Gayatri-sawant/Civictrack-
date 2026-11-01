from sqlalchemy.orm import Session

from backend.app.models.user import (
    User,
    UserRole,
    VerificationStatus
)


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

    elif decision == VerificationStatus.REJECTED:
        user.is_active = False

    try:
        db.commit()
        db.refresh(user)

        return user

    except Exception:
        db.rollback()
        raise