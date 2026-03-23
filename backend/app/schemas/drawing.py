from datetime import datetime
from typing import Any
from uuid import UUID

from pydantic import BaseModel, Field


class DrawingCreate(BaseModel):
    drawing_type: str = Field(..., max_length=20)
    coordinates: Any  # list of [lat, lng] or {center, radius}
    label: str | None = Field(None, max_length=200)
    color: str = Field("#00ff41", max_length=20)
    stroke_width: int = Field(2, ge=1, le=20)
    fill_opacity: float = Field(0.15, ge=0.0, le=1.0)
    step_number: int | None = None


class DrawingResponse(BaseModel):
    id: UUID
    run_id: UUID
    drawing_type: str
    coordinates: Any
    label: str | None
    color: str
    stroke_width: int
    fill_opacity: float
    step_number: int | None
    created_at: datetime

    model_config = {"from_attributes": True}
