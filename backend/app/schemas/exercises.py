from pydantic import BaseModel, Field


class MilitaryExerciseCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=255)
    type: str = Field(..., min_length=1, max_length=100)
    participants: list[str] = Field(default_factory=list)
    location: str | None = None
    start_date: str | None = None
    status: str = "planned"
    description: str | None = None
    objectives: list[str] = Field(default_factory=list)


class MilitaryExerciseUpdate(BaseModel):
    type: str | None = Field(default=None, min_length=1, max_length=100)
    participants: list[str] | None = None
    location: str | None = None
    start_date: str | None = None
    status: str | None = None
    description: str | None = None
    objectives: list[str] | None = None