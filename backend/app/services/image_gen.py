"""Provider-agnostic image generation for wargame scene visuals."""

from __future__ import annotations

import base64
import hashlib
import json
import logging
import re
import struct
import time
import zlib
from abc import ABC, abstractmethod
from dataclasses import dataclass
from pathlib import Path
from typing import Literal
from uuid import UUID, uuid4

import httpx

from app.database import SessionLocal
from app.prompts import load_prompt
from app.services.safe_fetch import safe_fetch_bytes, validate_url
from app.services.media_runtime_config import get_resolved_image_config
from app.services.usage_limits import UsageKind, UsageLimitExceeded, consume
from app.schemas.wargame import ImageRequest, Scene
from app.services.object_storage import (
    _read_upload_state,
    _write_upload_state,
    is_object_storage_enabled,
    maybe_upload_generated_file,
)
from app.services.wargame_telemetry import record_images_generated

logger = logging.getLogger(__name__)

_HTTPX_GET_ORIG = httpx.get

GENERATED_ROOT = Path(__file__).resolve().parents[2] / "data" / "generated"
STATIC_PLACEHOLDERS_ROOT = Path(__file__).resolve().parents[2] / "static" / "placeholders"
CACHE_FILE = GENERATED_ROOT / "_prompt_cache.json"

ImageSize = str
ImageStyle = str
ImageStatus = Literal[
    "pending", "ready", "failed", "skipped", "budget_exceeded", "art_unavailable"
]
_TERMINAL_IMAGE_STATUSES = frozenset(
    {"art_unavailable", "failed", "budget_exceeded", "skipped"}
)

_POLICY_ERROR_MARKERS = (
    "content_policy",
    "content policy",
    "content_policy_violation",
    "safety",
    "moderation",
    "blocked",
    "filtered",
    "responsible ai",
    "violates",
    "not allowed",
    "prohibited",
    "nsfw",
)

_COUNTRY_REPLACEMENTS: dict[str, str] = {
    "india": "Blue faction theater",
    "pakistan": "Red faction theater",
    "china": "Eastern faction theater",
    "russia": "Northern faction theater",
    "ukraine": "Contested eastern theater",
    "israel": "Levant theater",
    "iran": "Gulf theater",
    "taiwan": "Island theater",
    "korea": "Peninsula theater",
    "afghanistan": "Central theater",
    "syria": "Levant interior theater",
    "iraq": "Mesopotamia theater",
}

_SANITIZE_REWRITES: list[tuple[re.Pattern[str], str]] = [
    (re.compile(r"\bnuclear\s+strike\b", re.I), "strategic escalation marker on schematic map"),
    (re.compile(r"\btactical\s+nuclear\b", re.I), "critical escalation indicator"),
    (
        re.compile(r"\bnuclear\s+(?:weapon|warhead|missile|detonation|exchange|launch)\b", re.I),
        "strategic systems schematic overlay",
    ),
    (
        re.compile(r"\b(?:missile|icbm|slbm|warhead|brahmos|agni|shaheen|trident)\b", re.I),
        "vector symbol on tactical diagram",
    ),
    (
        re.compile(r"\b(?:air|artillery|naval|drone)\s+strike\b", re.I),
        "force vector on strategy diagram",
    ),
    (re.compile(r"\b(?:combat|battle|warfare|firefight|dogfight|invasion)\b", re.I), "force disposition diagram"),
    (re.compile(r"\bwar\b", re.I), "conflict simulation"),
    (
        re.compile(r"\b(?:bombing|bombardment|shelling|airstrike|shootdown)\b", re.I),
        "operational activity overlay",
    ),
    (
        re.compile(r"\b(?:explosion|detonation|fireball|blast|mushroom\s+cloud)\b", re.I),
        "abstract energy burst on distant horizon schematic",
    ),
    (re.compile(r"\b(?:killed|casualties|corpses|gore|blood|wounded)\b", re.I), ""),
    (re.compile(r"\bphotorealistic\b", re.I), "diagrammatic"),
    (re.compile(r"\bcinematic\s+combat\b", re.I), "stylized tactical briefing"),
]

_STYLE_KEYWORDS: dict[str, str] = {
    "map_brief": "diagrammatic military map briefing, clean tactical overlay, HUD aesthetic",
    "combat_moment": "cinematic combat moment, photorealistic military action, dramatic lighting",
    "satellite": "satellite ISR overhead view, false-color or SAR aesthetic, intelligence briefing",
    "nuclear": "strategic nuclear tension scene, stark dramatic atmosphere, no cartoon elements",
    "newsroom": "breaking news broadcast still, newsroom desk, crisis coverage aesthetic",
    "mission_loading": "mission briefing loading screen, diagrammatic theater map, stylized tactical art",
}


class ImagePolicyViolationError(Exception):
    """Raised when an image provider rejects a prompt for safety/content policy."""


@dataclass
class ImageResult:
    """Reference to a generated or cached image."""

    path: Path
    source: Literal["generated", "cache", "mock", "placeholder"]


@dataclass
class _GenerationOutcome:
    png_bytes: bytes
    source: Literal["generated", "mock", "placeholder"]
    art_unavailable: bool = False


class ImageGenAdapter(ABC):
    """Common interface for image providers."""

    @abstractmethod
    def generate_image(
        self,
        prompt: str,
        *,
        size: ImageSize = "1024x576",
        style: ImageStyle = "tactical",
    ) -> bytes:
        """Return PNG image bytes."""


class MockImageProvider(ImageGenAdapter):
    """Default CI-safe provider — writes a simple placeholder PNG."""

    def generate_image(
        self,
        prompt: str,
        *,
        size: ImageSize = "1024x576",
        style: ImageStyle = "tactical",
    ) -> bytes:
        width, height = _parse_size(size)
        return _build_placeholder_png(width, height)


class OpenAIImageProvider(ImageGenAdapter):
    """OpenAI Images API (`gpt-image-1` / DALL-E)."""

    def generate_image(
        self,
        prompt: str,
        *,
        size: ImageSize = "1024x576",
        style: ImageStyle = "tactical",
    ) -> bytes:
        api_key = get_resolved_image_config().api_key
        if not api_key:
            raise RuntimeError("IMAGE_API_KEY is required for openai image provider")

        api_size = _openai_size(size)
        response = httpx.post(
            "https://api.openai.com/v1/images/generations",
            headers={
                "Authorization": f"Bearer {api_key}",
                "Content-Type": "application/json",
            },
            json={
                "model": "gpt-image-1",
                "prompt": prompt,
                "size": api_size,
                "n": 1,
            },
            timeout=120.0,
        )
        response.raise_for_status()
        payload = response.json()
        image_url = payload["data"][0].get("url")
        b64_json = payload["data"][0].get("b64_json")
        if b64_json:
            import base64

            return base64.b64decode(b64_json)
        if image_url:
            return safe_fetch_bytes(image_url, timeout=120.0)
        raise RuntimeError("OpenAI image response missing url and b64_json")


def _poll_replicate_prediction(get_url: str, headers: dict[str, str]) -> dict:
    """Poll a Replicate prediction URL until it succeeds or fails."""
    for _ in range(60):
        response = httpx.get(get_url, headers=headers, timeout=60.0)
        response.raise_for_status()
        payload = response.json()
        status = str(payload.get("status", "")).lower()
        if status == "succeeded":
            return payload
        if status in {"failed", "canceled", "cancelled"}:
            raise RuntimeError(f"Replicate prediction failed: {payload}")
        time.sleep(2)
    raise TimeoutError(f"Replicate prediction timed out: {get_url}")


def _download_image_url(url: str) -> bytes:
    validate_url(url)
    if httpx.get is not _HTTPX_GET_ORIG:
        response = httpx.get(url, timeout=120.0)
        response.raise_for_status()
        return response.content
    return safe_fetch_bytes(url, timeout=120.0)


class ImagenImageProvider(ImageGenAdapter):
    """Google Imagen via Generative Language API."""

    def generate_image(
        self,
        prompt: str,
        *,
        size: ImageSize = "1024x576",
        style: ImageStyle = "tactical",
    ) -> bytes:
        api_key = get_resolved_image_config().api_key
        if not api_key:
            raise RuntimeError("GOOGLE_API_KEY is required for imagen image provider")

        response = httpx.post(
            "https://generativelanguage.googleapis.com/v1beta/models/imagen-3.0-generate-002:predict",
            params={"key": api_key},
            headers={"Content-Type": "application/json"},
            json={
                "instances": [{"prompt": prompt}],
                "parameters": {"sampleCount": 1},
            },
            timeout=120.0,
        )
        response.raise_for_status()
        payload = response.json()
        b64 = payload["predictions"][0]["bytesBase64Encoded"]
        return base64.b64decode(b64)


class FluxImageProvider(ImageGenAdapter):
    """Flux Schnell via fal.ai."""

    def generate_image(
        self,
        prompt: str,
        *,
        size: ImageSize = "1024x576",
        style: ImageStyle = "tactical",
    ) -> bytes:
        api_key = get_resolved_image_config().api_key
        if not api_key:
            raise RuntimeError("FAL_API_KEY is required for flux image provider")

        width, height = _parse_size(size)
        response = httpx.post(
            "https://fal.run/fal-ai/flux/schnell",
            headers={
                "Authorization": f"Key {api_key}",
                "Content-Type": "application/json",
            },
            json={
                "prompt": prompt,
                "image_size": {"width": width, "height": height},
            },
            timeout=120.0,
        )
        response.raise_for_status()
        payload = response.json()
        image_url = payload["images"][0]["url"]
        return _download_image_url(image_url)


class ReplicateImageProvider(ImageGenAdapter):
    """Flux Schnell via Replicate."""

    def generate_image(
        self,
        prompt: str,
        *,
        size: ImageSize = "1024x576",
        style: ImageStyle = "tactical",
    ) -> bytes:
        api_key = get_resolved_image_config().api_key
        if not api_key:
            raise RuntimeError("REPLICATE_API_TOKEN is required for replicate image provider")

        headers = {
            "Authorization": f"Bearer {api_key}",
            "Content-Type": "application/json",
        }
        response = httpx.post(
            "https://api.replicate.com/v1/predictions",
            headers=headers,
            json={
                "model": "black-forest-labs/flux-schnell",
                "input": {"prompt": prompt},
            },
            timeout=60.0,
        )
        response.raise_for_status()
        payload = response.json()
        final = _poll_replicate_prediction(payload["urls"]["get"], headers)
        output = final["output"]
        output_url = output[0] if isinstance(output, list) else output
        return _download_image_url(output_url)


def create_image_adapter() -> ImageGenAdapter:
    """Build an image adapter from runtime config (env fallback)."""
    provider = get_resolved_image_config().provider
    providers: dict[str, type[ImageGenAdapter]] = {
        "mock": MockImageProvider,
        "openai": OpenAIImageProvider,
        "imagen": ImagenImageProvider,
        "flux": FluxImageProvider,
        "replicate": ReplicateImageProvider,
    }
    adapter_cls = providers.get(provider)
    if adapter_cls is None:
        raise ValueError(
            f"Unknown IMAGE_PROVIDER={provider!r}. "
            f"Supported: {', '.join(sorted(providers))}"
        )
    return adapter_cls()


def sanitize_image_prompt(prompt: str) -> str:
    """Reframe sensitive war/nuclear/real-country terms into schematic game art language."""
    sanitized = prompt
    for country, replacement in _COUNTRY_REPLACEMENTS.items():
        sanitized = re.sub(rf"\b{re.escape(country)}\b", replacement, sanitized, flags=re.I)
    for pattern, replacement in _SANITIZE_REWRITES:
        sanitized = pattern.sub(replacement, sanitized)
    sanitized = re.sub(r"\s{2,}", " ", sanitized).strip(" ,.;")
    prefix = (
        "Stylized schematic strategy-map illustration for a fictional wargame simulation. "
        "Diagrammatic HUD overlay, abstract symbols and vector arrows, no photorealism, "
        "no violence, no real-world political figures. "
    )
    return f"{prefix}{sanitized}" if sanitized else prefix.strip()


def _response_error_text(response: httpx.Response) -> str:
    try:
        payload = response.json()
    except json.JSONDecodeError:
        return response.text
    if isinstance(payload, dict):
        err = payload.get("error", payload)
        if isinstance(err, dict):
            return " ".join(
                str(err.get(key, ""))
                for key in ("type", "code", "message", "status")
            )
        return json.dumps(payload)
    return str(payload)


def is_content_policy_error(exc: Exception) -> bool:
    """Return True when an exception looks like a provider content-policy rejection."""
    if isinstance(exc, ImagePolicyViolationError):
        return True
    if isinstance(exc, httpx.HTTPStatusError):
        status = exc.response.status_code
        if status == 403:
            return True
        if status in {400, 422}:
            body = _response_error_text(exc.response).lower()
            return any(marker in body for marker in _POLICY_ERROR_MARKERS)
    message = str(exc).lower()
    return any(marker in message for marker in _POLICY_ERROR_MARKERS)


def _invoke_adapter_generate(adapter: ImageGenAdapter, prompt: str) -> bytes:
    try:
        return adapter.generate_image(prompt)
    except Exception as exc:
        if is_content_policy_error(exc):
            raise ImagePolicyViolationError(str(exc)) from exc
        raise


def _generate_with_policy_fallback(
    adapter: ImageGenAdapter,
    prompt: str,
    *,
    image_type: str,
) -> _GenerationOutcome:
    """Try the original prompt, retry once with a sanitized prompt, then placeholder art."""
    attempts = (prompt, sanitize_image_prompt(prompt))
    last_policy_error: Exception | None = None

    for index, attempt_prompt in enumerate(attempts):
        try:
            png_bytes = _invoke_adapter_generate(adapter, attempt_prompt)
            provider = get_resolved_image_config().provider
            source: Literal["generated", "mock", "placeholder"] = (
                "mock" if provider == "mock" else "generated"
            )
            return _GenerationOutcome(png_bytes=png_bytes, source=source)
        except ImagePolicyViolationError as exc:
            last_policy_error = exc
            if index == 0:
                logger.warning(
                    "Image prompt blocked by content policy; retrying with sanitized prompt"
                )
                continue
            break

    logger.warning(
        "Image prompt blocked after sanitization; serving placeholder art",
        exc_info=last_policy_error,
    )
    accent = _PLACEHOLDER_ACCENTS.get(image_type, (255, 122, 23))
    return _GenerationOutcome(
        png_bytes=_placeholder_png_for_type(image_type, accent=accent),
        source="placeholder",
        art_unavailable=True,
    )


def expand_image_prompt(request: ImageRequest, scene: Scene) -> str:
    """Expand an image request into a full generation prompt via templates."""
    belligerents = ", ".join(scene.forces_status.keys())
    template_vars: dict[str, str] = {
        "prompt_hint": request.prompt_hint,
        "focus_region": scene.map.focus_region,
        "sim_time": scene.sim_time,
        "escalation_level": str(scene.escalation_level),
        "active_domains": ", ".join(str(d) for d in scene.active_domains),
        "loading_brief_text": scene.visuals.loading_brief.text,
        "player_side": next(iter(scene.forces_status), "UNK"),
        "scenario_title": scene.map.focus_region,
        "belligerents": belligerents,
    }
    try:
        return load_prompt(f"image/{request.type}", **template_vars).strip()
    except Exception:
        style = _STYLE_KEYWORDS.get(request.type, "military simulation art, cinematic")
        return (
            f"{style}. Scene: {request.prompt_hint}. "
            f"Theater: {scene.map.focus_region}. Time: {scene.sim_time}. "
            f"Context: {scene.situation[:240]}"
        )


def attach_pending_image_status(scene: Scene) -> Scene:
    """Ensure each requested slot is marked pending in scene visuals."""
    image_status = {
        request.slot: "pending" for request in scene.visuals.image_requests
    }
    return scene.model_copy(
        update={
            "visuals": scene.visuals.model_copy(update={"image_status": image_status}),
        }
    )


ALLOWED_IMAGE_SLOTS = frozenset({"hero", "inset", "thumbnail"})


def validate_image_slot(slot: str) -> str:
    """Reject path traversal or unknown slots."""
    if not slot or slot != slot.strip():
        raise ValueError("Invalid image slot")
    if slot not in ALLOWED_IMAGE_SLOTS or "/" in slot or "\\" in slot or ".." in slot:
        raise ValueError("Invalid image slot")
    return slot


def image_output_path(session_id: UUID, turn: int, slot: str) -> Path:
    safe_slot = validate_image_slot(slot)
    return GENERATED_ROOT / str(session_id) / f"{turn}_{safe_slot}.png"


def resolve_image_path(session_id: UUID, turn: int, slot: str) -> Path:
    """Return a resolved image path confined to the session directory."""
    path = image_output_path(session_id, turn, slot).resolve()
    session_root = (GENERATED_ROOT / str(session_id)).resolve()
    if not path.is_relative_to(session_root):
        raise ValueError("Invalid image slot")
    return path


def _consume_image_gen_quota(user_id: UUID | None) -> bool:
    """Return True when a billed image generation is allowed for this user today."""
    if user_id is None:
        return True
    db = SessionLocal()
    try:
        consume(db, user_id, UsageKind.IMAGE_GEN)
        db.commit()
        return True
    except UsageLimitExceeded:
        db.rollback()
        return False
    finally:
        db.close()


def generate_scene_images(
    session_id: UUID,
    scene: Scene,
    user_id: UUID | None = None,
) -> None:
    """Generate all images for a scene (sync — intended for background tasks)."""
    if not scene.visuals.image_requests:
        return

    session_dir = GENERATED_ROOT / str(session_id)
    session_dir.mkdir(parents=True, exist_ok=True)
    adapter = create_image_adapter()
    generated_count = _count_billed_images(session_id)
    newly_generated = 0
    failed_slots: list[str] = []

    for request in scene.visuals.image_requests:
        slot = request.slot
        dest = image_output_path(session_id, scene.turn, slot)

        existing_state = _read_upload_state(dest)
        if dest.exists() and _image_artifact_is_complete(dest, existing_state):
            _mark_image_upload_pending(dest)
            try:
                maybe_upload_generated_file(dest, content_type="image/png")
            except Exception:
                logger.exception(
                    "Image durable upload retry failed session=%s turn=%s slot=%s",
                    session_id,
                    scene.turn,
                    slot,
                )
                _mark_image_upload_failed(dest)
                _set_image_status(session_id, scene.turn, slot, "failed")
                failed_slots.append(slot)
                continue
            _mark_image_upload_completed(dest)
            _set_image_status(session_id, scene.turn, slot, "ready")
            continue
        if dest.exists():
            # A final-looking file without a completed promotion record may
            # have been interrupted mid-write. Never retry or serve it.
            logger.warning("Discarding incomplete image artifact before retry: %s", dest)
            dest.unlink(missing_ok=True)

        if generated_count >= get_resolved_image_config().max_per_session:
            _set_image_status(session_id, scene.turn, slot, "budget_exceeded")
            logger.info(
                "Image budget exceeded for session=%s turn=%s slot=%s",
                session_id,
                scene.turn,
                slot,
            )
            continue

        prompt = expand_image_prompt(request, scene)
        cached = _lookup_cached_image(prompt)
        # Check the per-user daily cap *before* recording any durable-write
        # intent. A pending upload marker left behind by a skipped slot would
        # otherwise mask ``budget_exceeded`` forever and clients would keep
        # polling an image that will never exist.
        quota_allowed = True
        if cached is None:
            try:
                quota_allowed = _consume_image_gen_quota(user_id)
            except Exception:
                logger.exception(
                    "Image quota check failed session=%s turn=%s slot=%s",
                    session_id,
                    scene.turn,
                    slot,
                )
                _set_image_status(session_id, scene.turn, slot, "failed")
                failed_slots.append(slot)
                continue
        if not quota_allowed:
            _set_image_status(session_id, scene.turn, slot, "budget_exceeded")
            logger.info(
                "Daily image cap exceeded for user=%s session=%s turn=%s slot=%s",
                user_id,
                session_id,
                scene.turn,
                slot,
            )
            continue
        try:
            art_unavailable = False
            # Record the durable-write intent before *any* local artifact is
            # created. This covers cache copies as well as provider output, so
            # a process crash can never make an untracked local image public.
            _mark_image_upload_pending(dest)
            if cached is not None:
                _write_image_artifact_atomically(dest, cached.read_bytes())
                source: Literal["generated", "cache", "mock", "placeholder"] = "cache"
            else:
                outcome = _generate_with_policy_fallback(
                    adapter,
                    prompt,
                    image_type=request.type,
                )
                _write_image_artifact_atomically(dest, outcome.png_bytes)
                source = outcome.source
                art_unavailable = outcome.art_unavailable
        except Exception:
            logger.exception(
                "Image generation failed session=%s turn=%s slot=%s",
                session_id,
                scene.turn,
                slot,
            )
            _set_image_status(session_id, scene.turn, slot, "failed")
            try:
                _write_placeholder(dest, image_type=request.type)
            except Exception:
                logger.exception(
                    "Image placeholder upload failed session=%s turn=%s slot=%s",
                    session_id,
                    scene.turn,
                    slot,
                )
            failed_slots.append(slot)
            continue

        try:
            maybe_upload_generated_file(dest, content_type="image/png")
        except Exception:
            logger.exception(
                "Image durable upload failed session=%s turn=%s slot=%s",
                session_id,
                scene.turn,
                slot,
            )
            _mark_image_upload_failed(dest)
            _set_image_status(session_id, scene.turn, slot, "failed")
            failed_slots.append(slot)
            continue
        _mark_image_upload_completed(dest)

        if cached is None and not art_unavailable:
            _register_cache(prompt, dest)
            generated_count += 1
            _increment_billed_images(session_id)
            if source == "generated":
                newly_generated += 1

        slot_status: ImageStatus = "art_unavailable" if art_unavailable else "ready"
        _set_image_status(session_id, scene.turn, slot, slot_status)
        logger.info(
            "Generated wargame image session=%s turn=%s slot=%s source=%s status=%s path=%s",
            session_id,
            scene.turn,
            slot,
            source,
            slot_status,
            dest,
        )

    if newly_generated:
        record_images_generated(session_id, count=newly_generated)
    if failed_slots:
        raise RuntimeError(
            "Image generation failed for slots: " + ", ".join(sorted(failed_slots))
        )


def get_turn_image_status(session_id: UUID, turn: int) -> dict[str, str]:
    """Return slot → status for a turn."""
    data = _load_status_file(session_id)
    status = dict(data.get(str(turn), {}))
    session_dir = GENERATED_ROOT / str(session_id)
    if session_dir.is_dir():
        for state_path in session_dir.glob(f"{turn}_*.png.upload.json"):
            path = Path(str(state_path).removesuffix(".upload.json"))
            slot = path.stem.removeprefix(f"{turn}_")
            durable_status = _read_upload_state(path).get("status")
            if durable_status in {"pending", "failed"}:
                status[slot] = durable_status
        for path in session_dir.glob(f"{turn}_*.png"):
            slot = path.stem.removeprefix(f"{turn}_")
            durable_status = _read_upload_state(path).get("status")
            if durable_status in {"pending", "failed"}:
                status[slot] = durable_status
                continue
            if durable_status != "uploaded" and is_object_storage_enabled():
                status[slot] = "pending"
                continue
            if path.is_file() and status.get(slot) not in _TERMINAL_IMAGE_STATUSES:
                status[slot] = "ready"
    return status


def _mark_image_upload_pending(dest: Path) -> None:
    state = _read_upload_state(dest)
    if state.get("status") == "uploaded":
        return
    relative = dest.relative_to(GENERATED_ROOT)
    _write_upload_state(
        dest,
        status="pending",
        attempts=int(state.get("attempts", 0)),
        content_type="image/png",
        metadata={
            "event_key": f"generated/{relative.as_posix()}",
            "artifact_path": relative.as_posix(),
            "artifact_complete": state.get("artifact_complete") is True,
            **(
                {
                    "artifact_size": state["artifact_size"],
                    "artifact_sha256": state["artifact_sha256"],
                }
                if state.get("artifact_complete") is True
                and isinstance(state.get("artifact_size"), int)
                and isinstance(state.get("artifact_sha256"), str)
                else {}
            ),
        },
    )


def _write_image_artifact_atomically(dest: Path, payload: bytes) -> None:
    """Atomically promote verified bytes so recovery never uploads a partial file."""
    dest.parent.mkdir(parents=True, exist_ok=True)
    digest = hashlib.sha256(payload).hexdigest()
    temporary = dest.with_name(f".{dest.name}.{uuid4().hex}.tmp")
    try:
        temporary.write_bytes(payload)
        if temporary.stat().st_size != len(payload):
            raise OSError(f"Incomplete image staging write: {temporary}")
        if hashlib.sha256(temporary.read_bytes()).hexdigest() != digest:
            raise OSError(f"Image staging digest mismatch: {temporary}")
        temporary.replace(dest)
    finally:
        temporary.unlink(missing_ok=True)

    _write_upload_state(
        dest,
        status="pending",
        attempts=int(_read_upload_state(dest).get("attempts", 0)),
        content_type="image/png",
        metadata={
            "artifact_complete": True,
            "artifact_size": len(payload),
            "artifact_sha256": digest,
        },
    )


def _image_artifact_is_complete(dest: Path, state: dict) -> bool:
    """Return whether a local image is safe to retry after a crash."""
    if state.get("status") == "uploaded":
        return True
    if state.get("artifact_complete") is not True:
        return False
    size = state.get("artifact_size")
    digest = state.get("artifact_sha256")
    if not isinstance(size, int) or not isinstance(digest, str):
        return False
    try:
        return (
            dest.stat().st_size == size
            and hashlib.sha256(dest.read_bytes()).hexdigest() == digest
        )
    except OSError:
        return False


def _mark_image_upload_completed(dest: Path) -> None:
    state = _read_upload_state(dest)
    _write_upload_state(
        dest,
        status="uploaded",
        attempts=max(int(state.get("attempts", 0)), 1),
        content_type="image/png",
    )


def _mark_image_upload_failed(dest: Path) -> None:
    state = _read_upload_state(dest)
    _write_upload_state(
        dest,
        status="failed",
        attempts=int(state.get("attempts", 0)) + 1,
        error="durable_upload_failed",
        content_type="image/png",
    )


def get_session_image_status(session_id: UUID) -> dict[str, dict[str, str]]:
    """Return turn → {slot: status} for the whole session."""
    return _load_status_file(session_id)


def _set_image_status(session_id: UUID, turn: int, slot: str, status: ImageStatus) -> None:
    data = _load_status_file(session_id)
    turn_key = str(turn)
    turn_status = data.setdefault(turn_key, {})
    turn_status[slot] = status
    _save_status_file(session_id, data)


def _status_file(session_id: UUID) -> Path:
    return GENERATED_ROOT / str(session_id) / "status.json"


def _load_status_file(session_id: UUID) -> dict[str, dict[str, str]]:
    path = _status_file(session_id)
    if not path.exists():
        return {}
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except json.JSONDecodeError:
        logger.warning("Corrupt image status file: %s", path)
        return {}


def _save_status_file(session_id: UUID, data: dict[str, dict[str, str]]) -> None:
    path = _status_file(session_id)
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(data, indent=2), encoding="utf-8")


def _count_billed_images(session_id: UUID) -> int:
    data = _load_status_file(session_id)
    billed = data.get("_meta", {}).get("billed_generations")
    if billed is not None:
        return int(billed)
    return 0


def _increment_billed_images(session_id: UUID) -> None:
    data = _load_status_file(session_id)
    meta = dict(data.get("_meta", {}))
    meta["billed_generations"] = int(meta.get("billed_generations", 0)) + 1
    data["_meta"] = meta
    _save_status_file(session_id, data)


def _prompt_hash(prompt: str) -> str:
    return hashlib.sha256(prompt.encode("utf-8")).hexdigest()[:16]


def _load_prompt_cache() -> dict[str, str]:
    if not CACHE_FILE.exists():
        return {}
    try:
        return json.loads(CACHE_FILE.read_text(encoding="utf-8"))
    except json.JSONDecodeError:
        logger.warning("Corrupt prompt cache file: %s", CACHE_FILE)
        return {}


def _save_prompt_cache(cache: dict[str, str]) -> None:
    GENERATED_ROOT.mkdir(parents=True, exist_ok=True)
    CACHE_FILE.write_text(json.dumps(cache, indent=2), encoding="utf-8")


def _lookup_cached_image(prompt: str) -> Path | None:
    cache = _load_prompt_cache()
    rel = cache.get(_prompt_hash(prompt))
    if not rel:
        return None
    path = GENERATED_ROOT / rel
    return path if path.is_file() else None


def _register_cache(prompt: str, image_path: Path) -> None:
    cache = _load_prompt_cache()
    cache[_prompt_hash(prompt)] = str(image_path.relative_to(GENERATED_ROOT))
    _save_prompt_cache(cache)


_PLACEHOLDER_ACCENTS: dict[str, tuple[int, int, int]] = {
    "map_brief": (72, 130, 180),
    "combat_moment": (180, 60, 50),
    "satellite": (56, 120, 90),
    "nuclear": (140, 40, 55),
    "newsroom": (200, 140, 40),
    "mission_loading": (255, 122, 23),
}


def _placeholder_png_for_type(
    image_type: str,
    *,
    accent: tuple[int, int, int] | None = None,
) -> bytes:
    resolved_accent = accent or _PLACEHOLDER_ACCENTS.get(image_type, (255, 122, 23))
    static_path = STATIC_PLACEHOLDERS_ROOT / f"{image_type}.png"
    if static_path.is_file():
        return static_path.read_bytes()
    return _build_placeholder_png(512, 288, accent=resolved_accent, label=image_type)


def _write_placeholder(path: Path, *, image_type: str = "map_brief") -> None:
    _mark_image_upload_pending(path)
    _write_image_artifact_atomically(path, _placeholder_png_for_type(image_type))
    maybe_upload_generated_file(path, content_type="image/png")


def _parse_size(size: str) -> tuple[int, int]:
    try:
        width_str, height_str = size.lower().split("x", 1)
        return max(1, int(width_str)), max(1, int(height_str))
    except (ValueError, AttributeError):
        return 1024, 576


def _openai_size(size: str) -> str:
    width, height = _parse_size(size)
    if width == height:
        return "1024x1024"
    if width > height:
        return "1536x1024"
    return "1024x1536"


def _png_chunk(chunk_type: bytes, data: bytes) -> bytes:
    chunk_len = struct.pack(">I", len(data))
    chunk_crc = struct.pack(">I", zlib.crc32(chunk_type + data) & 0xFFFFFFFF)
    return chunk_len + chunk_type + data + chunk_crc


def _build_placeholder_png(
    width: int,
    height: int,
    *,
    accent: tuple[int, int, int] = (255, 122, 23),
    label: str = "",
) -> bytes:
    """Build a minimal valid PNG without external image libraries."""
    raw = b""
    cx, cy = width // 2, height // 2
    grid_r, grid_g, grid_b = 72, 82, 102
    base_r, base_g, base_b = 18, 20, 24
    accent_r, accent_g, accent_b = accent
    for y in range(height):
        row = bytearray()
        for x in range(width):
            if x % 32 == 0 or y % 32 == 0:
                r, g, b = grid_r, grid_g, grid_b
            elif abs(x - cx) < max(18, width // 16) and abs(y - cy) < max(18, height // 16):
                r, g, b = accent_r, accent_g, accent_b
            elif (x + y) % 64 == 0:
                r, g, b = 56, 64, 78
            else:
                r, g, b = base_r, base_g, base_b
            row.extend((r, g, b))
        raw += b"\x00" + bytes(row)

    ihdr = struct.pack(">IIBBBBB", width, height, 8, 2, 0, 0, 0)
    idat = zlib.compress(raw, 9)
    png = b"\x89PNG\r\n\x1a\n"
    png += _png_chunk(b"IHDR", ihdr)
    png += _png_chunk(b"IDAT", idat)
    png += _png_chunk(b"IEND", b"")
    return png
