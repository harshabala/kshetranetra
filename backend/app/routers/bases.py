"""Military bases router — serves naval and air base locations from seed JSON."""

from __future__ import annotations

import json
import os
from typing import Optional

from fastapi import APIRouter, Query
from pydantic import BaseModel

router = APIRouter(tags=["bases"])

# ── Load seed data at module import time ─────────────────────────────

_SEED_DIR = os.path.join(os.path.dirname(__file__), "..", "seed")

_naval_bases: list[dict] = []
_air_bases: list[dict] = []

_naval_path = os.path.join(_SEED_DIR, "naval_bases.json")
_air_path = os.path.join(_SEED_DIR, "air_bases.json")

if os.path.exists(_naval_path):
    with open(_naval_path, "r") as f:
        _naval_bases = json.load(f)

if os.path.exists(_air_path):
    with open(_air_path, "r") as f:
        _air_bases = json.load(f)


# ── Response schema ──────────────────────────────────────────────────

class MilitaryBaseResponse(BaseModel):
    id: str
    name: str
    lat: float
    lng: float
    country: str
    base_type: str
    capacity: int


def _normalize(raw: dict) -> MilitaryBaseResponse:
    """Convert seed JSON entry into a flat response model."""
    return MilitaryBaseResponse(
        id=raw["id"],
        name=raw["name"],
        lat=raw["coordinates"]["lat"],
        lng=raw["coordinates"]["lng"],
        country=raw["country"],
        base_type=raw["type"],
        capacity=raw.get("capacity", 0),
    )


# ── Endpoint ─────────────────────────────────────────────────────────

@router.get("/bases", response_model=list[MilitaryBaseResponse])
def list_bases(
    type: Optional[str] = Query("all", description="Filter: naval, air, or all"),
    country: Optional[str] = Query(None, description="Filter by ISO country code"),
) -> list[MilitaryBaseResponse]:
    """Return military bases, optionally filtered by type and/or country."""
    results: list[dict] = []

    if type in ("naval", "all", None):
        results.extend(_naval_bases)
    if type in ("air", "all", None):
        results.extend(_air_bases)

    if country:
        country_upper = country.upper()
        results = [b for b in results if b["country"].upper() == country_upper]

    return [_normalize(b) for b in results]
