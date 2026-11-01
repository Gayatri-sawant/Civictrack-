from backend.app.schemas.auth_schema import UserRegister
from backend.app.models.user import UserRole

try:
    user = UserRegister(
        full_name="Rahul Sharma",
        email="rahul@example.com",
        password="Test@12345",
        role=UserRole.CITIZEN
    )

    print("Registration schema working!")
    print(user)

except Exception as e:
    print("Validation error:", e)