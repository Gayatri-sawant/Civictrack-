from pydantic import BaseModel, Field

from backend.app.models.user import VerificationStatus, StaffDesignation


class UserApprovalRequest(BaseModel):
    verification_status: VerificationStatus


class StaffDesignationRequest(BaseModel):
    staff_designation: StaffDesignation