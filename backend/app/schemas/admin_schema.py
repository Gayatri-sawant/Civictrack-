from datetime import datetime
from typing import List, Optional

from pydantic import BaseModel

from backend.app.models.complaint import ComplaintPriority, ComplaintStatus
from backend.app.models.user import StaffDesignation, VerificationStatus


class UserApprovalRequest(BaseModel):
    verification_status: VerificationStatus


class StaffDesignationRequest(BaseModel):
    staff_designation: StaffDesignation


class LabelCountItem(BaseModel):
    label: str
    count: int


class MonthlyTrendItem(BaseModel):
    month: str
    submitted_count: int
    resolved_count: int


class DepartmentPerformanceItem(BaseModel):
    department_id: int
    department_name: str
    total_complaints: int
    resolved_complaints: int
    pending_complaints: int
    resolution_rate_percent: float
    avg_resolution_hours: Optional[float] = None


class AdminAnalyticsSummary(BaseModel):
    total_users: int
    total_citizens: int
    total_municipal_staff: int
    pending_approvals: int
    total_complaints: int
    submitted_complaints: int
    assigned_complaints: int
    in_progress_complaints: int
    resolved_complaints: int
    rejected_complaints: int
    reopened_complaints: int
    high_priority_complaints: int
    average_resolution_hours: Optional[float] = None


class AdminAnalyticsResponse(BaseModel):
    summary: AdminAnalyticsSummary
    complaints_by_status: List[LabelCountItem]
    complaints_by_category: List[LabelCountItem]
    complaints_by_department: List[LabelCountItem]
    complaints_by_priority: List[LabelCountItem]
    monthly_trends: List[MonthlyTrendItem]
    department_performance: List[DepartmentPerformanceItem]


class AdminComplaintItem(BaseModel):
    id: int
    complaint_number: str
    title: str
    citizen_id: int
    citizen_name: Optional[str] = None
    category_id: Optional[int] = None
    category_name: Optional[str] = None
    department_id: Optional[int] = None
    department_name: Optional[str] = None
    priority: ComplaintPriority
    status: ComplaintStatus
    duplicate_of_id: Optional[int] = None
    assigned_staff_name: Optional[str] = None
    created_at: Optional[datetime] = None
    resolved_at: Optional[datetime] = None