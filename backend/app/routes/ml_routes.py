from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from backend.app.database import get_db
from backend.app.dependencies.auth import get_current_user
from backend.app.ml.classifier import get_model_evaluation_report
from backend.app.models.user import User
from backend.app.schemas.complaint_schema import ComplaintResponse
from backend.app.schemas.ml_schema import (
    MLPredictionDetailResponse,
    MLPreviewRequest,
    MLPreviewResponse,
    PriorityOverrideRequest,
)
from backend.app.services.ml_service import (
    analyze_complaint_ml,
    get_complaint_ml_prediction,
    override_complaint_priority,
)

router = APIRouter(
    prefix="/ml",
    tags=["ML & Intelligence"]
)


@router.post("/predict-preview", response_model=MLPreviewResponse)
def preview_ml_analysis(
    payload: MLPreviewRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return analyze_complaint_ml(
        db=db,
        title=payload.title,
        description=payload.description,
        category_id=payload.category_id,
        latitude=payload.latitude,
        longitude=payload.longitude,
    )


@router.get("/model-info")
def model_evaluation_info(
    current_user: User = Depends(get_current_user),
):
    return get_model_evaluation_report()


@router.get(
    "/complaints/{complaint_id}",
    response_model=MLPredictionDetailResponse,
)
def complaint_ml_prediction(
    complaint_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    try:
        return get_complaint_ml_prediction(
            db=db,
            complaint_id=complaint_id,
            current_user=current_user,
        )
    except LookupError as e:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(e))
    except PermissionError as e:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=str(e))


@router.patch(
    "/complaints/{complaint_id}/priority",
    response_model=ComplaintResponse,
)
def override_priority(
    complaint_id: int,
    payload: PriorityOverrideRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    try:
        return override_complaint_priority(
            db=db,
            complaint_id=complaint_id,
            new_priority=payload.priority,
            remarks=payload.remarks,
            current_user=current_user,
        )
    except LookupError as e:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(e))
    except PermissionError as e:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=str(e))
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))
