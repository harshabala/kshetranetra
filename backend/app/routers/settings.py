from __future__ import annotations

import hashlib
import time

import httpx
from fastapi import APIRouter, Depends, HTTPException, Request
from pydantic import BaseModel, Field

from app.config import settings
from app.dependencies.auth import get_admin_user, get_optional_user
from app.models.user import User
from app.services.audit import record_audit
from app.services.url_safety import UnsafeURLError, assert_safe_outbound_url
from app.services.llm_catalog import catalog_payload, invalidate_catalog_cache, pick_best_available_model
from app.services.llm_runtime_config import normalize_model_id
from app.services.llm_health import invalidate_generation_cache, probe_llm_generation
from app.services.llm_adapter import get_last_llm_degradation
from app.services.llm_runtime_config import (
    RuntimeConfigPersistDisabledError,
    get_api_keys_for_provider,
    get_resolved_config,
    public_settings_payload,
    update_runtime_config,
)
from app.services.media_runtime_config import (
    RuntimeConfigPersistDisabledError as MediaRuntimeConfigPersistDisabledError,
    _RECOGNISED_IMAGE_PROVIDERS,
    _RECOGNISED_VIDEO_PROVIDERS,
    public_image_settings_payload,
    public_video_settings_payload,
    update_image_runtime_config,
    update_video_runtime_config,
)

router = APIRouter(prefix="/settings", tags=["settings"])

_RECOGNISED_PROVIDERS = frozenset({
    "ollama", "anthropic", "openai", "gemini", "composer",
    # Free / OpenAI-compatible providers
    "openrouter", "groq", "nvidia", "together", "mistral",
})

# Default base URLs for OpenAI-compatible free-tier providers.
# These are used for reachability pings when the user hasn't set a custom base_url.
_OPENAI_COMPAT_BASE_URLS: dict[str, str] = {
    "openrouter": "https://openrouter.ai/api/v1",
    "groq": "https://api.groq.com/openai/v1",
    "nvidia": "https://integrate.api.nvidia.com/v1",
    "together": "https://api.together.xyz/v1",
    "mistral": "https://api.mistral.ai/v1",
}

_PING_TIMEOUT = 5.0


class LLMSettingsUpdate(BaseModel):
    provider: str = Field(..., min_length=1)
    model: str = Field(..., min_length=1)
    api_key_primary: str | None = None
    api_key_secondary: str | None = None
    clear_primary: bool = False
    clear_secondary: bool = False
    base_url: str | None = None
    fallback_provider: str | None = None
    fallback_model: str | None = None
    clear_fallback: bool = False


class ImageSettingsUpdate(BaseModel):
    provider: str = Field(..., min_length=1)
    api_key: str | None = None
    clear_key: bool = False
    base_url: str | None = None


class VideoSettingsUpdate(BaseModel):
    provider: str = Field(..., min_length=1)
    api_key: str | None = None
    clear_key: bool = False
    base_url: str | None = None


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
            assert_safe_outbound_url(root)
            response = httpx.get(f"{root}/api/tags", timeout=_PING_TIMEOUT)
            response.raise_for_status()
            return True, None

        if provider == "composer":
            from app.services.agent_llm_engine import agent_complete

            probe = agent_complete(
                [{"role": "user", "content": "ok"}],
                'Return JSON only: {"ok": true}',
            )
            if probe.get("ok"):
                return True, None
            return False, "Composer agent probe failed"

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

        if provider in _OPENAI_COMPAT_BASE_URLS:
            base = (base_url or _OPENAI_COMPAT_BASE_URLS[provider]).rstrip("/")
            assert_safe_outbound_url(base)
            response = httpx.get(
                f"{base}/models",
                headers={"Authorization": f"Bearer {api_key}"},
                timeout=_PING_TIMEOUT,
            )
            response.raise_for_status()
            return True, None

        return False, f"Unrecognised provider: {provider}"
    except UnsafeURLError as exc:
        return False, f"Provider URL blocked: {exc}"
    except httpx.HTTPStatusError as exc:
        detail = exc.response.text[:200] if exc.response is not None else str(exc)
        return False, f"Provider returned HTTP {exc.response.status_code}: {detail}"
    except httpx.RequestError as exc:
        return False, f"Provider unreachable: {exc}"
    except Exception as exc:
        return False, f"Reachability check failed: {exc}"


# Public status reads must not turn into an outbound request (made with the
# server's provider key) for every anonymous page load.
_REACHABILITY_TTL_SECONDS = 15.0
_reachability_cache: dict[tuple[str, str, str, str], tuple[float, tuple[bool, str | None]]] = {}


def clear_reachability_cache() -> None:
    _reachability_cache.clear()


def _cached_reachability(
    provider: str, model: str, api_key: str, base_url: str | None
) -> tuple[bool, str | None]:
    key_digest = hashlib.sha256(api_key.encode("utf-8")).hexdigest() if api_key else ""
    cache_key = (provider, model, key_digest, base_url or "")
    now = time.monotonic()
    cached = _reachability_cache.get(cache_key)
    if cached is not None and now - cached[0] < _REACHABILITY_TTL_SECONDS:
        return cached[1]
    result = check_provider_reachable(provider, model, api_key, base_url)
    _reachability_cache[cache_key] = (now, result)
    return result


def _build_status(*, run_generation_probe: bool = False, use_cache: bool = False) -> dict:
    cfg = get_resolved_config()
    primary, _secondary = get_api_keys_for_provider(cfg.provider)
    reachability = _cached_reachability if use_cache else check_provider_reachable
    reachable, reachable_error = reachability(
        cfg.provider,
        cfg.model,
        primary,
        cfg.base_url,
    )
    _no_key_providers = {"ollama", "composer"}
    has_key = bool(primary) or cfg.provider in _no_key_providers

    generation_ok: bool | None = None
    generation_error: str | None = None
    if cfg.provider == "ollama":
        generation_ok = reachable
        generation_error = reachable_error
    elif not has_key:
        generation_ok = False
        generation_error = "API key not configured"
    elif not reachable:
        generation_ok = False
        generation_error = reachable_error
    elif run_generation_probe:
        generation_ok, generation_error = probe_llm_generation(bypass_cache=True)
    else:
        from app.services.llm_health import get_cached_generation_status

        generation_ok, generation_error = get_cached_generation_status()

    # Local / agent providers are ready when reachable — no generation probe required.
    _probe_optional_providers = {"ollama", "composer"}
    engine_ready = bool(
        reachable
        and has_key
        and (
            generation_ok is True
            or (cfg.provider in _probe_optional_providers and reachable)
        )
    )
    degradation = get_last_llm_degradation().to_dict()
    return public_settings_payload(
        reachable=reachable,
        reachable_error=reachable_error,
        engine_ready=engine_ready,
        generation_ok=generation_ok,
        generation_error=generation_error,
        degradation=degradation,
    )


@router.get("/llm")
def get_llm_settings():
    return _build_status(use_cache=True)


@router.put("/llm")
def put_llm_settings(
    body: LLMSettingsUpdate,
    request: Request,
    _current_user: User = Depends(get_admin_user),
):
    if body.provider not in _RECOGNISED_PROVIDERS:
        raise HTTPException(status_code=400, detail=f"Unsupported provider: {body.provider}")
    if body.fallback_provider and body.fallback_provider not in _RECOGNISED_PROVIDERS:
        raise HTTPException(
            status_code=400,
            detail=f"Unsupported fallback provider: {body.fallback_provider}",
        )
    if body.fallback_provider and body.fallback_provider == body.provider:
        raise HTTPException(
            status_code=400,
            detail="fallback_provider must differ from the primary provider",
        )

    normalized_model = normalize_model_id(body.provider, body.model)
    try:
        update_runtime_config(
            provider=body.provider,
            model=normalized_model,
            api_key_primary=body.api_key_primary,
            api_key_secondary=body.api_key_secondary,
            clear_primary=body.clear_primary,
            clear_secondary=body.clear_secondary,
            base_url=body.base_url,
            fallback_provider=body.fallback_provider,
            fallback_model=body.fallback_model,
            clear_fallback=body.clear_fallback,
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except RuntimeConfigPersistDisabledError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc
    invalidate_generation_cache()
    invalidate_catalog_cache()

    # Audit: record which fields changed — NEVER the key values.
    changed_fields = []
    if body.api_key_primary is not None:
        changed_fields.append("api_key_primary")
    if body.api_key_secondary is not None:
        changed_fields.append("api_key_secondary")
    if body.clear_primary:
        changed_fields.append("clear_primary")
    if body.clear_secondary:
        changed_fields.append("clear_secondary")

    from app.database import get_db as _get_db
    _audit_db = next(_get_db())
    try:
        record_audit(
            _audit_db,
            action="llm.key_change",
            user_id=str(_current_user.id),
            detail={
                "provider": body.provider,
                "model": normalized_model,
                "changed_fields": changed_fields,
            },
            request=request,
        )
    finally:
        _audit_db.close()

    # Save should be fast; run a generation probe without scanning every model.
    return _build_status(run_generation_probe=True)


@router.post("/llm/test")
def test_llm_settings(
    scan_all: bool = False,
    _current_user: User = Depends(get_admin_user),
):
    invalidate_generation_cache()
    if scan_all:
        invalidate_catalog_cache()
    status = _build_status(run_generation_probe=True)
    catalog = catalog_payload(include_scan=scan_all, bypass_cache=scan_all)
    return {**status, "catalog": catalog}


@router.get("/llm/models")
def get_llm_models(
    scan: bool = False,
    current_user: User | None = Depends(get_optional_user),
):
    # A scan issues generation probes with the server's key; keep it admin-only.
    if scan and (current_user is None or current_user.role != "admin"):
        raise HTTPException(status_code=403, detail="Admin access required")
    return catalog_payload(include_scan=scan)


@router.post("/llm/models/scan")
def scan_llm_models(_current_user: User = Depends(get_admin_user)):
    invalidate_catalog_cache()
    return catalog_payload(include_scan=True, scan_all=True, bypass_cache=True)


@router.get("/image")
def get_image_settings():
    return public_image_settings_payload()


@router.put("/image")
def put_image_settings(
    body: ImageSettingsUpdate,
    _current_user: User = Depends(get_admin_user),
):
    if body.provider not in _RECOGNISED_IMAGE_PROVIDERS:
        raise HTTPException(status_code=400, detail=f"Unsupported image provider: {body.provider}")

    try:
        update_image_runtime_config(
            provider=body.provider,
            api_key=body.api_key,
            clear_key=body.clear_key,
            base_url=body.base_url,
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except MediaRuntimeConfigPersistDisabledError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc
    return public_image_settings_payload()


@router.get("/video")
def get_video_settings():
    return public_video_settings_payload()


@router.put("/video")
def put_video_settings(
    body: VideoSettingsUpdate,
    _current_user: User = Depends(get_admin_user),
):
    if body.provider not in _RECOGNISED_VIDEO_PROVIDERS:
        raise HTTPException(status_code=400, detail=f"Unsupported video provider: {body.provider}")

    try:
        update_video_runtime_config(
            provider=body.provider,
            api_key=body.api_key,
            clear_key=body.clear_key,
            base_url=body.base_url,
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except MediaRuntimeConfigPersistDisabledError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc
    return public_video_settings_payload()


@router.post("/llm/models/apply-recommended")
def apply_recommended_llm_model(_current_user: User = Depends(get_admin_user)):
    """Switch to the best available model for the configured provider/key."""
    cfg = get_resolved_config()
    primary, _secondary = get_api_keys_for_provider(cfg.provider)

    if cfg.provider != "ollama" and not primary:
        raise HTTPException(status_code=400, detail="API key not configured")

    recommended = pick_best_available_model(cfg.provider, primary, cfg.base_url)
    if not recommended:
        raise HTTPException(
            status_code=400,
            detail="No available model found for this API key. Check billing or try another provider.",
        )

    current = normalize_model_id(cfg.provider, cfg.model)
    if recommended == current:
        invalidate_catalog_cache()
        return {
            "applied": False,
            "model": current,
            "message": f"Already using available model {current}.",
            "status": _build_status(run_generation_probe=True),
            "catalog": catalog_payload(include_scan=True, scan_all=True, bypass_cache=True),
        }

    try:
        update_runtime_config(provider=cfg.provider, model=recommended)
    except RuntimeConfigPersistDisabledError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc
    invalidate_generation_cache()
    invalidate_catalog_cache()
    return {
        "applied": True,
        "model": recommended,
        "previous_model": current,
        "message": f"Switched from {current} to {recommended}.",
        "status": _build_status(run_generation_probe=True),
        "catalog": catalog_payload(include_scan=True, scan_all=True, bypass_cache=True),
    }