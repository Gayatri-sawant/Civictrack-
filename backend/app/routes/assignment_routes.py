from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from backend.app.database import get_db
from backend.app.dependencies.auth import get_current_user

from backend.app.models.user import User

from backend.app.schemas.assignment_schema import (
    AssignmentCreate,
    AssignmentResponse
)

from backend.app.services.assignment_service import assign_complaint


router = APIRouter(
    prefix="/assignments",
    tags=["Assignments"]
)


@router.post(
    "/",
    response_model=AssignmentResponse,
    status_code=status.HTTP_201_CREATED
)
def create_assignment(
    assignment_data: AssignmentCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):

    try:
        assignment = assign_complaint(
            db=db,
            complaint_id=assignment_data.complaint_id,
            staff_id=assignment_data.staff_id,
            current_user=current_user
        )

        return assignment

    except ValueError as e:
        raise HTTPException(
            status_code=400,
            detail=str(e)
        )

    except Exception:
        raise HTTPException(
            status_code=500,
            detail="Unable to assign complaint."
        )