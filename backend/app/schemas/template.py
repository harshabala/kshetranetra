from datetime import datetime
from uuid import UUID

from typing import Annotated

from pydantic import BaseModel, ConfigDict, Field

TemplateTag = Annotated[str, Field(min_length=1, max_length=40)]


class TemplateCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=200)
    description: str | None = Field(default=None, max_length=2000)
    prompt_text: str = Field(..., min_length=1, max_length=10000)
    time_resolution: str = Field(default="day", max_length=20)
    tags: list[TemplateTag] = Field(default_factory=list, max_length=20)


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
