from pydantic import BaseModel, Field


class EquipmentCreate(BaseModel):
    country_iso: str = Field(..., min_length=2, max_length=3)
    branch: str = Field(..., min_length=1, max_length=20)
    category: str = Field(..., min_length=1, max_length=50)
    name: str = Field(..., min_length=1, max_length=200)
    quantity: int | None = None
    specs: dict | None = None
    status: str = "active"


class EquipmentUpdate(BaseModel):
    country_iso: str | None = Field(default=None, min_length=2, max_length=3)
    branch: str | None = Field(default=None, min_length=1, max_length=20)
    category: str | None = Field(default=None, min_length=1, max_length=50)
    name: str | None = Field(default=None, min_length=1, max_length=200)
    quantity: int | None = None
    specs: dict | None = None
    status: str | None = None