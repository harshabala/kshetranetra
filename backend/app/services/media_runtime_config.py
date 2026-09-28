"""Admin-editable image and video settings (override env defaults).

Stored in a local JSON file when PERSIST_KEYS_TO_DISK=true, otherwise in the
shared ``provider_settings`` table (kind "media") with Fernet-encrypted keys.
"""

from __future__ import annotations

import json
import logging
import os
from dataclasses import dataclass
from pathlib import Path

from app.config import settings as env_settings
from app.services import provider_settings_store, secret_box
from app.services.url_safety import UnsafeURLError, validate_outbound_url

logger = logging.getLogger(__name__)


class RuntimeConfigPersistDisabledError(Exception):
    """Raised when API keys cannot be written to disk in the current environment."""


def _persist_keys_to_disk() -> bool:
    return env_settings.persist_keys_to_disk

_CONFIG_PATH = Path(__file__).resolve().parents[2] / "data" / "media_runtime_config.json"

_STORE_KIND = "media"
_SECRET_PATHS = (("image", "api_key"), ("video", "api_key"))

_RECOGNISED_IMAGE_PROVIDERS = frozenset({"mock", "openai", "imagen", "flux", "replicate"})
_RECOGNISED_VIDEO_PROVIDERS = frozenset({"mock", "veo", "sora", "fal"})

# Providers listed in settings UI but not yet implemented in generation services.
STUB_IMAGE_PROVIDERS: frozenset[str] = frozenset()
STUB_VIDEO_PROVIDERS: frozenset[str] = frozenset()

_IMAGE_PROVIDER_ENV_KEYS: dict[str, str] = {
    "openai": "OPENAI_API_KEY",
    "imagen": "GOOGLE_API_KEY",
    "flux": "FAL_API_KEY",
    "replicate": "REPLICATE_API_TOKEN",
}

_VIDEO_PROVIDER_ENV_KEYS: dict[str, str] = {
    "veo": "GOOGLE_API_KEY",
    "sora": "OPENAI_API_KEY",
    "fal": "FAL_API_KEY",
}


@dataclass
class ResolvedImageConfig:
    provider: str
    api_key: str
    max_per_session: int
    base_url: str | None
    source: str  # "runtime" | "env"


@dataclass
class ResolvedVideoConfig:
    provider: str
    api_key: str
    max_clips: int
    max_per_user_per_day: int
    base_url: str | None
    source: str  # "runtime" | "env"


def _validate_media_base_url(base_url: str | None) -> str | None:
    if not base_url or not str(base_url).strip():
        return None
    try:
        return validate_outbound_url(str(base_url).strip())
    except UnsafeURLError as exc:
        raise UnsafeURLError(f"Invalid base_url: {exc}") from exc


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


def clear_memory_overlay() -> None:
    """Reset the shared media config back to env defaults (used by tests)."""
    provider_settings_store.delete(_STORE_KIND)


def _keys_storable() -> bool:
    return _persist_keys_to_disk() or secret_box.is_available()


def _strip_secrets_from_raw(data: dict) -> dict:
    cleaned = dict(data)
    image = cleaned.get("image")
    if isinstance(image, dict):
        image_clean = dict(image)
        image_clean.pop("api_key", None)
        cleaned["image"] = image_clean
    video = cleaned.get("video")
    if isinstance(video, dict):
        video_clean = dict(video)
        video_clean.pop("api_key", None)
        cleaned["video"] = video_clean
    return cleaned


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


def _effective_image_env_api_key(provider: str) -> str:
    env_var = _IMAGE_PROVIDER_ENV_KEYS.get(provider)
    if env_var:
        specific = (os.getenv(env_var) or "").strip()
        if specific:
            return specific
    return env_settings.image_api_key


def _effective_video_env_api_key(provider: str) -> str:
    env_var = _VIDEO_PROVIDER_ENV_KEYS.get(provider)
    if env_var:
        specific = (os.getenv(env_var) or "").strip()
        if specific:
            return specific
    return env_settings.video_api_key


def get_resolved_image_config() -> ResolvedImageConfig:
    if not _persist_keys_to_disk():
        raw = provider_settings_store.load(_STORE_KIND)
        image_raw = raw.get("image") if isinstance(raw.get("image"), dict) else {}
        if image_raw:
            provider = str(image_raw.get("provider") or env_settings.image_provider).lower()
            return ResolvedImageConfig(
                provider=provider,
                api_key=str(image_raw.get("api_key") or "")
                or _effective_image_env_api_key(provider),
                max_per_session=env_settings.image_max_per_session,
                base_url=image_raw.get("base_url"),
                source="runtime",
            )
        provider = (env_settings.image_provider or "mock").lower()
        return ResolvedImageConfig(
            provider=provider,
            api_key=_effective_image_env_api_key(provider),
            max_per_session=env_settings.image_max_per_session,
            base_url=None,
            source="env",
        )

    raw = _load_disk_raw()
    image_raw = raw.get("image") if isinstance(raw.get("image"), dict) else {}
    if image_raw:
        provider = str(image_raw.get("provider") or env_settings.image_provider).lower()
        api_key = str(image_raw.get("api_key") or "") or _effective_image_env_api_key(provider)
        return ResolvedImageConfig(
            provider=provider,
            api_key=api_key,
            max_per_session=env_settings.image_max_per_session,
            base_url=image_raw.get("base_url"),
            source="runtime",
        )
    provider = (env_settings.image_provider or "mock").lower()
    return ResolvedImageConfig(
        provider=provider,
        api_key=_effective_image_env_api_key(provider),
        max_per_session=env_settings.image_max_per_session,
        base_url=None,
        source="env",
    )


def get_resolved_video_config() -> ResolvedVideoConfig:
    if not _persist_keys_to_disk():
        raw = provider_settings_store.load(_STORE_KIND)
        video_raw = raw.get("video") if isinstance(raw.get("video"), dict) else {}
        if video_raw:
            provider = str(video_raw.get("provider") or env_settings.video_provider).lower()
            return ResolvedVideoConfig(
                provider=provider,
                api_key=str(video_raw.get("api_key") or "")
                or _effective_video_env_api_key(provider),
                max_clips=env_settings.video_max_clips,
                max_per_user_per_day=env_settings.video_max_per_user_per_day,
                base_url=video_raw.get("base_url"),
                source="runtime",
            )
        provider = (env_settings.video_provider or "mock").lower()
        return ResolvedVideoConfig(
            provider=provider,
            api_key=_effective_video_env_api_key(provider),
            max_clips=env_settings.video_max_clips,
            max_per_user_per_day=env_settings.video_max_per_user_per_day,
            base_url=None,
            source="env",
        )

    raw = _load_disk_raw()
    video_raw = raw.get("video") if isinstance(raw.get("video"), dict) else {}
    if video_raw:
        provider = str(video_raw.get("provider") or env_settings.video_provider).lower()
        api_key = str(video_raw.get("api_key") or "") or _effective_video_env_api_key(provider)
        return ResolvedVideoConfig(
            provider=provider,
            api_key=api_key,
            max_clips=env_settings.video_max_clips,
            max_per_user_per_day=env_settings.video_max_per_user_per_day,
            base_url=video_raw.get("base_url"),
            source="runtime",
        )
    provider = (env_settings.video_provider or "mock").lower()
    return ResolvedVideoConfig(
        provider=provider,
        api_key=_effective_video_env_api_key(provider),
        max_clips=env_settings.video_max_clips,
        max_per_user_per_day=env_settings.video_max_per_user_per_day,
        base_url=None,
        source="env",
    )


def update_image_runtime_config(
    *,
    provider: str,
    api_key: str | None = None,
    clear_key: bool = False,
    base_url: str | None = None,
) -> ResolvedImageConfig:
    raw = _load_raw()
    image_raw = raw.get("image") if isinstance(raw.get("image"), dict) else {}
    if not image_raw:
        provider_env = (env_settings.image_provider or "mock").lower()
        image_raw = {"provider": provider_env}
        if _persist_keys_to_disk():
            image_raw["api_key"] = _effective_image_env_api_key(provider_env)

    image_raw["provider"] = provider.lower()
    if _keys_storable():
        if clear_key:
            image_raw["api_key"] = ""
        elif api_key is not None and api_key.strip():
            image_raw["api_key"] = api_key.strip()

    if base_url is not None:
        validated_base = _validate_media_base_url(base_url)
        if validated_base:
            image_raw["base_url"] = validated_base
        else:
            image_raw.pop("base_url", None)

    raw["image"] = image_raw
    if not _keys_storable() and ((api_key is not None and api_key.strip()) or clear_key):
        raise RuntimeConfigPersistDisabledError(
            "Image API keys cannot be stored in this environment: set "
            "SETTINGS_ENCRYPTION_KEY to store them encrypted in the database, "
            "or set keys via environment variables."
        )

    _save_raw(raw if _keys_storable() else _strip_secrets_from_raw(raw))
    return get_resolved_image_config()


def update_video_runtime_config(
    *,
    provider: str,
    api_key: str | None = None,
    clear_key: bool = False,
    base_url: str | None = None,
) -> ResolvedVideoConfig:
    raw = _load_raw()
    video_raw = raw.get("video") if isinstance(raw.get("video"), dict) else {}
    if not video_raw:
        provider_env = (env_settings.video_provider or "mock").lower()
        video_raw = {"provider": provider_env}
        if _persist_keys_to_disk():
            video_raw["api_key"] = _effective_video_env_api_key(provider_env)

    video_raw["provider"] = provider.lower()
    if _keys_storable():
        if clear_key:
            video_raw["api_key"] = ""
        elif api_key is not None and api_key.strip():
            video_raw["api_key"] = api_key.strip()

    if base_url is not None:
        validated_base = _validate_media_base_url(base_url)
        if validated_base:
            video_raw["base_url"] = validated_base
        else:
            video_raw.pop("base_url", None)

    raw["video"] = video_raw
    if not _keys_storable() and ((api_key is not None and api_key.strip()) or clear_key):
        raise RuntimeConfigPersistDisabledError(
            "Video API keys cannot be stored in this environment: set "
            "SETTINGS_ENCRYPTION_KEY to store them encrypted in the database, "
            "or set keys via environment variables."
        )

    _save_raw(raw if _keys_storable() else _strip_secrets_from_raw(raw))
    return get_resolved_video_config()


def is_image_provider_wired(provider: str) -> bool:
    """Return True when the backend image service implements this provider."""
    if provider == "mock":
        return True
    return provider in _RECOGNISED_IMAGE_PROVIDERS and provider not in STUB_IMAGE_PROVIDERS


def is_video_provider_wired(provider: str) -> bool:
    """Return True when the backend video service implements this provider."""
    if provider == "mock":
        return True
    return provider in _RECOGNISED_VIDEO_PROVIDERS and provider not in STUB_VIDEO_PROVIDERS


def _media_status(
    *,
    provider: str,
    api_key: str,
    recognised: bool,
    provider_wired: bool,
) -> str:
    if provider == "mock":
        return "ready"
    if not recognised:
        return "unsupported_provider"
    if not provider_wired:
        return "provider_not_wired"
    if not api_key:
        return "api_key_required"
    return "ready"


def public_image_settings_payload() -> dict:
    cfg = get_resolved_image_config()
    api_key_set = bool(cfg.api_key) or cfg.provider == "mock"
    provider_wired = is_image_provider_wired(cfg.provider)
    status = _media_status(
        provider=cfg.provider,
        api_key=cfg.api_key,
        recognised=cfg.provider in _RECOGNISED_IMAGE_PROVIDERS,
        provider_wired=provider_wired,
    )
    return {
        "provider": cfg.provider,
        "base_url": cfg.base_url,
        "api_key_set": api_key_set,
        "api_key_masked": _mask_key(cfg.api_key),
        "max_per_session": cfg.max_per_session,
        "config_source": cfg.source,
        "recognised": cfg.provider in _RECOGNISED_IMAGE_PROVIDERS,
        "provider_wired": provider_wired,
        "status": status,
        "media_ready": status == "ready",
    }


def public_video_settings_payload() -> dict:
    cfg = get_resolved_video_config()
    api_key_set = bool(cfg.api_key) or cfg.provider == "mock"
    provider_wired = is_video_provider_wired(cfg.provider)
    status = _media_status(
        provider=cfg.provider,
        api_key=cfg.api_key,
        recognised=cfg.provider in _RECOGNISED_VIDEO_PROVIDERS,
        provider_wired=provider_wired,
    )
    return {
        "provider": cfg.provider,
        "base_url": cfg.base_url,
        "api_key_set": api_key_set,
        "api_key_masked": _mask_key(cfg.api_key),
        "max_clips": cfg.max_clips,
        "max_per_user_per_day": cfg.max_per_user_per_day,
        "config_source": cfg.source,
        "recognised": cfg.provider in _RECOGNISED_VIDEO_PROVIDERS,
        "provider_wired": provider_wired,
        "status": status,
        "media_ready": status == "ready",
    }