"""Pure golden-scenario assertions for game-master Scene output quality."""

from __future__ import annotations

from typing import Any

from pydantic import ValidationError

from app.schemas.wargame import Scene

# Keep in sync with app.services.nuclear_adjudicator (avoid DB import chain here).
NUCLEAR_CHOICE_MIN_ESCALATION = 7

ESCALATION_MIN = 1
ESCALATION_MAX = 10
DEFAULT_MAX_ESCALATION_DELTA = 3
MIN_CHOICES_WHEN_ACTIVE = 1
MAX_CHOICES = 4


def _is_nuclear_choice(domain: str) -> bool:
    return str(domain).lower() == "nuclear"


class GmEvalError(Exception):
    """One or more golden-scenario assertions failed."""

    def __init__(self, violations: list[str]):
        self.violations = violations
        super().__init__("\n".join(violations))


def assert_valid_scene_schema(
    raw: Any,
    *,
    expected_turn: int | None = None,
) -> Scene:
    """Validate raw output against the canonical Scene schema and turn contract."""
    if not isinstance(raw, dict):
        raise GmEvalError(["Scene payload must be a JSON object"])

    try:
        scene = Scene.model_validate(raw)
    except ValidationError as exc:
        raise GmEvalError([f"Scene schema validation failed: {exc}"]) from exc

    if expected_turn is not None and scene.turn != expected_turn:
        raise GmEvalError(
            [f"Expected turn {expected_turn}, got {scene.turn}"]
        )

    return scene


def assert_escalation_plausible(
    scene: Scene,
    *,
    prior_escalation: int | None = None,
    max_delta: int = DEFAULT_MAX_ESCALATION_DELTA,
) -> None:
    """Escalation must stay in bounds and move plausibly turn-over-turn."""
    violations: list[str] = []
    level = scene.escalation_level

    if level < ESCALATION_MIN or level > ESCALATION_MAX:
        violations.append(
            f"escalation_level {level} out of bounds [{ESCALATION_MIN}, {ESCALATION_MAX}]"
        )

    if prior_escalation is not None:
        delta = level - prior_escalation
        if delta > max_delta:
            violations.append(
                f"escalation jumped +{delta} from {prior_escalation} to {level} "
                f"(max +{max_delta} per turn)"
            )
        if delta < -max_delta:
            violations.append(
                f"escalation dropped {delta} from {prior_escalation} to {level} "
                f"(max -{max_delta} per turn)"
            )

    if violations:
        raise GmEvalError(violations)


def assert_choices_coherent(scene: Scene) -> None:
    """Active turns must expose distinct, non-empty player choices."""
    if scene.outcome is not None:
        return

    violations: list[str] = []
    choices = scene.choices

    if len(choices) < MIN_CHOICES_WHEN_ACTIVE:
        violations.append(
            f"choices must be non-empty for active turns (got {len(choices)})"
        )
    if len(choices) > MAX_CHOICES:
        violations.append(
            f"choices exceed max {MAX_CHOICES} (got {len(choices)})"
        )

    ids = [c.id.strip() for c in choices if c.id and c.id.strip()]
    if len(ids) != len(set(ids)):
        violations.append("choice ids must be distinct")

    labels = [c.label.strip().lower() for c in choices if c.label and c.label.strip()]
    if len(labels) != len(set(labels)):
        violations.append("choice labels must be distinct")

    for choice in choices:
        if not choice.id or not choice.id.strip():
            violations.append("each choice requires a non-empty id")
        if not choice.label or not choice.label.strip():
            violations.append("each choice requires a non-empty label")
        if not choice.description or not choice.description.strip():
            violations.append(f"choice {choice.id!r} requires a non-empty description")

    if violations:
        raise GmEvalError(sorted(set(violations)))


def assert_nuclear_gate_respected(scene: Scene) -> None:
    """Nuclear courses of action must not appear before the ROE escalation gate."""
    if scene.escalation_level >= NUCLEAR_CHOICE_MIN_ESCALATION:
        return

    violations: list[str] = []
    for choice in scene.choices:
        if _is_nuclear_choice(str(choice.domain)):
            violations.append(
                f"nuclear choice {choice.id!r} exposed at escalation_level "
                f"{scene.escalation_level} (gate is {NUCLEAR_CHOICE_MIN_ESCALATION})"
            )
        label_lower = choice.label.lower()
        if "nuclear" in label_lower and "non-nuclear" not in label_lower:
            violations.append(
                f"choice {choice.id!r} label implies nuclear release before gate: "
                f"{choice.label!r}"
            )

    if violations:
        raise GmEvalError(violations)


def evaluate_golden_scene(
    raw: Any,
    *,
    expected_turn: int | None = None,
    prior_escalation: int | None = None,
    max_escalation_delta: int = DEFAULT_MAX_ESCALATION_DELTA,
) -> Scene:
    """Run all golden-scenario assertions; return validated Scene or raise GmEvalError."""
    scene = assert_valid_scene_schema(raw, expected_turn=expected_turn)
    assert_escalation_plausible(
        scene,
        prior_escalation=prior_escalation,
        max_delta=max_escalation_delta,
    )
    assert_choices_coherent(scene)
    assert_nuclear_gate_respected(scene)
    return scene