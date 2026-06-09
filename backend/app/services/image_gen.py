"""Provider-agnostic image generation for wargame scene visuals."""

from __future__ import annotations

import base64
import hashlib
import json
import logging
import shutil
import struct
import time
import zlib
from abc import ABC, abstractmethod
from dataclasses import dataclass
from pathlib import Path
from typing import Literal
from uuid import UUID

import httpx

from app.config import settings
from app.database import SessionLocal
from app.prompts import load_prompt
from app.services.media_runtime_config import get_resolved_image_config
from app.services.usage_limits import UsageKind, UsageLimitExceeded, consume
from app.schemas.wargame import ImageRequest, Scene
from app.services.wargame_telemetry import record_images_generated

logger = logging.getLogger(__name__)

GENERATED_ROOT = Path(__file__).resolve().parents[2] / "data" / "generated"
CACHE_FILE = GENERATED_ROOT / "_prompt_cache.json"

ImageSize = str
ImageStyle = str
ImageStatus = Literal["pending", "ready", "failed", "skipped", "budget_exceeded"]

_STYLE_KEYWORDS: dict[str, str] = {
    "map_brief": "diagrammatic military map briefing, clean tactical overlay, HUD aesthetic",
    "combat_moment": "cinematic combat moment, photorealistic military action, dramatic lighting",
    "satellite": "satellite ISR overhead view, false-color or SAR aesthetic, intelligence briefing",
    "nuclear": "strategic nuclear tension scene, stark dramatic atmosphere, no cartoon elements",
    "newsroom": "breaking news broadcast still, newsroom desk, crisis coverage aesthetic",
    "mission_loading": "mission briefing loading screen, diagrammatic theater map, stylized tactical art",
}


@dataclass
class ImageResult:
    """Reference to a generated or cached image."""

    path: Path
    source: Literal["generated", "cache", "mock", "placeholder"]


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
            image_response = httpx.get(image_url, timeout=120.0)
            image_response.raise_for_status()
            return image_response.content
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
    response = httpx.get(url, timeout=120.0, follow_redirects=True)
    response.raise_for_status()
    return response.content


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

    for request in scene.visuals.image_requests:
        slot = request.slot
        dest = image_output_path(session_id, scene.turn, slot)

        if dest.exists():
            _set_image_status(session_id, scene.turn, slot, "ready")
            continue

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
        try:
            if cached is not None:
                shutil.copy2(cached, dest)
                source: Literal["generated", "cache", "mock", "placeholder"] = "cache"
            else:
                if not _consume_image_gen_quota(user_id):
                    _set_image_status(session_id, scene.turn, slot, "budget_exceeded")
                    logger.info(
                        "Daily image cap exceeded for user=%s session=%s turn=%s slot=%s",
                        user_id,
                        session_id,
                        scene.turn,
                        slot,
                    )
                    continue
                png_bytes = adapter.generate_image(prompt)
                dest.write_bytes(png_bytes)
                _register_cache(prompt, dest)
                source = "mock" if get_resolved_image_config().provider == "mock" else "generated"
                generated_count += 1
                _increment_billed_images(session_id)
                if source == "generated":
                    newly_generated += 1

            _set_image_status(session_id, scene.turn, slot, "ready")
            logger.info(
                "Generated wargame image session=%s turn=%s slot=%s source=%s path=%s",
                session_id,
                scene.turn,
                slot,
                source,
                dest,
            )
        except Exception:
            logger.exception(
                "Image generation failed session=%s turn=%s slot=%s",
                session_id,
                scene.turn,
                slot,
            )
            _write_placeholder(dest, image_type=request.type)
            _set_image_status(session_id, scene.turn, slot, "failed")

    if newly_generated:
        record_images_generated(session_id, count=newly_generated)


def get_turn_image_status(session_id: UUID, turn: int) -> dict[str, str]:
    """Return slot → status for a turn."""
    data = _load_status_file(session_id)
    status = dict(data.get(str(turn), {}))
    session_dir = GENERATED_ROOT / str(session_id)
    if session_dir.is_dir():
        for path in session_dir.glob(f"{turn}_*.png"):
            slot = path.stem.removeprefix(f"{turn}_")
            if path.is_file():
                status[slot] = "ready"
    return status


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


def _write_placeholder(path: Path, *, image_type: str = "map_brief") -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    accent = _PLACEHOLDER_ACCENTS.get(image_type, (255, 122, 23))
    path.write_bytes(_build_placeholder_png(512, 288, accent=accent, label=image_type))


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