"""Generic opposing commander cell with a deterministic fallback."""
from __future__ import annotations

from pydantic import BaseModel, Field


class CourseOfAction(BaseModel):
    summary: str = Field(min_length=1)
    domain: str = Field(min_length=1)
    risk: str = "medium"


class RedPlan(BaseModel):
    actor: str
    mlcoa: CourseOfAction
    mdcoa: CourseOfAction
    rationale: str


class RedCell:
    """Produces schema-valid plans even when a model provider is unavailable."""
    def plan(self, *, actor: str, objectives: list[str], ladder_level: int,
             allowed_domains: set[str] | None, prior_scene: dict | None, seed: str) -> RedPlan:
        domains = sorted(allowed_domains or {"diplomacy", "land"})
        primary, secondary = domains[0], domains[-1]
        objective = objectives[0] if objectives else "preserve operational freedom"
        return RedPlan(actor=actor, mlcoa=CourseOfAction(domain=primary, risk="medium",
            summary=f"Use {primary} pressure to {objective}."),
            mdcoa=CourseOfAction(domain=secondary, risk="high",
            summary=f"Prepare a bounded {secondary} response if challenged."),
            rationale=f"Rule-based fallback at ladder rung {ladder_level}; deterministic seed {seed[-12:]}.")
