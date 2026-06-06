from pydantic import BaseModel, Field


class MilitaryBaseCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=255)
    country_code: str = Field(..., min_length=2, max_length=3)
    lat: float
    lng: float
    type: str = Field(..., min_length=1, max_length=50)
    branch: str = Field(..., min_length=1, max_length=50)
    status: str = "active"
    capacity: int | None = None
    strategic_role: str | None = None


class MilitaryBaseUpdate(BaseModel):
    country_code: str | None = Field(default=None, min_length=2, max_length=3)
    lat: float | None = None
    lng: float | None = None
    type: str | None = Field(default=None, min_length=1, max_length=50)
    branch: str | None = Field(default=None, min_length=1, max_length=50)
    status: str | None = None
    capacity: int | None = None
    strategic_role: str | None = None