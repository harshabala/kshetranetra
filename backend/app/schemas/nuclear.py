from pydantic import BaseModel, Field


class NuclearArsenalCreate(BaseModel):
    country: str = Field(..., min_length=2, max_length=3)
    total_warheads: int = Field(0, ge=0)
    deployed: int = Field(0, ge=0)
    doctrine: str = ""
    delivery_systems_modernization: float = Field(0.0, ge=0.0, le=1.0)
    triad: dict = Field(default_factory=lambda: {"land": {}, "sea": {}, "air": {}})


class NuclearArsenalUpdate(BaseModel):
    total_warheads: int | None = Field(default=None, ge=0)
    deployed: int | None = Field(default=None, ge=0)
    doctrine: str | None = None
    delivery_systems_modernization: float | None = Field(default=None, ge=0.0, le=1.0)
    triad: dict | None = None