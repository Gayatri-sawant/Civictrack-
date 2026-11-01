from getpass import getpass

from backend.app.database import SessionLocal
from backend.app.models.user import (
    User,
    UserRole,
    VerificationStatus
)
from backend.app.utils.security import hash_password


def create_admin():

    db = SessionLocal()

    try:
        email = input("Enter admin email: ").strip().lower()
        full_name = input("Enter admin name: ").strip()
        password = getpass("Enter admin password: ")
        confirm_password = getpass("Confirm admin password: ")

        if password != confirm_password:
            print("Passwords do not match.")
            return

        if len(password) < 8:
            print("Password must contain at least 8 characters.")
            return

        existing_admin = db.query(User).filter(
            User.email == email
        ).first()

        if existing_admin:
            print("An account with this email already exists.")
            return

        admin = User(
            full_name=full_name,
            email=email,
            password_hash=hash_password(password),
            role=UserRole.ADMIN,
            verification_status=VerificationStatus.APPROVED,
            is_active=True,
            department_id=None
        )

        db.add(admin)
        db.commit()

        print("Initial Admin account created successfully!")

    except Exception as e:
        db.rollback()
        print("Error creating admin:", e)

    finally:
        db.close()


if __name__ == "__main__":
    create_admin()