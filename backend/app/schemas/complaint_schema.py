from datetime import datetime
from typing import List, Optional

from pydantic import (
    BaseModel,
    Field,
    ConfigDict,
    model_validator
)

from backend.app.models.assignment import AssignmentStatus
from backend.app.models.complaint import ComplaintPriority, ComplaintStatus
from backend.app.schemas.feedback_schema import FeedbackResponse


class ComplaintCreate(BaseModel):

    title: str = Field(
        min_length=5,
        max_length=200
    )

    description: str = Field(
        min_length=10
    )

    category_id: Optional[int] = None

    latitude: Optional[float] = Field(
        default=None,
        ge=-90,
        le=90
    )

    longitude: Optional[float] = Field(
        default=None,
        ge=-180,
        le=180
    )

    address: Optional[str] = None

    @model_validator(mode="after")
    def validate_location(self):

        if (self.latitude is None) != (self.longitude is None):
            raise ValueError(
                "Latitude and longitude must be provided together."
            )

        return self


class ComplaintResponse(BaseModel):

    id: int
    complaint_number: str
    citizen_id: int
    title: str
    description: str

    category_id: Optional[int]

    latitude: Optional[float]
    longitude: Optional[float]
    address: Optional[str]
    priority: Optional[ComplaintPriority] = None
    status: Optional[ComplaintStatus] = None
    duplicate_of_id: Optional[int] = None
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None
    resolved_at: Optional[datetime] = None

    model_config = ConfigDict(from_attributes=True)


class ComplaintImageItem(BaseModel):
    id: int
    image_url: str
    created_at: Optional[datetime] = None

    model_config = ConfigDict(from_attributes=True)


class TrackingHistoryItem(BaseModel):
    id: int
    old_status: Optional[str] = None
    new_status: str
    remarks: Optional[str] = None
    updated_by: int
    updated_by_name: Optional[str] = None
    updated_by_role: Optional[str] = None
    created_at: Optional[datetime] = None


class OriginalComplaintSummary(BaseModel):
    id: int
    complaint_number: str
    title: str
    status: ComplaintStatus
    priority: ComplaintPriority
    department_name: Optional[str] = None
    assigned_staff_name: Optional[str] = None
    assigned_at: Optional[datetime] = None
    accepted_at: Optional[datetime] = None
    resolved_at: Optional[datetime] = None
    resolution_remarks: Optional[str] = None
    history: List[TrackingHistoryItem] = []


class ComplaintTrackingResponse(BaseModel):
    id: int
    complaint_number: str
    citizen_id: int
    citizen_name: Optional[str] = None
    title: str
    description: str
    category_id: Optional[int] = None
    category_name: Optional[str] = None
    department_id: Optional[int] = None
    department_name: Optional[str] = None
    priority: ComplaintPriority
    status: ComplaintStatus
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    address: Optional[str] = None
    submission_date: Optional[datetime] = None
    updated_at: Optional[datetime] = None
    assignment_id: Optional[int] = None
    assignment_status: Optional[AssignmentStatus] = None
    assigned_staff_id: Optional[int] = None
    assigned_staff_name: Optional[str] = None
    assignment_date: Optional[datetime] = None
    work_acceptance_date: Optional[datetime] = None
    resolution_date: Optional[datetime] = None
    resolution_remarks: Optional[str] = None
    images: List[ComplaintImageItem] = []
    history: List[TrackingHistoryItem] = []
    duplicate_of_id: Optional[int] = None
    duplicate_of_number: Optional[str] = None
    original_complaint: Optional[OriginalComplaintSummary] = None
    predicted_category_name: Optional[str] = None
    category_confidence: Optional[float] = None
    predicted_priority: Optional[str] = None
    feedback: Optional[FeedbackResponse] = None