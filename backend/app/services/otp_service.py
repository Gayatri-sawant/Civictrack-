import json
import secrets
from datetime import datetime, timedelta
from typing import Dict

from sqlalchemy.orm import Session

from backend.app.config import settings
from backend.app.models.email_otp import EmailOTP
from backend.app.models.user import User
from backend.app.services.email_service import send_registration_otp_email
from backend.app.utils.security import hash_password, verify_password


class OTPCooldownError(ValueError):
    def __init__(self, message: str, retry_after: int):
        super().__init__(message)
        self.retry_after = retry_after


class OTPRateLimitError(ValueError):
    pass


def normalize_email(email: str) -> str:
    return str(email).strip().lower()


def generate_numeric_otp(length: int = 6) -> str:
    """Generate a cryptographically random 6-digit numeric OTP."""
    upper = 10 ** length
    return f"{secrets.randbelow(upper):0{length}d}"


def hash_otp(email: str, otp: str) -> str:
    """Hash OTP bound to normalized email using Argon2."""
    return hash_password(f"{normalize_email(email)}:{otp}")


def verify_otp_hash(email: str, otp: str, otp_hash: str) -> bool:
    """Verify OTP against stored Argon2 hash."""
    return verify_password(f"{normalize_email(email)}:{otp}", otp_hash)


def issue_registration_otp(
    db: Session,
    email: str,
    pending_payload: Dict,
    enforce_cooldown: bool = True,
) -> Dict:
    """Generate, hash, store, and dispatch a new single-use registration OTP."""
    normalized_email = normalize_email(email)
    now = datetime.now()

    # Enforce hourly generation rate limit
    one_hour_ago = now - timedelta(hours=1)
    recent_count = (
        db.query(EmailOTP)
        .filter(
            EmailOTP.email == normalized_email,
            EmailOTP.created_at >= one_hour_ago,
        )
        .count()
    )
    if recent_count >= settings.OTP_MAX_REQUESTS_PER_HOUR:
        raise OTPRateLimitError(
            "Too many OTP requests for this email. Please try again later."
        )

    # Enforce resend cooldown against most recent OTP
    latest = (
        db.query(EmailOTP)
        .filter(EmailOTP.email == normalized_email)
        .order_by(EmailOTP.id.desc())
        .first()
    )
    if enforce_cooldown and latest and latest.created_at:
        elapsed = (now - latest.created_at).total_seconds()
        cooldown = settings.OTP_RESEND_COOLDOWN_SECONDS
        if elapsed < cooldown:
            remaining = max(1, int(cooldown - elapsed))
            raise OTPCooldownError(
                f"Please wait {remaining} seconds before requesting a new OTP.",
                retry_after=remaining,
            )

    try:
        # Invalidate all prior unused OTPs for this email
        (
            db.query(EmailOTP)
            .filter(
                EmailOTP.email == normalized_email,
                EmailOTP.is_used == False,
            )
            .update({EmailOTP.is_used: True}, synchronize_session=False)
        )

        otp = generate_numeric_otp(6)
        otp_hash = hash_otp(normalized_email, otp)
        expires_at = now + timedelta(minutes=settings.OTP_EXPIRE_MINUTES)

        record = EmailOTP(
            email=normalized_email,
            otp_hash=otp_hash,
            pending_payload=json.dumps(pending_payload),
            expires_at=expires_at,
            attempts=0,
            is_used=False,
        )
        db.add(record)
        db.commit()
        db.refresh(record)

    except Exception:
        db.rollback()
        raise

    send_registration_otp_email(
        email=normalized_email,
        otp=otp,
        expires_minutes=settings.OTP_EXPIRE_MINUTES,
    )

    return {
        "email": normalized_email,
        "expires_in_seconds": settings.OTP_EXPIRE_MINUTES * 60,
        "resend_cooldown_seconds": settings.OTP_RESEND_COOLDOWN_SECONDS,
    }


def verify_and_consume_registration_otp(
    db: Session,
    email: str,
    otp: str,
) -> Dict:
    """Validate OTP correctness, expiration, usage status, and attempt limits."""
    normalized_email = normalize_email(email)
    otp_clean = (otp or "").strip()

    if len(otp_clean) != 6 or not otp_clean.isdigit():
        raise ValueError("OTP must be a 6-digit numeric code.")

    record = (
        db.query(EmailOTP)
        .filter(EmailOTP.email == normalized_email)
        .order_by(EmailOTP.id.desc())
        .first()
    )

    if not record:
        raise ValueError("No verification OTP found for this email. Please register first.")

    if record.attempts >= settings.OTP_MAX_ATTEMPTS:
        if not record.is_used:
            record.is_used = True
            db.commit()
        raise ValueError("Maximum verification attempts exceeded. Please request a new OTP.")

    if record.is_used:
        raise ValueError("This OTP has already been used or invalidated. Please request a new OTP.")

    if datetime.now() > record.expires_at:
        record.is_used = True
        db.commit()
        raise ValueError("OTP has expired. Please request a new OTP.")

    if not verify_otp_hash(normalized_email, otp_clean, record.otp_hash):
        record.attempts += 1
        remaining = max(0, settings.OTP_MAX_ATTEMPTS - record.attempts)
        if remaining == 0:
            record.is_used = True
        db.commit()
        if remaining == 0:
            raise ValueError(
                "Invalid OTP. Maximum verification attempts exceeded. Please request a new OTP."
            )
        raise ValueError(f"Invalid OTP. {remaining} attempt(s) remaining.")

    if not record.pending_payload:
        raise ValueError("Pending registration details missing. Please register again.")

    record.is_used = True
    return json.loads(record.pending_payload)


def resend_registration_otp(db: Session, email: str) -> Dict:
    """Resend a fresh OTP for an uncompleted pending registration."""
    normalized_email = normalize_email(email)

    existing_user = db.query(User).filter(User.email == normalized_email).first()
    if existing_user:
        raise ValueError("Email is already registered.")

    latest = (
        db.query(EmailOTP)
        .filter(
            EmailOTP.email == normalized_email,
            EmailOTP.pending_payload.isnot(None),
        )
        .order_by(EmailOTP.id.desc())
        .first()
    )
    if not latest:
        raise LookupError(
            "No pending registration found for this email. Please fill out the registration form."
        )

    pending_payload = json.loads(latest.pending_payload)
    return issue_registration_otp(
        db=db,
        email=normalized_email,
        pending_payload=pending_payload,
        enforce_cooldown=True,
    )
