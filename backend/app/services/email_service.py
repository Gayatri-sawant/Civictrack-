import logging

from backend.app.config import settings

logger = logging.getLogger(__name__)


def send_registration_otp_email(email: str, otp: str, expires_minutes: int) -> None:
    """Deliver registration OTP via terminal in development mode or email provider in production."""
    mode = (settings.OTP_MODE or "development").strip().lower()

    if mode == "development":
        banner = (
            "\n====================================\n"
            "          CIVICTRACK OTP\n"
            "====================================\n"
            f"Email: {email}\n"
            f"OTP: {otp}\n"
            f"Expires In: {expires_minutes} Minutes\n"
            "====================================\n"
        )
        print(banner, flush=True)
        return

    if mode == "production":
        # Production hook for SMTP / transactional email provider.
        # Never print or log the OTP in production mode.
        logger.info("Production OTP dispatch requested for %s", email)
        raise RuntimeError(
            "Email delivery service is not configured for production mode."
        )

    raise ValueError(f"Unsupported OTP_MODE: {settings.OTP_MODE}")
