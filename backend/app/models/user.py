import enum

from sqlalchemy import (
Column, BigInteger, String, Boolean,
DateTime, Enum, ForeignKey
)
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship

from backend.app.database import Base

class UserRole(enum.Enum):
    CITIZEN = "CITIZEN"
    MUNICIPAL_STAFF = "MUNICIPAL_STAFF"
    ADMIN = "ADMIN"

class VerificationStatus(enum.Enum):
    PENDING = "PENDING"
    APPROVED = "APPROVED"
    REJECTED = "REJECTED"

class StaffDesignation(enum.Enum):
    DEPARTMENT_HEAD = "DEPARTMENT_HEAD"
    STAFF_MEMBER = "STAFF_MEMBER"

class User(Base):


    __tablename__ = "users"

    id = Column(
        BigInteger,
        primary_key=True,
        index=True,
        autoincrement=True
    )

    full_name = Column(String(100), nullable=False)

    email = Column(
        String(150),
        unique=True,
        nullable=False,
        index=True
    )

    phone = Column(String(15), unique=True, nullable=True)

    password_hash = Column(String(255), nullable=False)

    role = Column(
        Enum(UserRole),
        nullable=False
    )

    verification_status = Column(
        Enum(VerificationStatus),
        default=VerificationStatus.PENDING,
        nullable=False
    )

    is_active = Column(
        Boolean,
        default=False,
        nullable=False
    )

    department_id = Column(
        BigInteger,
        ForeignKey("departments.id"),
        nullable=True
    )

    created_at = Column(
        DateTime,
        server_default=func.now()
    )

    updated_at = Column(
        DateTime,
        server_default=func.now(),
        onupdate=func.now()
    )

    department = relationship(
        "Department",
        back_populates="users"
    )

    complaints = relationship(
        "Complaint",
        back_populates="citizen"
    )
    staff_designation = Column(
    Enum(StaffDesignation),
    nullable=True
)
    notifications = relationship(
    "Notification",
    back_populates="user",
    cascade="all, delete-orphan"
)

