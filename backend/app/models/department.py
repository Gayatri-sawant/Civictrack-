from sqlalchemy import Column, BigInteger, String, Text, Boolean, DateTime
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship

from backend.app.database import Base


class Department(Base):

    __tablename__ = "departments"

    id = Column(BigInteger, primary_key=True, index=True, autoincrement=True)

    department_name = Column(String(100), unique=True, nullable=False)

    description = Column(Text, nullable=True)

    is_active = Column(Boolean, default=True, nullable=False)

    created_at = Column(DateTime, server_default=func.now())

    users = relationship("User", back_populates="department")

    categories = relationship("Category", back_populates="department")