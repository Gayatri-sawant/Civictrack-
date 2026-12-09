from getpass import getpass

from backend.app.database import SessionLocal
from backend.app.models.user import User, UserRole, VerificationStatus
from backend.app.utils.security import hash_password


def create_admin():
    db = SessionLocal()

    try:
        full_name = input("Enter admin name: ")
        email = input("Enter admin email: ").strip().lower()
        phone = input("Enter admin phone: ")
        password = getpass("Enter admin password: ")

        existing_user = db.query(User).filter(
            User.email == email
        ).first()

        if existing_user:
            print("User with this email already exists.")
            return

        admin = User(
            full_name=full_name,
            email=email,
            phone=phone,
            password_hash=hash_password(password),
            role=UserRole.ADMIN,
            verification_status=VerificationStatus.APPROVED,
            is_active=True,
            department_id=None,
            staff_designation=None
        )

        db.add(admin)
        db.commit()

        print("Admin account created successfully!")

    except Exception as e:
        db.rollback()
        print("Error:", e)

    finally:
        db.close()


if __name__ == "__main__":
    create_admin()