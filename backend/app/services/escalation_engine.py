"""Data-driven escalation ladder validation shared by curated scenario packs."""

from __future__ import annotations

from dataclasses import dataclass
from typing import Any, Mapping


class EscalationMovementError(ValueError):
    """Raised when a proposed ladder transition is not authored as legal."""


@dataclass(frozen=True)
class EscalationMovement:
    previous_level: int
    current_level: int
    signals: tuple[str, ...]
    off_ramps: tuple[str, ...]


def legacy_escalation_ladder() -> dict[str, Any]:
    """Return the permissive 1--10 ladder used by persisted v1 sessions."""
    return {
        "rungs": [
            {"level": level, "id": f"legacy-{level}", "signals": [], "off_ramps": []}
            for level in range(1, 11)
        ],
        # Older sessions never authored transition constraints; retain their behavior.
        "legal_transitions": {str(level): list(range(1, 11)) for level in range(1, 11)},
        "nuclear_threshold": 7,
    }


def ladder_for_scenario(scenario_config: Mapping[str, Any] | None) -> Mapping[str, Any]:
    """Use an authored overlay when present, otherwise preserve the v1 ladder."""
    if scenario_config:
        overlay = scenario_config.get("escalation_overlay") or scenario_config.get("escalation_ladder")
        if isinstance(overlay, Mapping):
            return overlay
    return legacy_escalation_ladder()


def nuclear_threshold_for(ladder: Mapping[str, Any] | None) -> int:
    """Read the nuclear gate from data rather than a scenario-specific constant."""
    configured = (ladder or {}).get("nuclear_threshold")
    if isinstance(configured, int) and configured > 0:
        return configured
    return 7


def allowed_domains_for_level(
    level: int,
    ladder: Mapping[str, Any],
) -> set[str] | None:
    """Return a rung's normalized domain boundary, if the ladder authors one.

    ``None`` deliberately preserves legacy ladders and in-progress non-curated
    configs that have no per-rung boundary. Curated pack metadata validates
    every rung has a non-empty boundary before it can be published.
    """
    rung = next(
        (
            item
            for item in ladder.get("rungs", [])
            if isinstance(item, Mapping) and item.get("level") == level
        ),
        None,
    )
    if not isinstance(rung, Mapping) or "allowed_domains" not in rung:
        return None
    domains = rung["allowed_domains"]
    if not isinstance(domains, list):
        return None
    return {str(domain).strip().lower() for domain in domains if str(domain).strip()}


def validate_ladder_movement(
    previous_level: int,
    proposed_level: int,
    ladder: Mapping[str, Any],
) -> EscalationMovement:
    """Validate an authored transition and return its player-visible signals."""
    rungs = {
        rung.get("level"): rung
        for rung in ladder.get("rungs", [])
        if isinstance(rung, Mapping) and isinstance(rung.get("level"), int)
    }
    if previous_level not in rungs or proposed_level not in rungs:
        raise EscalationMovementError("Escalation level is not defined by this ladder")

    transitions = ladder.get("legal_transitions", {})
    allowed = transitions.get(str(previous_level), transitions.get(previous_level, []))
    if proposed_level not in allowed:
        raise EscalationMovementError(
            f"Movement from rung {previous_level} to {proposed_level} is not legal"
        )

    rung = rungs[proposed_level]
    return EscalationMovement(
        previous_level=previous_level,
        current_level=proposed_level,
        signals=tuple(str(signal) for signal in rung.get("signals", [])),
        off_ramps=tuple(str(off_ramp) for off_ramp in rung.get("off_ramps", [])),
    )
