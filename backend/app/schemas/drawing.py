from datetime import datetime
from typing import Any
from uuid import UUID

from pydantic import BaseModel, Field, model_validator


class DrawingCreate(BaseModel):
    drawing_type: str = Field(..., max_length=20)
    coordinates: list[list[float]] | list[list[list[float]]] | dict = Field(
        ...,
        description="List of [lat, lng] points, or nested polygon, or {center: [lat,lng], radius: number}",
    )
    label: str | None = Field(None, max_length=200)
    color: str = Field("#00ff41", max_length=20)
    stroke_width: int = Field(2, ge=1, le=20)
    fill_opacity: float = Field(0.15, ge=0.0, le=1.0)
    step_number: int | None = None

    @model_validator(mode="after")
    def validate_coords(self):
        if self.drawing_type in ("polygon", "polyline"):
            coords = self.coordinates
            min_points = 3 if self.drawing_type == "polygon" else 2
            if not isinstance(coords, list) or len(coords) < min_points:
                raise ValueError(f"{self.drawing_type} requires at least {min_points} points")
            for point in coords:
                if not isinstance(point, list) or len(point) != 2:
                    raise ValueError("Each point must be [lat, lng]")
                lat, lng = point
                if not (-90 <= lat <= 90 and -180 <= lng <= 180):
                    raise ValueError("Lat must be -90 to 90, lng -180 to 180")
        elif self.drawing_type == "circle":
            if not isinstance(self.coordinates, dict):
                raise ValueError("Circle requires {center: [lat, lng], radius: number}")
            center = self.coordinates.get("center")
            radius = self.coordinates.get("radius")
            if not center or radius is None:
                raise ValueError("Circle requires center and radius")
            if not isinstance(center, list) or len(center) != 2:
                raise ValueError("Center must be [lat, lng]")
            lat, lng = center
            if not (-90 <= lat <= 90 and -180 <= lng <= 180):
                raise ValueError("Lat must be -90 to 90, lng -180 to 180")
            if not (0 < radius <= 1000):
                raise ValueError("Radius must be 1-1000 km")
        return self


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
