"""Deterministic, bounded inputs that constrain White-cell narration."""

from __future__ import annotations

import hashlib
from pydantic import BaseModel, Field

from app.schemas.wargame import ForceStatus, Scene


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


def apply_binding_adjudication(
    scene: Scene,
    adjudication: BindingAdjudication,
    *,
    player_side: str,
) -> Scene:
    """Apply the White cell's deterministic result after generation.

    The model may describe the turn, but it is not allowed to choose whether the
    operation succeeded.  This deliberately happens *after* parsing the White
    response: a schema-valid but mechanically contradictory response must be as
    harmless as a malformed response.  It is only used for curated multi-cell
    sessions, leaving legacy replay data untouched.
    """
    # `success_probability` is the rounded, persisted source of truth.  Do not
    # recompute it from raw modifiers here; replay must use the exact value that
    # was supplied to White.
    succeeded = adjudication.success_probability >= 0.5
    magnitude = max(1, round(abs(adjudication.success_probability - 0.5) * 20))
    score_delta = magnitude if succeeded else -magnitude
    readiness_delta = round(max(0.01, magnitude / 100), 3)
    player_key = next(
        (key for key in scene.forces_status if key.upper() == player_side.upper()),
        None,
    )

    forces: dict[str, ForceStatus] = {}
    for actor, status in scene.forces_status.items():
        direction = 1 if actor == player_key else -1
        if not succeeded:
            direction *= -1
        readiness = max(0.0, min(1.0, status.readiness + direction * readiness_delta))
        forces[actor] = status.model_copy(update={"readiness": round(readiness, 3)})

    # A White response is never an authority for ending a curated game.  It may
    # narrate the bounded operational result, but terminal state is derived
    # later by ``evaluate_forced_outcome`` in the shared mechanics pipeline.
    # Clearing even a same-direction victory/defeat is important: otherwise a
    # cooperative model could bypass the forced-outcome checks just as easily
    # as a contradictory one.
    terminal_claimed = scene.outcome is not None
    contradictory = terminal_claimed or (scene.score_delta > 0) != (score_delta > 0)
    situation = scene.situation
    outcome = None
    if contradictory:
        result = "achieved" if succeeded else "did not achieve"
        situation = (
            "Deterministic adjudication superseded a White-cell outcome or "
            f"score claim. The player's bounded operation {result} its objective "
            f"(seeded success probability {adjudication.success_probability:.3f})."
        )

    return scene.model_copy(update={
        "forces_status": forces,
        "score_delta": score_delta,
        "outcome": outcome,
        "situation": situation,
    })
