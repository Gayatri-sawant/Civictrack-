from sqlalchemy.orm import Session

from backend.app.models.user import (
    User,
    UserRole,
    VerificationStatus
)

from backend.app.models.department import Department

from backend.app.schemas.auth_schema import UserRegister

from backend.app.utils.security import (
    hash_password,
    verify_password,
    create_access_token
)


def register_user(db: Session, user_data: UserRegister):

    # 1. Check duplicate email
    existing_email = db.query(User).filter(
        User.email == user_data.email
    ).first()

    if existing_email:
        raise ValueError("Email is already registered.")

    # 2. Check duplicate phone
    if user_data.phone:

        existing_phone = db.query(User).filter(
            User.phone == user_data.phone
        ).first()

        if existing_phone:
            raise ValueError("Phone number is already registered.")

    # 3. Validate department for municipal staff
    if user_data.role == UserRole.MUNICIPAL_STAFF:

        department = db.query(Department).filter(
            Department.id == user_data.department_id,
            Department.is_active == True
        ).first()

        if not department:
            raise ValueError("Invalid or inactive department.")

    # 4. Hash password
    hashed_password = hash_password(user_data.password)

    # 5. Create user
    new_user = User(
        full_name=user_data.full_name,
        email=str(user_data.email),
        phone=user_data.phone,
        password_hash=hashed_password,
        role=user_data.role,
        department_id=user_data.department_id,
        verification_status=VerificationStatus.PENDING,
        is_active=False
    )
    # 6. Save to database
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
    user = db.query(User).filter(
        User.email == email
    ).first()

    if not user:
        raise ValueError("Invalid email or password.")

    # 2. Verify password
    if not verify_password(password, user.password_hash):
        raise ValueError("Invalid email or password.")

    # 3. Check approval status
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
    
    