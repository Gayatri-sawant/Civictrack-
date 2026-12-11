from backend.app.models.user import (
    User,
    UserRole,
    VerificationStatus,
    StaffDesignation
)
from backend.app.models.department import Department
from backend.app.models.category import Category
from backend.app.models.complaint import (
    Complaint,
    ComplaintStatus,
    ComplaintPriority
)
from backend.app.models.complaint_image import ComplaintImage
from backend.app.models.assignment import Assignment, AssignmentStatus
from backend.app.models.complaint_history import ComplaintHistory
from backend.app.models.ml_prediction import MLPrediction
from backend.app.models.notifications import Notification
from backend.app.models.feedback import Feedback
from backend.app.models.email_otp import EmailOTP