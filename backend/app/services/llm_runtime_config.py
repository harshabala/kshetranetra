"""Admin-editable LLM settings (override env defaults).

Storage: a local JSON file when PERSIST_KEYS_TO_DISK=true (single-process dev),
otherwise the shared ``provider_settings`` table so every worker sees the same
config; API keys stored there are Fernet-encrypted (SETTINGS_ENCRYPTION_KEY).
"""

from __future__ import annotations

import json
import logging
import os
from dataclasses import dataclass
from pathlib import Path
from urllib.parse import urlparse

from app.config import settings as env_settings
from app.services import provider_settings_store, secret_box
from app.services.url_safety import UnsafeURLError, validate_outbound_url

logger = logging.getLogger(__name__)


class RuntimeConfigPersistDisabledError(Exception):
    """Raised when API keys cannot be written to disk in the current environment."""


def _persist_keys_to_disk() -> bool:
    return env_settings.persist_keys_to_disk


def normalize_model_id(provider: str, model: str) -> str:
    cleaned = model.strip()
    if not cleaned:
        return cleaned
    for prefix in ("gemini/", "models/", "openai/", "anthropic/"):
        if cleaned.startswith(prefix):
            cleaned = cleaned[len(prefix) :]
    return cleaned


# Default base URLs for OpenAI-compatible providers.
_OPENAI_COMPAT_BASE_URLS: dict[str, str] = {
    "openrouter": "https://openrouter.ai/api/v1",
    "groq": "https://api.groq.com/openai/v1",
    "nvidia": "https://integrate.api.nvidia.com/v1",
    "together": "https://api.together.xyz/v1",
    "mistral": "https://api.mistral.ai/v1",
}

# Provider-specific environment variables for server-side (operator) key config.
# Set any of these in .env to make the app boot ready without UI configuration.
_PROVIDER_ENV_KEYS: dict[str, str] = {
    "gemini": "GEMINI_API_KEY",
    "openrouter": "OPENROUTER_API_KEY",
    "groq": "GROQ_API_KEY",
    "nvidia": "NVIDIA_API_KEY",
    "together": "TOGETHER_API_KEY",
    "mistral": "MISTRAL_API_KEY",
    "openai": "OPENAI_API_KEY",
    "anthropic": "ANTHROPIC_API_KEY",
}


_NATIVE_PROVIDERS = frozenset({"gemini", "openai", "anthropic", "composer"})


def resolve_base_url(provider: str, base_url: str | None) -> str | None:
    """Resolve provider base URL, ignoring stale cross-provider URLs from prior saves."""
    if provider == "ollama":
        return (base_url or "http://localhost:11434").strip() or "http://localhost:11434"
    if provider in _NATIVE_PROVIDERS:
        return None

    default = _OPENAI_COMPAT_BASE_URLS.get(provider)
    if not base_url or not str(base_url).strip():
        return default

    url = str(base_url).strip().rstrip("/")
    if default:
        default_host = urlparse(default).netloc
        url_host = urlparse(url).netloc
        if default_host and url_host and default_host != url_host:
            logger.warning(
                "Ignoring stale base_url %s for provider %s; using %s",
                url,
                provider,
                default,
            )
            return default
    return url

_CONFIG_PATH = Path(__file__).resolve().parents[2] / "data" / "llm_runtime_config.json"

_STORE_KIND = "llm"
_SECRET_PATHS = (("api_key_primary",), ("api_key_secondary",))


def clear_memory_overlay() -> None:
    """Reset the shared runtime config back to env defaults (used by tests)."""
    provider_settings_store.delete(_STORE_KIND)


def _strip_secrets_from_raw(data: dict) -> dict:
    cleaned = dict(data)
    cleaned.pop("api_key_primary", None)
    cleaned.pop("api_key_secondary", None)
    return cleaned


# Sensible defaults when fallback_provider is set without fallback_model.
_FALLBACK_DEFAULT_MODELS: dict[str, str] = {
    "openrouter": "meta-llama/llama-3.1-8b-instruct:free",
    "groq": "llama-3.3-70b-versatile",
    "gemini": "gemini-2.5-flash",
    "anthropic": "claude-3-5-haiku-20241022",
    "openai": "gpt-4o-mini",
    "ollama": "llama3.1",
    "mistral": "mistral-small-latest",
    "together": "meta-llama/Meta-Llama-3.1-8B-Instruct-Turbo",
    "nvidia": "meta/llama-3.1-8b-instruct",
}


@dataclass
class ResolvedLLMConfig:
    provider: str
    model: str
    api_key_primary: str
    api_key_secondary: str
    base_url: str | None
    source: str  # "runtime" | "env"
    fallback_provider: str | None = None
    fallback_model: str | None = None


def _resolve_fallback_fields(raw: dict) -> tuple[str | None, str | None]:
    fallback_provider = str(raw.get("fallback_provider") or "").strip() or None
    fallback_model = str(raw.get("fallback_model") or "").strip() or None
    if fallback_provider:
        fallback_model = resolve_fallback_model(
            fallback_provider,
            fallback_model,
            str(raw.get("model") or env_settings.llm_model),
        )
    return fallback_provider, fallback_model


def resolve_fallback_model(
    provider: str,
    explicit_model: str | None,
    primary_model: str,
) -> str:
    if explicit_model and explicit_model.strip():
        return normalize_model_id(provider, explicit_model)
    default = _FALLBACK_DEFAULT_MODELS.get(provider)
    if default:
        return default
    return normalize_model_id(provider, primary_model)


def _mask_key(key: str) -> str | None:
    """Reveal only that a key is set plus its last 4 characters.

    Settings status is publicly readable, so never expose a key prefix
    (prefixes identify the provider account type and shrink the search space).
    """
    if not key:
        return None
    if len(key) <= 12:
        return "••••••••"
    return f"••••{key[-4:]}"


def _load_disk_raw() -> dict:
    if not _CONFIG_PATH.exists():
        return {}
    try:
        with _CONFIG_PATH.open(encoding="utf-8") as f:
            data = json.load(f)
        return data if isinstance(data, dict) else {}
    except (json.JSONDecodeError, OSError):
        return {}


def _load_raw() -> dict:
    if not _persist_keys_to_disk():
        return provider_settings_store.load(_STORE_KIND)
    return _load_disk_raw()


def _save_raw(data: dict) -> None:
    if not _persist_keys_to_disk():
        provider_settings_store.save(_STORE_KIND, data, _SECRET_PATHS)
        return
    _CONFIG_PATH.parent.mkdir(parents=True, exist_ok=True)
    tmp = _CONFIG_PATH.with_suffix(".tmp")
    with tmp.open("w", encoding="utf-8") as f:
        json.dump(data, f, indent=2)
    tmp.replace(_CONFIG_PATH)
    try:
        os.chmod(_CONFIG_PATH, 0o600)
    except OSError:
        pass


def _effective_env_api_key(provider: str) -> str:
    """Read the provider-specific env var (e.g. OPENROUTER_API_KEY), falling back to LLM_API_KEY."""
    env_var = _PROVIDER_ENV_KEYS.get(provider)
    if env_var:
        specific = (os.getenv(env_var) or "").strip()
        if specific:
            return specific
    return env_settings.llm_api_key


def get_resolved_config() -> ResolvedLLMConfig:
    if not _persist_keys_to_disk():
        raw = provider_settings_store.load(_STORE_KIND)
        if raw:
            provider = str(raw.get("provider") or env_settings.llm_provider)
            model = normalize_model_id(provider, str(raw.get("model") or env_settings.llm_model))
            fallback_provider, fallback_model = _resolve_fallback_fields(raw)
            return ResolvedLLMConfig(
                provider=provider,
                model=model,
                api_key_primary=str(raw.get("api_key_primary") or "")
                or _effective_env_api_key(provider),
                api_key_secondary=str(raw.get("api_key_secondary") or ""),
                base_url=resolve_base_url(provider, raw.get("base_url") or env_settings.llm_base_url),
                source="runtime",
                fallback_provider=fallback_provider,
                fallback_model=fallback_model,
            )
        return ResolvedLLMConfig(
            provider=env_settings.llm_provider,
            model=env_settings.llm_model,
            api_key_primary=_effective_env_api_key(env_settings.llm_provider),
            api_key_secondary="",
            base_url=resolve_base_url(env_settings.llm_provider, env_settings.llm_base_url),
            source="env",
        )

    raw = _load_disk_raw()
    if raw:
        provider = str(raw.get("provider") or env_settings.llm_provider)
        model = normalize_model_id(provider, str(raw.get("model") or env_settings.llm_model))
        # If a saved provider has no stored key but a matching env var exists, use it.
        primary = str(raw.get("api_key_primary") or "") or _effective_env_api_key(provider)
        fallback_provider, fallback_model = _resolve_fallback_fields(raw)
        return ResolvedLLMConfig(
            provider=provider,
            model=model,
            api_key_primary=primary,
            api_key_secondary=str(raw.get("api_key_secondary") or ""),
            base_url=resolve_base_url(provider, raw.get("base_url") or env_settings.llm_base_url),
            source="runtime",
            fallback_provider=fallback_provider,
            fallback_model=fallback_model,
        )
    return ResolvedLLMConfig(
        provider=env_settings.llm_provider,
        model=env_settings.llm_model,
        api_key_primary=_effective_env_api_key(env_settings.llm_provider),
        api_key_secondary="",
        base_url=resolve_base_url(env_settings.llm_provider, env_settings.llm_base_url),
        source="env",
    )


def get_api_keys_for_provider(provider: str) -> tuple[str, str]:
    """Return (primary, secondary) keys for the given provider.

    Stored keys apply only to the configured primary provider; other providers
    use provider-specific environment variables.
    """
    cfg = get_resolved_config()
    if cfg.provider == provider:
        primary = cfg.api_key_primary or _effective_env_api_key(provider)
        return primary, cfg.api_key_secondary
    return _effective_env_api_key(provider), ""


def update_runtime_config(
    *,
    provider: str,
    model: str,
    api_key_primary: str | None = None,
    api_key_secondary: str | None = None,
    clear_primary: bool = False,
    clear_secondary: bool = False,
    base_url: str | None = None,
    fallback_provider: str | None = None,
    fallback_model: str | None = None,
    clear_fallback: bool = False,
) -> ResolvedLLMConfig:
    raw = _load_raw()
    if not raw:
        raw = {
            "provider": env_settings.llm_provider,
            "model": env_settings.llm_model,
            "base_url": env_settings.llm_base_url,
        }
        if _persist_keys_to_disk():
            raw["api_key_primary"] = _effective_env_api_key(env_settings.llm_provider)
            raw["api_key_secondary"] = ""

    raw["provider"] = provider
    raw["model"] = normalize_model_id(provider, model)

    if base_url is not None and str(base_url).strip():
        try:
            validate_outbound_url(str(base_url).strip())
        except UnsafeURLError as exc:
            raise UnsafeURLError(f"Invalid base_url: {exc}") from exc

    resolved_base = resolve_base_url(provider, base_url if base_url is not None else raw.get("base_url"))
    if resolved_base:
        try:
            raw["base_url"] = validate_outbound_url(resolved_base)
        except UnsafeURLError as exc:
            raise UnsafeURLError(f"Invalid base_url: {exc}") from exc
    else:
        raw.pop("base_url", None)

    if clear_fallback:
        raw.pop("fallback_provider", None)
        raw.pop("fallback_model", None)
    else:
        if fallback_provider is not None:
            cleaned = str(fallback_provider).strip()
            if cleaned:
                raw["fallback_provider"] = cleaned
            else:
                raw.pop("fallback_provider", None)
                raw.pop("fallback_model", None)
        if fallback_model is not None and str(fallback_model).strip():
            raw["fallback_model"] = normalize_model_id(
                str(raw.get("fallback_provider") or provider),
                str(fallback_model),
            )

    keys_storable = _persist_keys_to_disk() or secret_box.is_available()
    if keys_storable:
        if clear_primary:
            raw["api_key_primary"] = ""
        elif api_key_primary is not None and api_key_primary.strip():
            raw["api_key_primary"] = api_key_primary.strip()

        if clear_secondary:
            raw["api_key_secondary"] = ""
        elif api_key_secondary is not None and api_key_secondary.strip():
            raw["api_key_secondary"] = api_key_secondary.strip()
    elif any(
        [
            api_key_primary is not None and api_key_primary.strip(),
            api_key_secondary is not None and api_key_secondary.strip(),
            clear_primary,
            clear_secondary,
        ]
    ):
        raise RuntimeConfigPersistDisabledError(
            "API keys cannot be stored in this environment: set "
            "SETTINGS_ENCRYPTION_KEY to store them encrypted in the database, "
            "or set LLM keys via environment variables (e.g. OPENROUTER_API_KEY)."
        )

    _save_raw(raw if keys_storable else _strip_secrets_from_raw(raw))
    return get_resolved_config()


def public_settings_payload(
    *,
    reachable: bool,
    reachable_error: str | None,
    engine_ready: bool,
    generation_ok: bool | None = None,  # None = not tested since last cache window
    generation_error: str | None = None,
    degradation: dict | None = None,
) -> dict:
    cfg = get_resolved_config()
    primary = cfg.api_key_primary
    secondary = cfg.api_key_secondary
    if cfg.source == "env" and cfg.provider == "gemini":
        primary = _effective_env_api_key("gemini")

    _all_recognised = {
        "ollama", "anthropic", "openai", "gemini", "composer",
        "openrouter", "groq", "nvidia", "together", "mistral",
    }
    needs_key = cfg.provider not in {"ollama", "composer"}
    api_key_set = bool(primary)
    secondary_set = bool(secondary)

    active_provider = cfg.provider
    degraded = False
    degradation_message: str | None = None
    if degradation:
        degraded = bool(degradation.get("degraded"))
        active_provider = str(degradation.get("active_provider") or cfg.provider)
        degradation_message = degradation.get("message")

    return {
        "provider": cfg.provider,
        "model": cfg.model,
        "base_url": cfg.base_url,
        "fallback_provider": cfg.fallback_provider,
        "fallback_model": cfg.fallback_model,
        "api_key_set": api_key_set,
        "api_key_primary_set": api_key_set,
        "api_key_secondary_set": secondary_set,
        "api_key_primary_masked": _mask_key(primary),
        "api_key_secondary_masked": _mask_key(secondary),
        "config_source": cfg.source,
        "recognised": cfg.provider in _all_recognised,
        "reachable": reachable,
        "reachable_error": reachable_error,
        "generation_ok": generation_ok,
        "generation_error": generation_error,
        "engine_ready": engine_ready,
        "degraded": degraded,
        "active_provider": active_provider,
        "message": degradation_message,
    }