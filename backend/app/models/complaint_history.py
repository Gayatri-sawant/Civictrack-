import enum

from sqlalchemy import (
    Column, BigInteger, Text, DateTime, Enum, ForeignKey
)
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship

from backend.app.database import Base


class ComplaintHistory(Base):

    __tablename__ = "complaint_history"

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

    old_status = Column(
        Enum("SUBMITTED", "ASSIGNED", "IN_PROGRESS",
             "RESOLVED", "REJECTED", "REOPENED"),
        nullable=True
    )

    new_status = Column(
        Enum("SUBMITTED", "ASSIGNED", "IN_PROGRESS",
             "RESOLVED", "REJECTED", "REOPENED"),
        nullable=False
    )

    remarks = Column(Text, nullable=True)

    updated_by = Column(
        BigInteger,
        ForeignKey("users.id"),
        nullable=False
    )

    created_at = Column(
        DateTime,
        server_default=func.now()
    )

    complaint = relationship(
        "Complaint",
        back_populates="history"
    )

    updated_by_user = relationship("User")