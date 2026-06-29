"""Isolated client for calling the LLM and validating Scene outputs."""

from collections.abc import Callable
from typing import Any

from pydantic import ValidationError

from app.schemas.wargame import Scene, LLMDegradationInfo
from app.services.llm_adapter import LLM_USAGE_KEY, LLMDegradationStatus, create_llm_adapter
from app.services.prompt_safety import (
    build_repair_user_prompt,
    build_safe_fallback_scene,
    validate_scene_output,
)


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
        """Calls the LLM with retry loops and validation to return a Scene."""
        prompt = user_prompt
        llm_calls = 0
        llm_tokens: int | None = None

        for attempt in range(2):
            if on_progress is not None:
                on_progress("adjudicating" if attempt == 0 else "validating")
            try:
                raw = self.adapter.complete(
                    messages=[{"role": "user", "content": prompt}],
                    system_prompt=system_prompt,
                )
                llm_calls += 1
                cleaned, call_tokens = _strip_llm_usage(raw)
                if call_tokens is not None:
                    llm_tokens = (llm_tokens or 0) + call_tokens
                scene = validate_scene_output(cleaned, expected_turn=expected_turn)
                return self._attach_llm_degradation(scene), llm_calls, llm_tokens
            except (ValidationError, ValueError, TypeError) as exc:
                if attempt == 0:
                    prompt = build_repair_user_prompt(
                        user_prompt,
                        str(exc),
                        expected_turn=expected_turn,
                    )
                    continue
                break

        fallback = build_safe_fallback_scene(
            expected_turn=expected_turn,
            prior_scene=prior_scene,
            scenario_config=scenario_config,
            world_state=world_state,
            player_side=player_side,
        )
        return self._attach_llm_degradation(fallback), llm_calls, llm_tokens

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
