from sqlalchemy.orm import Session

from backend.app.models.user import (
    User,
    UserRole,
    VerificationStatus
)

from backend.app.models.department import Department

from backend.app.schemas.auth_schema import UserRegister

from backend.app.services.otp_service import (
    issue_registration_otp,
    normalize_email,
    verify_and_consume_registration_otp,
)

from backend.app.utils.security import (
    hash_password,
    verify_password,
    create_access_token
)


def _validate_registration_uniqueness_and_department(
    db: Session,
    email: str,
    phone: str | None,
    role: UserRole,
    department_id: int | None,
):
    normalized_email = normalize_email(email)

    existing_email = db.query(User).filter(
        User.email == normalized_email
    ).first()
    if existing_email:
        raise ValueError("Email is already registered.")

    if phone:
        existing_phone = db.query(User).filter(
            User.phone == phone
        ).first()
        if existing_phone:
            raise ValueError("Phone number is already registered.")

    if role == UserRole.MUNICIPAL_STAFF:
        department = db.query(Department).filter(
            Department.id == department_id,
            Department.is_active == True
        ).first()
        if not department:
            raise ValueError("Invalid or inactive department.")

    return normalized_email


def initiate_registration_otp(db: Session, user_data: UserRegister) -> dict:
    """Validate registration payload, hash password, and issue email verification OTP."""
    phone = user_data.phone.strip() if user_data.phone else None
    normalized_email = _validate_registration_uniqueness_and_department(
        db=db,
        email=str(user_data.email),
        phone=phone,
        role=user_data.role,
        department_id=user_data.department_id,
    )

    hashed_password = hash_password(user_data.password)
    pending_payload = {
        "full_name": user_data.full_name.strip(),
        "email": normalized_email,
        "phone": phone,
        "password_hash": hashed_password,
        "role": user_data.role.value,
        "department_id": user_data.department_id,
    }

    otp_info = issue_registration_otp(
        db=db,
        email=normalized_email,
        pending_payload=pending_payload,
        enforce_cooldown=True,
    )
    return {
        "message": "OTP sent for email verification. Please verify to complete registration.",
        "otp_required": True,
        **otp_info,
    }


def complete_registration_with_otp(db: Session, email: str, otp: str) -> User:
    """Verify OTP and create the pending user account atomically."""
    payload = verify_and_consume_registration_otp(db=db, email=email, otp=otp)

    role = UserRole(payload["role"])
    normalized_email = _validate_registration_uniqueness_and_department(
        db=db,
        email=payload["email"],
        phone=payload.get("phone"),
        role=role,
        department_id=payload.get("department_id"),
    )

    new_user = User(
        full_name=payload["full_name"],
        email=normalized_email,
        phone=payload.get("phone"),
        password_hash=payload["password_hash"],
        role=role,
        department_id=payload.get("department_id"),
        verification_status=VerificationStatus.PENDING,
        is_active=False,
    )

    try:
        db.add(new_user)
        db.commit()
        db.refresh(new_user)
        return new_user
    except Exception:
        db.rollback()
        raise


def register_user(db: Session, user_data: UserRegister):
    phone = user_data.phone.strip() if user_data.phone else None
    normalized_email = _validate_registration_uniqueness_and_department(
        db=db,
        email=str(user_data.email),
        phone=phone,
        role=user_data.role,
        department_id=user_data.department_id,
    )

    # Hash password
    hashed_password = hash_password(user_data.password)

    # Create user
    new_user = User(
        full_name=user_data.full_name.strip(),
        email=normalized_email,
        phone=phone,
        password_hash=hashed_password,
        role=user_data.role,
        department_id=user_data.department_id,
        verification_status=VerificationStatus.PENDING,
        is_active=False
    )
    try:
        db.add(new_user)
        db.commit()
        db.refresh(new_user)
        return new_user
    except Exception:
        db.rollback()
        raise


def login_user(db: Session, email: str, password: str):

    # 1. Find user by email
    normalized_email = normalize_email(email)
    user = db.query(User).filter(
        User.email == normalized_email
    ).first()

    if not user:
        raise ValueError("Invalid email or password.")

    # 2. Verify password
    if not verify_password(password, user.password_hash):
        raise ValueError("Invalid email or password.")

    # 3. Check approval status
    if user.verification_status == VerificationStatus.REJECTED:
        raise ValueError("Your registration request was rejected by the administrator.")

    if user.verification_status != VerificationStatus.APPROVED:
        raise ValueError("Your account is awaiting admin approval.")

    # 4. Check active status
    if not user.is_active:
        raise ValueError("Your account is inactive.")

    # 5. Generate JWT token
    access_token = create_access_token({
        "sub": str(user.id),
        "role": user.role.value
    })

    return {
        "access_token": access_token,
        "token_type": "bearer"
    }
    
    