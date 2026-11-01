from sqlalchemy import Column, BigInteger, String, DateTime, ForeignKey
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship

from backend.app.database import Base


class ComplaintImage(Base):

    __tablename__ = "complaint_images"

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

    image_url = Column(String(500), nullable=False)

    public_id = Column(String(255), nullable=False)

    created_at = Column(
        DateTime,
        server_default=func.now()
    )

    complaint = relationship(
        "Complaint",
        back_populates="images"
    )