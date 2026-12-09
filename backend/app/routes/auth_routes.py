from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from backend.app.database import get_db
from backend.app.schemas.auth_schema import UserLogin, TokenResponse
from backend.app.services.auth_service import login_user

from backend.app.schemas.auth_schema import (
    UserRegister,
    UserResponse
)

from backend.app.services.auth_service import register_user


router = APIRouter(
    prefix="/auth",
    tags=["Authentication"]
)


@router.post(
    "/register",
    response_model=UserResponse,
    status_code=status.HTTP_201_CREATED
)
def register(
    user_data: UserRegister,
    db: Session = Depends(get_db)
):

    try:
        new_user = register_user(db, user_data)
        return new_user

    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e)
        )

@router.post("/login", response_model=TokenResponse)
def login(
    user_data: UserLogin,
    db: Session = Depends(get_db)
):
    try:
        return login_user(db, user_data.email, user_data.password)

    except ValueError as e:
        raise HTTPException(
            status_code=401,
            detail=str(e)
        )