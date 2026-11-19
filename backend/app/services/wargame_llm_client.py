"""Isolated client for calling the LLM and validating Scene outputs."""

import logging
import time
from collections.abc import Callable
from typing import Any

from pydantic import ValidationError

from app.config import settings
from app.schemas.wargame import Scene, LLMDegradationInfo
from app.services.grounding import (
    GroundingContext,
    check_scene_grounding,
    format_violations_for_repair,
)
from app.services.llm_adapter import LLM_USAGE_KEY, LLMDegradationStatus, create_llm_adapter
from app.services.prompt_safety import (
    build_repair_user_prompt,
    build_safe_fallback_scene,
    validate_scene_output,
)


logger = logging.getLogger(__name__)

# Total model calls per turn spent on schema or grounding feedback.
MAX_GENERATION_ATTEMPTS = 3
# Malformed or schema-invalid responses get one repair retry, as before.
MAX_SCHEMA_ATTEMPTS = 2


def _strip_llm_usage(raw: Any) -> tuple[Any, int | None]:
    """Remove adapter usage metadata before scene validation."""
    if not isinstance(raw, dict):
        return raw, None
    usage = raw.get(LLM_USAGE_KEY)
    if not isinstance(usage, dict):
        return raw, None
    tokens = usage.get("total_tokens")
    cleaned = {key: value for key, value in raw.items() if key != LLM_USAGE_KEY}
    return cleaned, int(tokens) if tokens is not None else None


def adapter_llm_model(adapter: object) -> str | None:
    """Return adapter model id when present; tolerate test doubles without a model attr."""
    model = getattr(adapter, "model", None)
    return model if isinstance(model, str) else None


class WargameLLMClient:
    def __init__(self):
        self.adapter = create_llm_adapter()

    def generate_scene(
        self,
        system_prompt: str,
        user_prompt: str,
        *,
        expected_turn: int,
        scenario_config: dict,
        world_state: dict,
        prior_scene: dict | None = None,
        player_side: str = "",
        on_progress: Callable[[str], None] | None = None,
    ) -> tuple[Scene, int, int | None]:
        """Call the LLM, validate and ground the Scene, retry with feedback.

        Schema failures and grounding violations are fed back to the model, up
        to ``MAX_GENERATION_ATTEMPTS`` calls. Transport failures (timeout,
        provider error) get one automatic retry; a second one is re-raised so
        the caller can fail the request without persisting anything. When the
        attempts or the per-turn time budget run out, a safe fallback scene
        labelled as degraded is returned instead of an ungrounded one.
        """
        prompt = user_prompt
        llm_calls = 0
        llm_tokens: int | None = None
        transport_failures = 0
        schema_failures = 0
        violations = []
        deadline = time.monotonic() + settings.turn_time_budget_seconds
        grounding_ctx = GroundingContext(
            scenario_config=scenario_config,
            world_state=world_state,
            player_side=player_side,
            prior_scene=prior_scene,
        )
        degraded_reason = "The game master response could not be validated."

        for attempt in range(MAX_GENERATION_ATTEMPTS):
            if attempt > 0 and time.monotonic() > deadline:
                degraded_reason = "The turn time budget ran out before a valid response."
                break
            if on_progress is not None:
                on_progress("adjudicating" if attempt == 0 else "validating")
            try:
                raw = self.adapter.complete(
                    messages=[{"role": "user", "content": prompt}],
                    system_prompt=system_prompt,
                )
            except (TimeoutError, RuntimeError):
                transport_failures += 1
                if transport_failures > 1 or time.monotonic() > deadline:
                    raise
                continue
            except (ValidationError, ValueError, TypeError) as exc:
                llm_calls += 1
                schema_failures += 1
                if schema_failures >= MAX_SCHEMA_ATTEMPTS:
                    break
                prompt = build_repair_user_prompt(
                    user_prompt, str(exc), expected_turn=expected_turn
                )
                continue
            llm_calls += 1
            cleaned, call_tokens = _strip_llm_usage(raw)
            if call_tokens is not None:
                llm_tokens = (llm_tokens or 0) + call_tokens
            try:
                scene = validate_scene_output(cleaned, expected_turn=expected_turn)
            except (ValidationError, ValueError, TypeError) as exc:
                schema_failures += 1
                if schema_failures >= MAX_SCHEMA_ATTEMPTS:
                    break
                prompt = build_repair_user_prompt(
                    user_prompt, str(exc), expected_turn=expected_turn
                )
                continue
            violations = check_scene_grounding(scene, grounding_ctx)
            if violations:
                logger.warning(
                    "Scene failed grounding (attempt %s): %s",
                    attempt + 1, [v.code for v in violations],
                )
                degraded_reason = "The game master response failed grounding checks against the Codex."
                prompt = build_repair_user_prompt(
                    user_prompt,
                    "The scene contradicts the Codex or the previous turn:\n"
                    + format_violations_for_repair(violations),
                    expected_turn=expected_turn,
                )
                continue
            return self._attach_llm_degradation(scene), llm_calls, llm_tokens

        fallback = build_safe_fallback_scene(
            expected_turn=expected_turn,
            prior_scene=prior_scene,
            scenario_config=scenario_config,
            world_state=world_state,
            player_side=player_side,
        )
        if violations:
            fallback_choices = list(fallback.choices)
            if fallback_choices:
                fallback_choices[0] = fallback_choices[0].model_copy(update={
                    "label": "Try again",
                    "description": "Re-engage headquarters to re-adjudicate staff assessments and clarify orders.",
                })
                fallback = fallback.model_copy(update={"choices": fallback_choices})

        fallback = fallback.model_copy(update={
            "llm_degradation": LLMDegradationInfo(
                degraded=True,
                message=(
                    f"{degraded_reason} Showing a holding turn with unchanged force "
                    "status instead of an unverified one."
                ),
            )
        })
        return fallback, llm_calls, llm_tokens

    def _attach_llm_degradation(self, scene: Scene) -> Scene:
        """Attach degradation info to the scene if the LLM experienced a fallback."""
        status = getattr(self.adapter, "last_degradation", None)
        if not isinstance(status, LLMDegradationStatus) or not status.degraded:
            return scene
        return scene.model_copy(
            update={
                "llm_degradation": LLMDegradationInfo(
                    degraded=True,
                    active_provider=status.active_provider,
                    configured_provider=status.configured_provider,
                    message=status.message,
                )
            }
        )
