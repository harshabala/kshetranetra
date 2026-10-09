"""LLM connectivity vs generation health checks."""

from __future__ import annotations

import time

from app.services.llm_adapter import create_llm_adapter
from app.services.llm_catalog import pick_best_available_model, scan_model_availability
from app.services.llm_runtime_config import normalize_model_id
from app.services.llm_runtime_config import get_api_keys_for_provider, get_resolved_config

_GENERATION_CACHE: dict = {"at": 0.0, "ok": False, "error": None}
_CACHE_TTL_SECONDS = 90


def format_llm_error_for_user(exc: Exception) -> str:
    message = str(exc)
    lower = message.lower()

    if any(token in lower for token in ("quota", "rate limit", "ratelimit", "429", "resource exhausted")):
        retry_hint = ""
        if "retry in" in lower:
            start = lower.find("retry in")
            retry_hint = message[start : start + 40].split(".")[0].strip()
        base = (
            "API quota or rate limit exceeded. Add a secondary API key in Settings, "
            "scan models and pick an available one (e.g. gemini-2.5-flash), or wait and retry."
        )
        return f"{base} {retry_hint}".strip()

    if any(token in lower for token in ("invalid api key", "authentication", "unauthorized", "401", "403")):
        return "Invalid or unauthorized API key. Update your key in Settings → Simulation Engine."

    if "no api key" in lower:
        return "No API key configured. Add a primary key in Settings → Simulation Engine."

    if "timed out" in lower or "timeout" in lower:
        return "LLM request timed out. Try again or switch to a faster model."

    if len(message) > 280:
        return message[:280] + "…"
    return message or "LLM request failed"


GENERIC_LLM_FAILURE_MESSAGE = (
    "The game master could not resolve this turn. Nothing was saved; please retry."
)


def public_llm_error(exc: Exception) -> str:
    """Client-safe message for a provider failure.

    Known categories get actionable text; anything else is replaced by a
    generic message so raw provider errors (URLs, request ids, echoed
    payloads) never reach the browser. Callers should log the exception.
    """
    lower = str(exc).lower()
    known = (
        "quota", "rate limit", "ratelimit", "429", "resource exhausted",
        "invalid api key", "authentication", "unauthorized", "401", "403",
        "no api key", "timed out", "timeout",
    )
    if any(token in lower for token in known):
        return format_llm_error_for_user(exc)
    return GENERIC_LLM_FAILURE_MESSAGE


def probe_llm_generation(*, bypass_cache: bool = False) -> tuple[bool, str | None]:
    """Run a tiny completion to verify the engine can actually generate."""
    cfg = get_resolved_config()
    primary, secondary = get_api_keys_for_provider(cfg.provider)

    if cfg.provider not in {"ollama", "composer"} and not primary and not secondary:
        return False, "API key not configured"

    now = time.monotonic()
    if (
        not bypass_cache
        and now - _GENERATION_CACHE["at"] < _CACHE_TTL_SECONDS
        and (_GENERATION_CACHE["ok"] or _GENERATION_CACHE["error"] is not None)
    ):
        return _GENERATION_CACHE["ok"], _GENERATION_CACHE["error"]

    model_id = normalize_model_id(cfg.provider, cfg.model)

    if cfg.provider == "composer":
        adapter = create_llm_adapter()
        try:
            adapter.complete(
                messages=[{"role": "user", "content": "Respond with ok."}],
                system_prompt='Return JSON only: {"ok": true}',
                max_tokens=32,
                json_mode=True,
            )
            _GENERATION_CACHE.update({"at": now, "ok": True, "error": None})
            return True, None
        except Exception as exc:
            error = format_llm_error_for_user(exc)
            _GENERATION_CACHE.update({"at": now, "ok": False, "error": error})
            return False, error

    # Fast per-model probe (4 output tokens) before a full JSON completion
    if cfg.provider == "gemini" and primary:
        probe = scan_model_availability(
            "gemini",
            primary,
            cfg.base_url,
            model_ids=[model_id],
            bypass_cache=True,
        )
        if probe and probe[0].status == "quota_exhausted":
            rec = pick_best_available_model("gemini", primary, cfg.base_url)
            error = probe[0].detail or "Quota exhausted for selected model."
            if rec and rec != model_id:
                error = f"{error} Try switching to {rec} in Settings."
            _GENERATION_CACHE.update({"at": now, "ok": False, "error": error})
            return False, error
        if probe and probe[0].status == "rate_limited":
            error = probe[0].detail or "Rate limited on selected model."
            _GENERATION_CACHE.update({"at": now, "ok": False, "error": error})
            return False, error

    adapter = create_llm_adapter()
    try:
        adapter.complete(
            messages=[{"role": "user", "content": "Respond with ok."}],
            system_prompt='Return JSON only: {"ok": true}',
            max_tokens=32,
            json_mode=True,
        )
        _GENERATION_CACHE.update({"at": now, "ok": True, "error": None})
        return True, None
    except Exception as exc:
        error = format_llm_error_for_user(exc)
        if cfg.provider == "gemini" and primary:
            rec = pick_best_available_model("gemini", primary, cfg.base_url)
            if rec and rec != model_id:
                error = f"{error} Available alternative: {rec}."
        _GENERATION_CACHE.update({"at": now, "ok": False, "error": error})
        return False, error


def invalidate_generation_cache() -> None:
    _GENERATION_CACHE["at"] = 0.0


def get_cached_generation_status() -> tuple[bool | None, str | None]:
    """Return cached generation probe result, or (None, None) if not tested recently."""
    now = time.monotonic()
    if now - _GENERATION_CACHE["at"] >= _CACHE_TTL_SECONDS:
        return None, None
    if _GENERATION_CACHE["ok"]:
        return True, None
    return False, _GENERATION_CACHE["error"]