"""Discover provider models and probe per-model generation availability."""

from __future__ import annotations

import json
import re
import time
from dataclasses import dataclass

import httpx

from app.services.url_safety import assert_safe_outbound_url
import litellm

from app.services.llm_runtime_config import (
    get_api_keys_for_provider,
    get_resolved_config,
    normalize_model_id,
)

_LIST_TIMEOUT = 12.0
_PROBE_TIMEOUT = 18.0
_MAX_SCAN_MODELS = 20

_LIST_CACHE: dict = {"at": 0.0, "provider": "", "models": []}
_SCAN_CACHE: dict = {"at": 0.0, "provider": "", "key_fp": "", "results": []}
_LIST_TTL = 300
_SCAN_TTL = 120

# Default base URLs for OpenAI-compatible free-tier providers.
_OPENAI_COMPAT_BASE_URLS: dict[str, str] = {
    "openrouter": "https://openrouter.ai/api/v1",
    "groq": "https://api.groq.com/openai/v1",
    "nvidia": "https://integrate.api.nvidia.com/v1",
    "together": "https://api.together.xyz/v1",
    "mistral": "https://api.mistral.ai/v1",
}

# Curated free-tier / default models per provider — used as static fallback if API listing fails.
_FREE_MODELS: dict[str, list[tuple[str, str]]] = {
    "openrouter": [
        ("meta-llama/llama-3.1-8b-instruct:free", "Llama 3.1 8B (free)"),
        ("meta-llama/llama-3.2-3b-instruct:free", "Llama 3.2 3B (free)"),
        ("mistralai/mistral-7b-instruct:free", "Mistral 7B (free)"),
        ("google/gemma-2-9b-it:free", "Gemma 2 9B (free)"),
        ("qwen/qwen-2.5-7b-instruct:free", "Qwen 2.5 7B (free)"),
        ("microsoft/phi-3-mini-128k-instruct:free", "Phi-3 Mini 128k (free)"),
    ],
    "groq": [
        ("llama-3.3-70b-versatile", "Llama 3.3 70B Versatile"),
        ("llama-3.1-8b-instant", "Llama 3.1 8B Instant"),
        ("llama3-8b-8192", "Llama 3 8B"),
        ("mixtral-8x7b-32768", "Mixtral 8x7B"),
        ("gemma2-9b-it", "Gemma 2 9B"),
    ],
    "nvidia": [
        ("meta/llama-3.1-8b-instruct", "Llama 3.1 8B"),
        ("meta/llama-3.1-70b-instruct", "Llama 3.1 70B"),
        ("mistralai/mistral-7b-instruct-v0.3", "Mistral 7B v0.3"),
        ("microsoft/phi-3-mini-128k-instruct", "Phi-3 Mini 128k"),
        ("google/gemma-2-9b-it", "Gemma 2 9B"),
    ],
    "together": [
        ("meta-llama/Llama-3.2-11B-Vision-Instruct-Turbo", "Llama 3.2 11B Vision"),
        ("meta-llama/Meta-Llama-3.1-8B-Instruct-Turbo", "Llama 3.1 8B Turbo"),
        ("mistralai/Mistral-7B-Instruct-v0.3", "Mistral 7B v0.3"),
        ("google/gemma-2-9b-it", "Gemma 2 9B"),
    ],
    "mistral": [
        ("mistral-small-latest", "Mistral Small (free tier)"),
        ("open-mistral-7b", "Mistral 7B (open)"),
        ("open-mixtral-8x7b", "Mixtral 8x7B (open)"),
    ],
}


@dataclass
class ModelInfo:
    id: str
    display_name: str
    provider: str
    description: str | None = None


@dataclass
class ModelAvailability:
    id: str
    display_name: str
    status: str  # available | quota_exhausted | rate_limited | error | untested
    availability_pct: int
    detail: str | None = None
    retry_after_s: float | None = None


def detect_key_format(provider: str, api_key: str) -> str:
    if not api_key:
        return "missing"
    if provider == "gemini":
        if api_key.startswith("AIza"):
            return "gemini_ai_studio"
        if api_key.startswith("AQ."):
            return "gemini_express"
        return "gemini_unknown"
    if provider == "openai" and api_key.startswith("sk-"):
        return "openai"
    if provider == "anthropic" and api_key.startswith("sk-ant-"):
        return "anthropic"
    return "unknown"


def _key_fingerprint(api_key: str) -> str:
    return api_key[:6] + "…" + api_key[-4:] if len(api_key) > 12 else "short"


def _parse_retry_after(message: str) -> float | None:
    match = re.search(r"retry in ([0-9.]+)s", message, re.IGNORECASE)
    if match:
        try:
            return float(match.group(1))
        except ValueError:
            return None
    return None


def _quota_is_zero(message: str) -> bool:
    lower = message.lower()
    return "limit: 0" in lower or "limit=0" in lower


def _classify_probe_error(status_code: int, body: str) -> ModelAvailability:
    lower = body.lower()
    retry_after = _parse_retry_after(body)

    if status_code == 429:
        if _quota_is_zero(body):
            return ModelAvailability(
                id="",
                display_name="",
                status="quota_exhausted",
                availability_pct=0,
                detail="Free-tier quota exhausted for this model (limit 0). Pick another model or enable billing.",
                retry_after_s=retry_after,
            )
        return ModelAvailability(
            id="",
            display_name="",
            status="rate_limited",
            availability_pct=max(10, 40 - int(retry_after or 30)),
            detail="Temporarily rate limited. Retry shortly or use a different model.",
            retry_after_s=retry_after,
        )

    if status_code in (401, 403):
        return ModelAvailability(
            id="",
            display_name="",
            status="error",
            availability_pct=0,
            detail="API key rejected for generation on this model.",
        )

    if status_code == 400 and "not found" in lower:
        return ModelAvailability(
            id="",
            display_name="",
            status="unsupported",
            availability_pct=0,
            detail="Model not available for generateContent with this key.",
        )

    snippet = body[:160] if body else f"HTTP {status_code}"
    return ModelAvailability(
        id="",
        display_name="",
        status="error",
        availability_pct=0,
        detail=snippet,
    )


def list_provider_models(
    provider: str,
    api_key: str,
    base_url: str | None = None,
    *,
    bypass_cache: bool = False,
) -> list[ModelInfo]:
    now = time.monotonic()
    if (
        not bypass_cache
        and _LIST_CACHE["provider"] == provider
        and now - _LIST_CACHE["at"] < _LIST_TTL
        and _LIST_CACHE["models"]
    ):
        return _LIST_CACHE["models"]

    models: list[ModelInfo] = []

    if provider == "gemini":
        if not api_key:
            return []
        response = httpx.get(
            "https://generativelanguage.googleapis.com/v1beta/models",
            params={"key": api_key},
            timeout=_LIST_TIMEOUT,
        )
        response.raise_for_status()
        for entry in response.json().get("models", []):
            methods = entry.get("supportedGenerationMethods") or []
            if "generateContent" not in methods:
                continue
            model_id = entry.get("name", "").replace("models/", "")
            models.append(
                ModelInfo(
                    id=model_id,
                    display_name=entry.get("displayName") or model_id,
                    provider=provider,
                    description=entry.get("description"),
                )
            )
    elif provider == "openai":
        if not api_key:
            return []
        response = httpx.get(
            "https://api.openai.com/v1/models",
            headers={"Authorization": f"Bearer {api_key}"},
            timeout=_LIST_TIMEOUT,
        )
        response.raise_for_status()
        for entry in response.json().get("data", []):
            model_id = entry.get("id", "")
            if not model_id or not any(token in model_id for token in ("gpt", "o1", "o3", "o4")):
                continue
            models.append(
                ModelInfo(
                    id=model_id,
                    display_name=model_id,
                    provider=provider,
                )
            )
    elif provider == "anthropic":
        if not api_key:
            return []
        response = httpx.get(
            "https://api.anthropic.com/v1/models",
            headers={
                "x-api-key": api_key,
                "anthropic-version": "2023-06-01",
            },
            timeout=_LIST_TIMEOUT,
        )
        response.raise_for_status()
        for entry in response.json().get("data", []):
            model_id = entry.get("id", "")
            models.append(
                ModelInfo(
                    id=model_id,
                    display_name=entry.get("display_name") or model_id,
                    provider=provider,
                )
            )
    elif provider == "ollama":
        root = (base_url or "http://localhost:11434").rstrip("/")
        assert_safe_outbound_url(root)
        response = httpx.get(f"{root}/api/tags", timeout=_LIST_TIMEOUT)
        response.raise_for_status()
        for entry in response.json().get("models", []):
            model_id = entry.get("name", "")
            models.append(
                ModelInfo(
                    id=model_id,
                    display_name=model_id,
                    provider=provider,
                )
            )
    elif provider in _OPENAI_COMPAT_BASE_URLS:
        base = (base_url or _OPENAI_COMPAT_BASE_URLS[provider]).rstrip("/")
        assert_safe_outbound_url(base)
        # Fall back to curated list immediately if no key provided.
        if not api_key:
            models = [
                ModelInfo(id=mid, display_name=label, provider=provider)
                for mid, label in _FREE_MODELS.get(provider, [])
            ]
        else:
            try:
                response = httpx.get(
                    f"{base}/models",
                    headers={"Authorization": f"Bearer {api_key}"},
                    timeout=_LIST_TIMEOUT,
                )
                response.raise_for_status()
                raw_models = response.json().get("data", [])
                for entry in raw_models:
                    model_id = entry.get("id", "")
                    if not model_id:
                        continue
                    # For OpenRouter, only surface free models in the default list.
                    if provider == "openrouter" and ":free" not in model_id:
                        continue
                    models.append(
                        ModelInfo(
                            id=model_id,
                            display_name=entry.get("name") or entry.get("display_name") or model_id,
                            provider=provider,
                        )
                    )
                # If API returned nothing useful (e.g. OpenRouter non-free filter too strict),
                # fall back to curated list.
                if not models:
                    models = [
                        ModelInfo(id=mid, display_name=label, provider=provider)
                        for mid, label in _FREE_MODELS.get(provider, [])
                    ]
            except (httpx.RequestError, httpx.HTTPStatusError):
                # Network error — return curated static list so UI still shows options.
                models = [
                    ModelInfo(id=mid, display_name=label, provider=provider)
                    for mid, label in _FREE_MODELS.get(provider, [])
                ]

    # Prefer flash/fast models first for Gemini
    if provider == "gemini":
        def sort_key(m: ModelInfo) -> tuple[int, str]:
            name = m.id.lower()
            priority = 0
            if "flash" in name:
                priority -= 2
            if "lite" in name:
                priority -= 1
            if "2.5" in name or "latest" in name:
                priority -= 1
            if "2.0-flash" == name or name.endswith("2.0-flash"):
                priority += 2  # deprioritize exhausted default
            return (priority, m.id)

        models.sort(key=sort_key)

    _LIST_CACHE.update({"at": now, "provider": provider, "models": models})
    return models


def _probe_gemini_model(model_id: str, api_key: str) -> ModelAvailability:
    url = f"https://generativelanguage.googleapis.com/v1beta/models/{model_id}:generateContent"
    body = {
        "contents": [{"parts": [{"text": "ok"}]}],
        "generationConfig": {"maxOutputTokens": 4, "temperature": 0},
    }
    try:
        response = httpx.post(
            url,
            params={"key": api_key},
            json=body,
            timeout=_PROBE_TIMEOUT,
        )
        if response.status_code == 200:
            return ModelAvailability(
                id=model_id,
                display_name=model_id,
                status="available",
                availability_pct=100,
                detail="Generation succeeded (minimal probe).",
            )
        result = _classify_probe_error(response.status_code, response.text)
    except httpx.RequestError as exc:
        result = ModelAvailability(
            id=model_id,
            display_name=model_id,
            status="error",
            availability_pct=0,
            detail=f"Probe failed: {exc}",
        )
        return result

    result.id = model_id
    result.display_name = model_id
    return result


def _probe_litellm_model(provider: str, model_id: str, api_key: str, base_url: str | None) -> ModelAvailability:
    litellm_model = model_id
    if provider == "gemini" and not model_id.startswith("gemini/"):
        litellm_model = f"gemini/{model_id}"
    try:
        assert_safe_outbound_url(base_url)
        response = litellm.completion(
            model=litellm_model,
            messages=[{"role": "user", "content": "ok"}],
            api_key=api_key,
            api_base=base_url,
            max_tokens=4,
            temperature=0,
            timeout=int(_PROBE_TIMEOUT),
        )
        content = response.choices[0].message.content or ""
        if content:
            return ModelAvailability(
                id=model_id,
                display_name=model_id,
                status="available",
                availability_pct=100,
                detail="Generation succeeded (minimal probe).",
            )
    except Exception as exc:
        message = str(exc)
        status_code = getattr(exc, "status_code", 500)
        result = _classify_probe_error(status_code, message)
        result.id = model_id
        result.display_name = model_id
        return result

    return ModelAvailability(
        id=model_id,
        display_name=model_id,
        status="error",
        availability_pct=0,
        detail="Empty response from probe.",
    )


def scan_model_availability(
    provider: str,
    api_key: str,
    base_url: str | None = None,
    *,
    model_ids: list[str] | None = None,
    bypass_cache: bool = False,
) -> list[ModelAvailability]:
    key_fp = _key_fingerprint(api_key)
    now = time.monotonic()
    if (
        not bypass_cache
        and _SCAN_CACHE["provider"] == provider
        and _SCAN_CACHE["key_fp"] == key_fp
        and now - _SCAN_CACHE["at"] < _SCAN_TTL
        and _SCAN_CACHE["results"]
    ):
        return _SCAN_CACHE["results"]

    if model_ids is None:
        catalog = list_provider_models(provider, api_key, base_url)
        model_ids = [m.id for m in catalog[:_MAX_SCAN_MODELS]]

    results: list[ModelAvailability] = []
    for model_id in model_ids:
        if provider == "gemini":
            results.append(_probe_gemini_model(model_id, api_key))
        elif provider in {"openai", "anthropic"}:
            results.append(_probe_litellm_model(provider, model_id, api_key, base_url))
        elif provider in _OPENAI_COMPAT_BASE_URLS:
            # Probe via litellm OpenAI-compat path; api_base routes to the right endpoint.
            effective_base = base_url or _OPENAI_COMPAT_BASE_URLS[provider]
            results.append(_probe_litellm_model("openai", model_id, api_key, effective_base))
        elif provider == "ollama":
            results.append(
                ModelAvailability(
                    id=model_id,
                    display_name=model_id,
                    status="available",
                    availability_pct=100,
                    detail="Listed by local Ollama.",
                )
            )

    _SCAN_CACHE.update(
        {"at": now, "provider": provider, "key_fp": key_fp, "results": results}
    )
    return results


def pick_best_available_model(provider: str, api_key: str, base_url: str | None = None) -> str | None:
    """Return the first model that passes a minimal generation probe."""
    catalog = list_provider_models(provider, api_key, base_url)
    priority_ids = [m.id for m in catalog[:8]]
    scan = scan_model_availability(
        provider, api_key, base_url, model_ids=priority_ids, bypass_cache=True
    )
    for item in scan:
        if item.status == "available":
            return item.id
    return None


def catalog_payload(
    *,
    provider: str | None = None,
    api_key: str | None = None,
    include_scan: bool = False,
    scan_all: bool = False,
    bypass_cache: bool = False,
) -> dict:
    cfg = get_resolved_config()
    resolved_provider = provider or cfg.provider
    primary, _secondary = get_api_keys_for_provider(resolved_provider)
    resolved_key = api_key or primary

    models = list_provider_models(
        resolved_provider,
        resolved_key,
        cfg.base_url,
        bypass_cache=bypass_cache,
    )
    scan: list[ModelAvailability] = []
    current = normalize_model_id(resolved_provider, cfg.model)
    if include_scan and (resolved_key or resolved_provider == "ollama"):
        model_ids = None if scan_all else ([current] if current else None)
        scan = scan_model_availability(
            resolved_provider,
            resolved_key,
            cfg.base_url,
            model_ids=model_ids,
            bypass_cache=bypass_cache,
        )

    scan_by_id = {s.id: s for s in scan}
    merged = []
    for model in models:
        availability = scan_by_id.get(model.id)
        merged.append(
            {
                "id": model.id,
                "display_name": model.display_name,
                "description": model.description,
                "status": availability.status if availability else "untested",
                "availability_pct": availability.availability_pct if availability else None,
                "detail": availability.detail if availability else None,
                "retry_after_s": availability.retry_after_s if availability else None,
            }
        )

    recommended = next((m for m in merged if m["status"] == "available"), None)
    current_status = scan_by_id.get(current)

    return {
        "provider": resolved_provider,
        "key_format": detect_key_format(resolved_provider, resolved_key),
        "models": merged,
        "recommended_model": recommended["id"] if recommended else None,
        "current_model": current,
        "current_model_status": (
            {
                "status": current_status.status,
                "availability_pct": current_status.availability_pct,
                "detail": current_status.detail,
                "retry_after_s": current_status.retry_after_s,
            }
            if current_status
            else None
        ),
        "scanned": include_scan,
    }


def invalidate_catalog_cache() -> None:
    _LIST_CACHE["at"] = 0.0
    _SCAN_CACHE["at"] = 0.0