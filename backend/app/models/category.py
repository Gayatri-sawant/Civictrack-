from sqlalchemy import Column, BigInteger, String, Text, Boolean, ForeignKey
from sqlalchemy.orm import relationship

from backend.app.database import Base


class Category(Base):

    __tablename__ = "categories"

    id = Column(BigInteger, primary_key=True, index=True, autoincrement=True)

    category_name = Column(String(100), unique=True, nullable=False)

    description = Column(Text, nullable=True)

    department_id = Column(
        BigInteger,
        ForeignKey("departments.id"),
        nullable=False
    )

    is_active = Column(Boolean, default=True, nullable=False)

    department = relationship("Department", back_populates="categories")

    complaints = relationship("Complaint", back_populates="category")