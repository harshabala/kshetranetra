"""User-editable image and video settings persisted on disk (overrides env defaults)."""

from __future__ import annotations

import json
import os
from dataclasses import dataclass
from pathlib import Path

from app.config import settings as env_settings

_CONFIG_PATH = Path(__file__).resolve().parents[2] / "data" / "media_runtime_config.json"

_RECOGNISED_IMAGE_PROVIDERS = frozenset({"mock", "openai", "imagen", "flux", "replicate"})
_RECOGNISED_VIDEO_PROVIDERS = frozenset({"mock", "veo", "sora", "fal"})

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
    source: str  # "runtime" | "env"


@dataclass
class ResolvedVideoConfig:
    provider: str
    api_key: str
    max_clips: int
    max_per_user_per_day: int
    source: str  # "runtime" | "env"


def _mask_key(key: str) -> str | None:
    if not key:
        return None
    if len(key) <= 8:
        return "••••••••"
    return f"{key[:4]}••••{key[-4:]}"


def _load_raw() -> dict:
    if not _CONFIG_PATH.exists():
        return {}
    try:
        with _CONFIG_PATH.open(encoding="utf-8") as f:
            data = json.load(f)
        return data if isinstance(data, dict) else {}
    except (json.JSONDecodeError, OSError):
        return {}


def _save_raw(data: dict) -> None:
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
    raw = _load_raw()
    image_raw = raw.get("image") if isinstance(raw.get("image"), dict) else {}
    if image_raw:
        provider = str(image_raw.get("provider") or env_settings.image_provider).lower()
        api_key = str(image_raw.get("api_key") or "") or _effective_image_env_api_key(provider)
        return ResolvedImageConfig(
            provider=provider,
            api_key=api_key,
            max_per_session=env_settings.image_max_per_session,
            source="runtime",
        )
    provider = (env_settings.image_provider or "mock").lower()
    return ResolvedImageConfig(
        provider=provider,
        api_key=_effective_image_env_api_key(provider),
        max_per_session=env_settings.image_max_per_session,
        source="env",
    )


def get_resolved_video_config() -> ResolvedVideoConfig:
    raw = _load_raw()
    video_raw = raw.get("video") if isinstance(raw.get("video"), dict) else {}
    if video_raw:
        provider = str(video_raw.get("provider") or env_settings.video_provider).lower()
        api_key = str(video_raw.get("api_key") or "") or _effective_video_env_api_key(provider)
        return ResolvedVideoConfig(
            provider=provider,
            api_key=api_key,
            max_clips=env_settings.video_max_clips,
            max_per_user_per_day=env_settings.video_max_per_user_per_day,
            source="runtime",
        )
    provider = (env_settings.video_provider or "mock").lower()
    return ResolvedVideoConfig(
        provider=provider,
        api_key=_effective_video_env_api_key(provider),
        max_clips=env_settings.video_max_clips,
        max_per_user_per_day=env_settings.video_max_per_user_per_day,
        source="env",
    )


def update_image_runtime_config(
    *,
    provider: str,
    api_key: str | None = None,
    clear_key: bool = False,
) -> ResolvedImageConfig:
    raw = _load_raw()
    image_raw = raw.get("image") if isinstance(raw.get("image"), dict) else {}
    if not image_raw:
        provider_env = (env_settings.image_provider or "mock").lower()
        image_raw = {
            "provider": provider_env,
            "api_key": _effective_image_env_api_key(provider_env),
        }

    image_raw["provider"] = provider.lower()
    if clear_key:
        image_raw["api_key"] = ""
    elif api_key is not None and api_key.strip():
        image_raw["api_key"] = api_key.strip()

    raw["image"] = image_raw
    _save_raw(raw)
    return get_resolved_image_config()


def update_video_runtime_config(
    *,
    provider: str,
    api_key: str | None = None,
    clear_key: bool = False,
) -> ResolvedVideoConfig:
    raw = _load_raw()
    video_raw = raw.get("video") if isinstance(raw.get("video"), dict) else {}
    if not video_raw:
        provider_env = (env_settings.video_provider or "mock").lower()
        video_raw = {
            "provider": provider_env,
            "api_key": _effective_video_env_api_key(provider_env),
        }

    video_raw["provider"] = provider.lower()
    if clear_key:
        video_raw["api_key"] = ""
    elif api_key is not None and api_key.strip():
        video_raw["api_key"] = api_key.strip()

    raw["video"] = video_raw
    _save_raw(raw)
    return get_resolved_video_config()


def _media_status(*, provider: str, api_key: str, recognised: bool) -> str:
    if provider == "mock":
        return "ready"
    if not recognised:
        return "unsupported_provider"
    if not api_key:
        return "api_key_required"
    return "ready"


def public_image_settings_payload() -> dict:
    cfg = get_resolved_image_config()
    api_key_set = bool(cfg.api_key) or cfg.provider == "mock"
    status = _media_status(
        provider=cfg.provider,
        api_key=cfg.api_key,
        recognised=cfg.provider in _RECOGNISED_IMAGE_PROVIDERS,
    )
    return {
        "provider": cfg.provider,
        "api_key_set": api_key_set,
        "api_key_masked": _mask_key(cfg.api_key),
        "max_per_session": cfg.max_per_session,
        "config_source": cfg.source,
        "recognised": cfg.provider in _RECOGNISED_IMAGE_PROVIDERS,
        "status": status,
        "media_ready": status == "ready",
    }


def public_video_settings_payload() -> dict:
    cfg = get_resolved_video_config()
    api_key_set = bool(cfg.api_key) or cfg.provider == "mock"
    status = _media_status(
        provider=cfg.provider,
        api_key=cfg.api_key,
        recognised=cfg.provider in _RECOGNISED_VIDEO_PROVIDERS,
    )
    return {
        "provider": cfg.provider,
        "api_key_set": api_key_set,
        "api_key_masked": _mask_key(cfg.api_key),
        "max_clips": cfg.max_clips,
        "max_per_user_per_day": cfg.max_per_user_per_day,
        "config_source": cfg.source,
        "recognised": cfg.provider in _RECOGNISED_VIDEO_PROVIDERS,
        "status": status,
        "media_ready": status == "ready",
    }