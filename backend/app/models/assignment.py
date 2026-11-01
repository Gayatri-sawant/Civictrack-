import enum

from sqlalchemy import (
    Column, BigInteger, DateTime, Enum, ForeignKey
)
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship

from backend.app.database import Base


class AssignmentStatus(enum.Enum):
    ASSIGNED = "ASSIGNED"
    ACCEPTED = "ACCEPTED"
    COMPLETED = "COMPLETED"
    CANCELLED = "CANCELLED"


class Assignment(Base):

    __tablename__ = "assignments"

    id = Column(
        BigInteger,
        primary_key=True,
        index=True,
        autoincrement=True
    )

    complaint_id = Column(
        BigInteger,
        ForeignKey("complaints.id"),
        nullable=False
    )

    # Staff member handling the complaint
    staff_id = Column(
        BigInteger,
        ForeignKey("users.id"),
        nullable=False
    )

    # Department Head who assigned the complaint
    assigned_by = Column(
        BigInteger,
        ForeignKey("users.id"),
        nullable=False
    )

    assignment_status = Column(
        Enum(AssignmentStatus),
        default=AssignmentStatus.ASSIGNED,
        nullable=False
    )

    assigned_at = Column(
        DateTime,
        server_default=func.now()
    )

    accepted_at = Column(DateTime, nullable=True)

    completed_at = Column(DateTime, nullable=True)

    complaint = relationship(
        "Complaint",
        back_populates="assignments"
    )

    staff = relationship(
        "User",
        foreign_keys=[staff_id]
    )

    assigned_by_user = relationship(
        "User",
        foreign_keys=[assigned_by]
    )