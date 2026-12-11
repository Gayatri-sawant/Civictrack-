from sqlalchemy import Boolean, Column, BigInteger, DateTime, Integer, String, Text
from sqlalchemy.sql import func

from backend.app.database import Base


class EmailOTP(Base):
    """Stores single-use hashed email verification OTPs and pending registration data."""

    __tablename__ = "email_otps"

    id = Column(
        BigInteger,
        primary_key=True,
        index=True,
        autoincrement=True,
    )
    email = Column(
        String(150),
        nullable=False,
        index=True,
    )
    otp_hash = Column(
        String(255),
        nullable=False,
    )
    pending_payload = Column(
        Text,
        nullable=True,
    )
    expires_at = Column(
        DateTime,
        nullable=False,
    )
    attempts = Column(
        Integer,
        default=0,
        nullable=False,
    )
    is_used = Column(
        Boolean,
        default=False,
        nullable=False,
    )
    created_at = Column(
        DateTime,
        server_default=func.now(),
        nullable=False,
    )
