from pydantic import BaseModel, Field


class SanctionRegimeCreate(BaseModel):
    target_country: str = Field(..., min_length=2, max_length=3)
    imposing_bodies: list[dict] = Field(default_factory=list)
    impact_assessment: dict = Field(default_factory=dict)
    evasion_methods: list[str] = Field(default_factory=list)
    enforcement_gaps: list[str] = Field(default_factory=list)


class SanctionRegimeUpdate(BaseModel):
    imposing_bodies: list[dict] | None = None
    impact_assessment: dict | None = None
    evasion_methods: list[str] | None = None
    enforcement_gaps: list[str] | None = None
    status: str | None = None