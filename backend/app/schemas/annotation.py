from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, Field


class AnnotationCreate(BaseModel):
    latitude: float = Field(..., alias="lat")
    longitude: float = Field(..., alias="lng")
    title: str = Field(..., max_length=200)
    content: str
    annotation_type: str = Field("note", alias="type", max_length=50)
    color: str = Field("#00ff41", max_length=20)
    icon: str = Field("pin", max_length=50)
    step_number: int | None = None

    model_config = {"populate_by_name": True}


class AnnotationResponse(BaseModel):
    id: UUID
    run_id: UUID
    latitude: float
    longitude: float
    title: str
    content: str
    annotation_type: str
    color: str
    icon: str
    step_number: int | None
    created_at: datetime

    model_config = {"from_attributes": True}
