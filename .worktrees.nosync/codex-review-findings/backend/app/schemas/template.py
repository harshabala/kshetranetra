from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, ConfigDict


class TemplateCreate(BaseModel):
    name: str
    description: str | None = None
    prompt_text: str
    time_resolution: str = "day"
    tags: list[str] = []


class TemplateResponse(BaseModel):
    id: UUID
    name: str
    description: str | None = None
    prompt_text: str
    time_resolution: str
    tags: list[str]
    is_builtin: bool
    use_count: int
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)
