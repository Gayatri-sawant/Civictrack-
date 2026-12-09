from datetime import datetime
from typing import Optional

from pydantic import BaseModel, ConfigDict


class ComplaintHistoryResponse(BaseModel):

    id: int
    complaint_id: int
    old_status: Optional[str]
    new_status: str
    remarks: Optional[str]
    updated_by: int
    created_at: Optional[datetime]

    model_config = ConfigDict(from_attributes=True)