from pydantic import BaseModel, EmailStr, Field


class RegisterOTPResponse(BaseModel):
    message: str
    email: EmailStr
    otp_required: bool = True
    expires_in_seconds: int
    resend_cooldown_seconds: int


class VerifyRegistrationOTPRequest(BaseModel):
    email: EmailStr
    otp: str = Field(min_length=6, max_length=6, pattern=r"^\d{6}$")


class ResendOTPRequest(BaseModel):
    email: EmailStr


class OTPResendResponse(BaseModel):
    message: str
    email: EmailStr
    expires_in_seconds: int
    resend_cooldown_seconds: int
