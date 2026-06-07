from __future__ import annotations

import os

import httpx
from fastapi import APIRouter

from app.config import settings

router = APIRouter(prefix="/settings", tags=["settings"])

_RECOGNISED_PROVIDERS = frozenset({"ollama", "anthropic", "openai", "gemini"})
_PING_TIMEOUT = 5.0


def _effective_api_key(provider: str, api_key: str) -> str:
    """Gemini keys live in GEMINI_API_KEY; litellm reads that env var directly."""
    if provider == "gemini":
        return (os.getenv("GEMINI_API_KEY") or "").strip() or api_key
    return api_key


def check_provider_reachable(
    provider: str,
    model: str,
    api_key: str,
    base_url: str | None,
) -> tuple[bool, str | None]:
    """Lightweight reachability ping for the configured LLM provider."""
    if provider not in _RECOGNISED_PROVIDERS:
        return False, f"Unrecognised provider: {provider}"

    try:
        if provider == "ollama":
            root = (base_url or "http://localhost:11434").rstrip("/")
            response = httpx.get(f"{root}/api/tags", timeout=_PING_TIMEOUT)
            response.raise_for_status()
            return True, None

        if not api_key:
            return False, "API key not configured"

        if provider == "openai":
            response = httpx.get(
                "https://api.openai.com/v1/models",
                headers={"Authorization": f"Bearer {api_key}"},
                timeout=_PING_TIMEOUT,
            )
            response.raise_for_status()
            return True, None

        if provider == "anthropic":
            response = httpx.get(
                "https://api.anthropic.com/v1/models",
                headers={
                    "x-api-key": api_key,
                    "anthropic-version": "2023-06-01",
                },
                timeout=_PING_TIMEOUT,
            )
            response.raise_for_status()
            return True, None

        if provider == "gemini":
            response = httpx.get(
                "https://generativelanguage.googleapis.com/v1beta/models",
                params={"key": api_key},
                timeout=_PING_TIMEOUT,
            )
            response.raise_for_status()
            return True, None

        return False, f"Unrecognised provider: {provider}"
    except httpx.HTTPStatusError as exc:
        detail = exc.response.text[:200] if exc.response is not None else str(exc)
        return False, f"Provider returned HTTP {exc.response.status_code}: {detail}"
    except httpx.RequestError as exc:
        return False, f"Provider unreachable: {exc}"
    except Exception as exc:
        return False, f"Reachability check failed: {exc}"


@router.get("/llm")
def get_llm_settings():
    api_key = _effective_api_key(settings.llm_provider, settings.llm_api_key)
    reachable, reachable_error = check_provider_reachable(
        settings.llm_provider,
        settings.llm_model,
        api_key,
        settings.llm_base_url,
    )
    api_key_set = bool(api_key)
    needs_key = settings.llm_provider != "ollama"
    engine_ready = reachable and (not needs_key or api_key_set)
    return {
        "provider": settings.llm_provider,
        "model": settings.llm_model,
        "api_key_set": api_key_set,
        "recognised": settings.llm_provider in _RECOGNISED_PROVIDERS,
        "reachable": reachable,
        "reachable_error": reachable_error,
        "engine_ready": engine_ready,
    }