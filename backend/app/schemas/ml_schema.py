from datetime import datetime
from typing import Optional

from pydantic import BaseModel, ConfigDict, Field

from backend.app.models.complaint import ComplaintPriority


class MLPreviewRequest(BaseModel):
    title: str = Field(min_length=5, max_length=200)
    description: str = Field(min_length=10)
    category_id: Optional[int] = None
    latitude: Optional[float] = Field(default=None, ge=-90, le=90)
    longitude: Optional[float] = Field(default=None, ge=-180, le=180)


class MLPreviewResponse(BaseModel):
    predicted_category_id: Optional[int]
    predicted_category_name: Optional[str]
    category_confidence: Optional[float]
    needs_manual_review: bool
    predicted_priority: ComplaintPriority
    priority_confidence: Optional[float]
    potential_duplicate_id: Optional[int]
    potential_duplicate_number: Optional[str]
    duplicate_similarity: Optional[float]
    distance_meters: Optional[float]
    model_version: str


class MLPredictionDetailResponse(BaseModel):
    id: int
    complaint_id: int
    predicted_category_id: Optional[int]
    predicted_category_name: Optional[str]
    predicted_priority: Optional[str]
    effective_priority: Optional[ComplaintPriority]
    is_priority_overridden: bool
    category_confidence: Optional[float]
    needs_manual_review: bool
    duplicate_complaint_id: Optional[int]
    duplicate_complaint_number: Optional[str]
    duplicate_similarity: Optional[float]
    model_version: Optional[str]
    created_at: Optional[datetime]

    model_config = ConfigDict(from_attributes=True)


class PriorityOverrideRequest(BaseModel):
    priority: ComplaintPriority
    remarks: str = Field(min_length=3, max_length=500)
