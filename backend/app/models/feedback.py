from sqlalchemy import (
    Column, BigInteger, Integer, Text,
    DateTime, ForeignKey
)
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship

from backend.app.database import Base


class Feedback(Base):

    __tablename__ = "feedback"

    id = Column(
        BigInteger,
        primary_key=True,
        index=True,
        autoincrement=True
    )

    complaint_id = Column(
        BigInteger,
        ForeignKey("complaints.id"),
        unique=True,
        nullable=False
    )

    citizen_id = Column(
        BigInteger,
        ForeignKey("users.id"),
        nullable=False
    )

    rating = Column(
        Integer,
        nullable=False
    )

    comments = Column(
        Text,
        nullable=True
    )

    created_at = Column(
        DateTime,
        server_default=func.now()
    )

    complaint = relationship(
        "Complaint",
        back_populates="feedback"
    )

    citizen = relationship(
        "User",
        foreign_keys=[citizen_id]
    )