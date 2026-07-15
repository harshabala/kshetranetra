"""Deterministic, bounded inputs that constrain White-cell narration."""

from __future__ import annotations

import hashlib
from pydantic import BaseModel, Field


class BindingAdjudication(BaseModel):
    force_modifier: float = Field(ge=-1, le=1)
    terrain_modifier: float = Field(ge=-1, le=1)
    logistics_modifier: float = Field(ge=-1, le=1)
    doctrine_modifier: float = Field(ge=-1, le=1)
    roll: float = Field(ge=-1, le=1)
    success_probability: float = Field(ge=0, le=1)
    rationale: list[str] = Field(default_factory=list)


def _clamp(value: float, low: float = -1, high: float = 1) -> float:
    return max(low, min(high, value))


def compute_binding_adjudication(*, seed: str, force_ratio: float = 1.0,
                                terrain: str = "", logistics: float = 0.5,
                                doctrine: float = 0.5) -> BindingAdjudication:
    """Return replayable mechanics; callers may narrate but cannot replace them."""
    force = _clamp((force_ratio - 1.0) / 1.5)
    terrain_value = {"mountain": -0.25, "urban": -0.1, "desert": 0.05, "maritime": 0.0}.get(terrain.lower(), 0.0)
    logistics_value = _clamp((logistics - 0.5) * 1.2)
    doctrine_value = _clamp((doctrine - 0.5) * 1.0)
    raw = int.from_bytes(hashlib.sha256(seed.encode()).digest()[:4], "big")
    roll = round((raw / 0xFFFFFFFF) * 2 - 1, 3)
    probability = round(max(0.05, min(0.95, 0.5 + (force + terrain_value + logistics_value + doctrine_value + roll * .25) / 4)), 3)
    return BindingAdjudication(force_modifier=round(force, 3), terrain_modifier=terrain_value,
        logistics_modifier=round(logistics_value, 3), doctrine_modifier=round(doctrine_value, 3),
        roll=roll, success_probability=probability,
        rationale=["force balance", "terrain", "logistics", "doctrine", "seeded bounded roll"])
