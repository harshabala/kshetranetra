"""Generic opposing commander cell with a schema-validated provider path."""
from __future__ import annotations

import json
from typing import Any

from pydantic import BaseModel, Field, ValidationError

from app.prompts import load_prompt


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
    """Use the configured provider first and retain a deterministic doctrinal fallback."""

    def __init__(self, adapter: Any | None = None):
        # ``None`` deliberately supports deterministic/offline execution in tests and
        # local installations. WargameMaster supplies the configured provider.
        self.adapter = adapter

    def plan(self, *, actor: str, objectives: list[str], ladder_level: int,
             allowed_domains: set[str] | None, prior_scene: dict | None, seed: str) -> RedPlan:
        domains = sorted(allowed_domains or {"diplomacy", "land"})
        if self.adapter is not None:
            plan = self._provider_plan(
                actor=actor, objectives=objectives, ladder_level=ladder_level,
                domains=domains, prior_scene=prior_scene, seed=seed,
            )
            if plan is not None:
                return plan
        return self._fallback(actor, objectives, ladder_level, domains, seed)

    def _provider_plan(self, *, actor: str, objectives: list[str], ladder_level: int,
                       domains: list[str], prior_scene: dict | None, seed: str) -> RedPlan | None:
        prompt = load_prompt(
            "cells/red_commander",
            actor=actor,
            objectives_json=json.dumps(objectives),
            ladder_level=ladder_level,
            allowed_domains_json=json.dumps(domains),
            prior_scene_json=json.dumps(prior_scene or {}),
            seed=seed,
        )
        for attempt in range(2):
            try:
                raw = self.adapter.complete(
                    messages=[{"role": "user", "content": prompt}],
                    system_prompt="Return only the requested Red commander plan JSON.",
                )
                plan = RedPlan.model_validate(raw)
                if plan.actor != actor or any(
                    coa.domain not in domains for coa in (plan.mlcoa, plan.mdcoa)
                ):
                    raise ValueError("Red plan actor or domains violate the current ladder")
                return plan
            except (ValidationError, ValueError, TypeError, KeyError, AttributeError, RuntimeError):
                if attempt == 0:
                    prompt = (
                        f"{prompt}\n\nYour prior response was invalid. Return schema-valid JSON only; "
                        f"actor must be {actor} and domains must be one of {json.dumps(domains)}."
                    )
        return None

    @staticmethod
    def _fallback(actor: str, objectives: list[str], ladder_level: int,
                  domains: list[str], seed: str) -> RedPlan:
        primary, secondary = domains[0], domains[-1]
        objective = objectives[0] if objectives else "preserve operational freedom"
        return RedPlan(actor=actor, mlcoa=CourseOfAction(domain=primary, risk="medium",
            summary=f"Use {primary} pressure to {objective}."),
            mdcoa=CourseOfAction(domain=secondary, risk="high",
            summary=f"Prepare a bounded {secondary} response if challenged."),
            rationale=f"Rule-based fallback at ladder rung {ladder_level}; deterministic seed {seed[-12:]}."
        )
