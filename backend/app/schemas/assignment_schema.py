from datetime import datetime
from pydantic import BaseModel, ConfigDict


class AssignmentCreate(BaseModel):
    complaint_id: int
    staff_id: int


class AssignmentResponse(BaseModel):
    id: int
    complaint_id: int
    staff_id: int
    assigned_by: int
    assignment_status: str
    assigned_at: datetime
    accepted_at: datetime | None
    completed_at: datetime | None

    model_config = ConfigDict(from_attributes=True)