from typing import Optional, List

from fastapi import (
    APIRouter,
    Depends,
    HTTPException,
    UploadFile,
    File,
    Form,
    status
)

from sqlalchemy.orm import Session
from typing import Optional, List
from fastapi import UploadFile, File

from backend.app.database import get_db
from backend.app.dependencies.auth import get_current_user

from backend.app.models.user import User, UserRole


from backend.app.schemas.complaint_schema import (
    ComplaintCreate,
    ComplaintResponse,
    ComplaintTrackingResponse,
)

from backend.app.services.complaint_service import (
    create_complaint,
    get_my_complaints,
    get_complaint_by_id,
    get_complaint_history,
    get_complaint_tracking,
)

from backend.app.schemas.complaint_history_schema import ComplaintHistoryResponse
from backend.app.schemas.status_schema import (
    ComplaintActionRemarksRequest,
    ComplaintStatusUpdateRequest,
)
from backend.app.models.complaint import ComplaintStatus
from backend.app.services.status_service import transition_complaint_status
import logging

logger = logging.getLogger(__name__)

router = APIRouter(
    prefix="/complaints",
    tags=["Complaints"]
)


@router.post(
    "/",
    response_model=ComplaintResponse,
    status_code=status.HTTP_201_CREATED
)
async def submit_complaint(

    title: str = Form(...),
    description: str = Form(...),

    category_id: Optional[int] = Form(None),

    latitude: Optional[float] = Form(None),
    longitude: Optional[float] = Form(None),

    address: Optional[str] = Form(None),

    images: List[UploadFile] = File(
        default_factory=list,
        description="Upload up to 5 complaint images"
    ),

    db: Session = Depends(get_db),

    current_user: User = Depends(get_current_user)
):

    # Citizen authorization
    if current_user.role != UserRole.CITIZEN:
        raise HTTPException(
            status_code=403,
            detail="Only citizens can submit complaints."
        )

    # Validate complaint data
    try:

        complaint_data = ComplaintCreate(
            title=title,
            description=description,
            category_id=category_id,
            latitude=latitude,
            longitude=longitude,
            address=address
        )

    except Exception as e:

        raise HTTPException(
            status_code=422,
            detail=str(e)
        )

    # Validate images
    if images:

        if len(images) > 5:
            raise HTTPException(
                status_code=400,
                detail="Maximum 5 images are allowed."
            )

        allowed_types = [
            "image/jpeg",
            "image/png",
            "image/webp"
        ]

        max_size = 5 * 1024 * 1024

        for image in images:

            if image.content_type not in allowed_types:
                raise HTTPException(
                    status_code=400,
                    detail="Only JPEG, PNG and WebP images are allowed."
                )

            content = await image.read()

            if len(content) > max_size:
                raise HTTPException(
                    status_code=400,
                    detail="Each image must be smaller than 5 MB."
                )

            if not content:
                raise HTTPException(
                    status_code=400,
                    detail="Empty image files are not allowed."
                )

            await image.seek(0)

    # Create complaint
    try:

        complaint = create_complaint(
            db=db,
            complaint_data=complaint_data,
            current_user=current_user,
            images=images
        )

        return complaint

    except ValueError as e:
        raise HTTPException(
            status_code=400,
            detail=str(e)
        )

    except Exception as e:
        logger.exception("Complaint submission failed")
        raise HTTPException(
            status_code=500,
            detail=str(e)
        )
@router.get(
    "/my-complaints",
    response_model=List[ComplaintResponse]
)
def fetch_my_complaints(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    if current_user.role != UserRole.CITIZEN:
        raise HTTPException(
            status_code=403,
            detail="Only citizens can view their complaints."
        )

    complaints = get_my_complaints(
        db=db,
        current_user=current_user
    )

    return complaints

@router.get("/{complaint_id}", response_model=ComplaintResponse)
def fetch_complaint_details(
    complaint_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    if current_user.role != UserRole.CITIZEN:
        raise HTTPException(
            status_code=403,
            detail="Only citizens can view their complaint details."
        )

    complaint = get_complaint_by_id(
        db=db,
        complaint_id=complaint_id,
        current_user=current_user
    )

    if not complaint:
        raise HTTPException(
            status_code=404,
            detail="Complaint not found."
        )

    return complaint

@router.get(
    "/{complaint_id}/history",
    response_model=List[ComplaintHistoryResponse]
)
def fetch_complaint_history(
    complaint_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    if current_user.role != UserRole.CITIZEN:
        raise HTTPException(
            status_code=403,
            detail="Only citizens can view their complaint history."
        )

    history = get_complaint_history(
        db=db,
        complaint_id=complaint_id,
        current_user=current_user
    )

    if history is None:
        raise HTTPException(
            status_code=404,
            detail="Complaint not found."
        )

    return history


@router.get(
    "/{complaint_id}/track",
    response_model=ComplaintTrackingResponse,
)
def track_complaint(
    complaint_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    try:
        return get_complaint_tracking(
            db=db,
            complaint_id=complaint_id,
            current_user=current_user,
        )
    except LookupError as e:
        raise HTTPException(status_code=404, detail=str(e))
    except PermissionError as e:
        raise HTTPException(status_code=403, detail=str(e))


@router.patch(
    "/{complaint_id}/status",
    response_model=ComplaintResponse
)
def update_complaint_status(
    complaint_id: int,
    payload: ComplaintStatusUpdateRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    try:
        return transition_complaint_status(
            db=db,
            complaint_id=complaint_id,
            new_status=payload.new_status,
            current_user=current_user,
            remarks=payload.remarks,
        )
    except PermissionError as e:
        raise HTTPException(status_code=403, detail=str(e))
    except LookupError as e:
        raise HTTPException(status_code=404, detail=str(e))
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.post(
    "/{complaint_id}/reopen",
    response_model=ComplaintResponse
)
def reopen_complaint(
    complaint_id: int,
    payload: ComplaintActionRemarksRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    try:
        return transition_complaint_status(
            db=db,
            complaint_id=complaint_id,
            new_status=ComplaintStatus.REOPENED,
            current_user=current_user,
            remarks=payload.remarks,
        )
    except PermissionError as e:
        raise HTTPException(status_code=403, detail=str(e))
    except LookupError as e:
        raise HTTPException(status_code=404, detail=str(e))
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.post(
    "/{complaint_id}/reject",
    response_model=ComplaintResponse
)
def reject_complaint(
    complaint_id: int,
    payload: ComplaintActionRemarksRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    try:
        return transition_complaint_status(
            db=db,
            complaint_id=complaint_id,
            new_status=ComplaintStatus.REJECTED,
            current_user=current_user,
            remarks=payload.remarks,
        )
    except PermissionError as e:
        raise HTTPException(status_code=403, detail=str(e))
    except LookupError as e:
        raise HTTPException(status_code=404, detail=str(e))
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))