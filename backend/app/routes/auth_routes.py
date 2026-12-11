import logging

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from backend.app.database import get_db
from backend.app.dependencies.auth import get_current_user
from backend.app.models.user import User
from backend.app.schemas.auth_schema import (
    TokenResponse,
    UserLogin,
    UserRegister,
    UserResponse,
)
from backend.app.schemas.otp_schema import (
    OTPResendResponse,
    RegisterOTPResponse,
    ResendOTPRequest,
    VerifyRegistrationOTPRequest,
)
from backend.app.services.auth_service import (
    complete_registration_with_otp,
    initiate_registration_otp,
    login_user,
)
from backend.app.services.otp_service import (
    OTPCooldownError,
    OTPRateLimitError,
    resend_registration_otp,
)

logger = logging.getLogger(__name__)

router = APIRouter(
    prefix="/auth",
    tags=["Authentication"],
)


@router.post(
    "/register",
    response_model=RegisterOTPResponse,
    status_code=status.HTTP_200_OK,
)
def register(
    user_data: UserRegister,
    db: Session = Depends(get_db),
):
    try:
        return initiate_registration_otp(db, user_data)
    except OTPCooldownError as e:
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail=str(e),
            headers={"Retry-After": str(e.retry_after)},
        )
    except OTPRateLimitError as e:
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail=str(e),
        )
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e),
        )
    except Exception:
        logger.exception("Registration OTP initiation failed")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Unable to initiate registration verification. Please try again.",
        )


@router.post(
    "/verify-registration-otp",
    response_model=UserResponse,
    status_code=status.HTTP_201_CREATED,
)
def verify_registration_otp(
    payload: VerifyRegistrationOTPRequest,
    db: Session = Depends(get_db),
):
    try:
        return complete_registration_with_otp(
            db=db,
            email=str(payload.email),
            otp=payload.otp,
        )
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e),
        )
    except Exception:
        logger.exception("OTP verification failed")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Unable to verify OTP right now. Please try again.",
        )


@router.post(
    "/resend-otp",
    response_model=OTPResendResponse,
    status_code=status.HTTP_200_OK,
)
def resend_otp(
    payload: ResendOTPRequest,
    db: Session = Depends(get_db),
):
    try:
        info = resend_registration_otp(db=db, email=str(payload.email))
        return {
            "message": "A new OTP has been generated for email verification.",
            **info,
        }
    except OTPCooldownError as e:
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail=str(e),
            headers={"Retry-After": str(e.retry_after)},
        )
    except OTPRateLimitError as e:
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail=str(e),
        )
    except LookupError as e:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=str(e),
        )
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e),
        )
    except Exception:
        logger.exception("OTP resend failed")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Unable to resend OTP right now. Please try again.",
        )


@router.post("/login", response_model=TokenResponse)
def login(
    user_data: UserLogin,
    db: Session = Depends(get_db),
):
    try:
        return login_user(db, user_data.email, user_data.password)
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail=str(e),
        )


@router.get("/me", response_model=UserResponse)
def get_me(current_user: User = Depends(get_current_user)):
    return current_user
