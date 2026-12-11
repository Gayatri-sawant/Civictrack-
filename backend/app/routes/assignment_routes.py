import logging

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

logger = logging.getLogger(__name__)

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

    except PermissionError as e:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=str(e)
        )

    except LookupError as e:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=str(e)
        )

    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e)
        )

    except Exception:
        logger.exception("Failed to assign complaint")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Unable to assign complaint."
        )