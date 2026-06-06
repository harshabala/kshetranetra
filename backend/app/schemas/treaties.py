from pydantic import BaseModel, Field


class TreatyCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=255)
    type: str = Field(..., min_length=1, max_length=100)
    signatories: list[str] | int = Field(default_factory=list)
    status: str = "active"
    description: str | None = None
    integrity_score: float | None = None
    key_nodes: list[str] | None = None
    last_major_breach: str | None = None


class TreatyUpdate(BaseModel):
    type: str | None = Field(default=None, min_length=1, max_length=100)
    signatories: list[str] | int | None = None
    status: str | None = None
    description: str | None = None
    integrity_score: float | None = None
    key_nodes: list[str] | None = None
    last_major_breach: str | None = None