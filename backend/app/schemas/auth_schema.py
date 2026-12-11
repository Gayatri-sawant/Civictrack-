from typing import Optional

from pydantic import (
    BaseModel,
    EmailStr,
    Field,
    ConfigDict,
    model_validator
)

from backend.app.models.user import (
    UserRole,
    VerificationStatus,
    StaffDesignation
)


# Registration request
class UserRegister(BaseModel):

    full_name: str = Field(min_length=3, max_length=100)

    email: EmailStr

    phone: Optional[str] = Field(
        default=None,
        max_length=15
    )

    password: str = Field(
        min_length=8,
        max_length=128
    )

    confirm_password: Optional[str] = Field(
        default=None,
        min_length=8,
        max_length=128
    )

    role: UserRole

    department_id: Optional[int] = None

    @model_validator(mode="after")
    def validate_registration(self):

        self.email = str(self.email).strip().lower()

        if self.confirm_password is not None and self.password != self.confirm_password:
            raise ValueError("Passwords do not match.")

        if self.role == UserRole.ADMIN:
            raise ValueError("Admin registration is not allowed.")

        if self.role == UserRole.MUNICIPAL_STAFF:
            if self.department_id is None:
                raise ValueError(
                    "Municipal staff must select a department."
                )

        if self.role == UserRole.CITIZEN:
            if self.department_id is not None:
                raise ValueError(
                    "Citizens cannot select a department."
                )

        return self


# User response
class UserResponse(BaseModel):

    id: int
    full_name: str
    email: EmailStr
    phone: Optional[str]
    role: UserRole
    staff_designation: Optional[StaffDesignation] = None
    verification_status: VerificationStatus
    is_active: bool
    department_id: Optional[int]

    model_config = ConfigDict(from_attributes=True)


# Login request
class UserLogin(BaseModel):

    email: EmailStr

    password: str


# JWT response
class TokenResponse(BaseModel):

    access_token: str

    token_type: str = "bearer"