from sqlalchemy import (
    Column, BigInteger, String, Float, DateTime, ForeignKey
)
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship

from backend.app.database import Base


class MLPrediction(Base):

    __tablename__ = "ml_predictions"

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

    predicted_category_id = Column(
        BigInteger,
        ForeignKey("categories.id"),
        nullable=True
    )

    predicted_priority = Column(
        String(20),
        nullable=True
    )

    category_confidence = Column(
        Float,
        nullable=True
    )

    duplicate_complaint_id = Column(
        BigInteger,
        ForeignKey("complaints.id"),
        nullable=True
    )

    duplicate_similarity = Column(
        Float,
        nullable=True
    )

    model_version = Column(
        String(50),
        nullable=True
    )

    created_at = Column(
        DateTime,
        server_default=func.now()
    )

    complaint = relationship(
        "Complaint",
        foreign_keys=[complaint_id],
        back_populates="predictions"
    )

    predicted_category = relationship(
        "Category"
    )

    duplicate_complaint = relationship(
        "Complaint",
        foreign_keys=[duplicate_complaint_id]
    )