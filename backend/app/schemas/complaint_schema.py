from typing import Optional

from pydantic import (
    BaseModel,
    Field,
    ConfigDict,
    model_validator
)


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

    model_config = ConfigDict(from_attributes=True)