from typing import Optional

from pydantic import BaseModel, Field

from backend.app.models.complaint import ComplaintStatus


class ComplaintStatusUpdateRequest(BaseModel):
    new_status: ComplaintStatus
    remarks: Optional[str] = Field(default=None, max_length=1000)


class ComplaintActionRemarksRequest(BaseModel):
    remarks: str = Field(min_length=3, max_length=1000)
