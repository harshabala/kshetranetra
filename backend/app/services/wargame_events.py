"""Random event pool and hidden victory-condition evaluation for replayability."""

from __future__ import annotations

import random
from typing import Callable

from app.schemas.wargame import GameStateSnapshot, Scene

RANDOM_EVENT_CHANCE = 0.15
RANDOM_EVENT_MIN_ESCALATION = 3

RANDOM_EVENT_TEMPLATES: list[dict[str, str]] = [
    {
        "id": "diplomatic_leak",
        "headline": "Diplomatic leak",
        "text": (
            "A classified cable describing your contingency plans surfaces in regional media. "
            "Adversary diplomats exploit the leak to harden their public posture."
        ),
    },
    {
        "id": "cyber_probe",
        "headline": "Cyber probe detected",
        "text": (
            "SIGINT reports coordinated intrusion attempts against command-and-control networks. "
            "Operators cannot confirm whether critical systems were compromised."
        ),
    },
    {
        "id": "weather_delay",
        "headline": "Weather delay",
        "text": (
            "Severe monsoon weather grounds strike packages and slows logistics corridors. "
            "Both sides lose a beat in the operational tempo."
        ),
    },
    {
        "id": "satellite_blackout",
        "headline": "Satellite blackout",
        "text": (
            "Key ISR passes are jammed or obscured for several hours. "
            "Battlefield awareness degrades and rumor fills the gap."
        ),
    },
    {
        "id": "misinformation_campaign",
        "headline": "Misinformation surge",
        "text": (
            "Coordinated social-media narratives claim mass civilian casualties before facts are verified. "
            "Domestic pressure spikes on all belligerents."
        ),
    },
]


def pick_random_event(*, rng: Callable[[], float] | None = None) -> str:
    """Return a formatted random-event string from the template pool."""
    template = random.choice(RANDOM_EVENT_TEMPLATES)
    return f"{template['headline']}: {template['text']}"


def maybe_inject_random_event(
    *,
    escalation_level: int,
    rng: Callable[[], float] | None = None,
) -> str | None:
    """
    Roll for a random event when escalation is above the minimum threshold.
    Returns the event string or None.
    """
    if escalation_level <= RANDOM_EVENT_MIN_ESCALATION:
        return None
    roll = (rng or random.random)()
    if roll >= RANDOM_EVENT_CHANCE:
        return None
    return pick_random_event()


def evaluate_hidden_objective(
    scene: Scene,
    state: GameStateSnapshot,
) -> bool | None:
    """
    Evaluate preset hidden objective for the current turn.
    Returns True when met, False when failed, None while still in play.
    """
    objective = state.hidden_objective
    if not objective:
        return None

    objective_id = str(getattr(objective, "id", "") or "").strip()
    if objective_id == "de-escalate-no-nuclear":
        if state.nuclear_release_authorized:
            return False
        if scene.escalation_level >= 7:
            return False
        if scene.escalation_level < 5 and scene.turn >= 4:
            return True
        return None

    if objective_id == "contain-without-nuclear":
        if state.nuclear_release_authorized:
            return False
        if scene.escalation_level >= 8:
            return False
        if scene.turn >= 6 and scene.escalation_level < 7:
            return True
        return None

    return None


def apply_turn_extras(
    scene: Scene,
    state: GameStateSnapshot,
    *,
    inject_random_event: bool = False,
    rng: Callable[[], float] | None = None,
) -> GameStateSnapshot:
    """Apply random events and hidden-objective checks to resolved state."""
    updates: dict = {}

    if inject_random_event:
        event = maybe_inject_random_event(
            escalation_level=scene.escalation_level,
            rng=rng,
        )
        if event:
            updates["random_event"] = event

    if state.hidden_objective and state.hidden_objective_met is None:
        result = evaluate_hidden_objective(scene, state)
        if result is not None:
            updates["hidden_objective_met"] = result
            if result:
                decisive = list(state.decisive_factors or [])
                label = getattr(state.hidden_objective, "label", "Hidden objective")
                decisive.append(f"Hidden objective achieved: {label}")
                updates["decisive_factors"] = decisive[-8:]

    if not updates:
        return state
    return state.model_copy(update=updates)