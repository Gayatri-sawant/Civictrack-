
import enum
from backend.app.database import Base

from sqlalchemy import (
    Column, BigInteger, String, Text, DateTime,
    Enum, ForeignKey, DECIMAL
)
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship

from backend.app.database import Base


class ComplaintStatus(enum.Enum):
    SUBMITTED = "SUBMITTED"
    ASSIGNED = "ASSIGNED"
    IN_PROGRESS = "IN_PROGRESS"
    RESOLVED = "RESOLVED"
    REJECTED = "REJECTED"
    REOPENED = "REOPENED"


class ComplaintPriority(enum.Enum):
    HIGH = "HIGH"
    MEDIUM = "MEDIUM"
    LOW = "LOW"


class Complaint(Base):

    __tablename__ = "complaints"

    id = Column(
        BigInteger,
        primary_key=True,
        index=True,
        autoincrement=True
    )

    complaint_number = Column(
        String(30),
        unique=True,
        nullable=False,
        index=True
    )

    citizen_id = Column(
        BigInteger,
        ForeignKey("users.id"),
        nullable=False
    )

    title = Column(String(200), nullable=False)

    description = Column(Text, nullable=False)

    category_id = Column(
        BigInteger,
        ForeignKey("categories.id"),
        nullable=True
    )

    priority = Column(
        Enum(ComplaintPriority),
        default=ComplaintPriority.MEDIUM,
        nullable=False
    )

    status = Column(
        Enum(ComplaintStatus),
        default=ComplaintStatus.SUBMITTED,
        nullable=False
    )

    # GPS location
    latitude = Column(DECIMAL(10, 7), nullable=True)
    longitude = Column(DECIMAL(10, 7), nullable=True)
    address = Column(Text, nullable=True)

    # Duplicate complaint reference
    duplicate_of_id = Column(
        BigInteger,
        ForeignKey("complaints.id"),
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

    resolved_at = Column(DateTime, nullable=True)

    # Relationships
    citizen = relationship(
        "User",
        back_populates="complaints"
    )

    category = relationship(
        "Category",
        back_populates="complaints"
    )

    images = relationship(
        "ComplaintImage",
        back_populates="complaint",
        cascade="all, delete-orphan"
    )

    assignments = relationship(
        "Assignment",
        back_populates="complaint",
        cascade="all, delete-orphan"
    )

    history = relationship(
        "ComplaintHistory",
        back_populates="complaint",
        cascade="all, delete-orphan"
    )

    predictions = relationship(
        "MLPrediction",
        foreign_keys="MLPrediction.complaint_id",
        back_populates="complaint",
        cascade="all, delete-orphan"
    )

    feedback = relationship(
        "Feedback",
        back_populates="complaint",
        uselist=False,
        cascade="all, delete-orphan"
    )

