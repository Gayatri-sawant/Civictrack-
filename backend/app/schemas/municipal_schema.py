from datetime import datetime
from typing import List, Optional

from pydantic import BaseModel, ConfigDict, Field

from backend.app.models.assignment import AssignmentStatus
from backend.app.models.complaint import ComplaintPriority, ComplaintStatus
from backend.app.schemas.complaint_history_schema import ComplaintHistoryResponse


class DepartmentDashboardResponse(BaseModel):
    department_id: int
    department_name: str
    total_complaints: int
    unassigned_complaints: int
    assigned_complaints: int
    in_progress_complaints: int
    resolved_complaints: int
    rejected_complaints: int
    reopened_complaints: int
    active_assignments: int
    eligible_staff_count: int


class StaffDashboardResponse(BaseModel):
    staff_id: int
    department_id: int
    department_name: str
    total_assignments: int
    pending_acceptance: int
    accepted_assignments: int
    in_progress_complaints: int
    completed_assignments: int
    unread_notifications: int


class EligibleStaffResponse(BaseModel):
    id: int
    full_name: str
    email: str
    phone: Optional[str]
    department_id: Optional[int]
    active_assignments_count: int

    model_config = ConfigDict(from_attributes=True)


class DepartmentComplaintItem(BaseModel):
    id: int
    complaint_number: str
    title: str
    description: str
    category_id: Optional[int]
    category_name: Optional[str]
    priority: ComplaintPriority
    status: ComplaintStatus
    address: Optional[str]
    latitude: Optional[float]
    longitude: Optional[float]
    citizen_id: int
    citizen_name: Optional[str]
    duplicate_of_id: Optional[int]
    created_at: Optional[datetime]
    updated_at: Optional[datetime]
    resolved_at: Optional[datetime]
    active_assignment_id: Optional[int] = None
    assigned_staff_id: Optional[int] = None
    assigned_staff_name: Optional[str] = None
    assignment_status: Optional[AssignmentStatus] = None


class AssignmentDetailItem(BaseModel):
    id: int
    complaint_id: int
    complaint_number: str
    complaint_title: str
    complaint_description: str
    complaint_status: ComplaintStatus
    complaint_priority: ComplaintPriority
    category_name: Optional[str]
    address: Optional[str]
    latitude: Optional[float]
    longitude: Optional[float]
    citizen_name: Optional[str]
    staff_id: int
    staff_name: str
    assigned_by: int
    assigned_by_name: str
    assignment_status: AssignmentStatus
    assigned_at: Optional[datetime]
    accepted_at: Optional[datetime]
    completed_at: Optional[datetime]


class ComplaintProgressDetailResponse(BaseModel):
    complaint: DepartmentComplaintItem
    history: List[ComplaintHistoryResponse]


class StaffWorkActionRequest(BaseModel):
    remarks: str = Field(min_length=3, max_length=1000)


class StaffOptionalRemarksRequest(BaseModel):
    remarks: Optional[str] = Field(default=None, max_length=1000)
