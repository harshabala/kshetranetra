"""Provider-agnostic cinematic recap generation for completed wargame sessions."""

from __future__ import annotations

import json
import logging
import shutil
import subprocess
from abc import ABC, abstractmethod
from dataclasses import dataclass
from datetime import datetime, timezone
from pathlib import Path
from typing import Literal
from uuid import UUID

import httpx

from app.config import settings
from app.prompts import load_prompt
from app.services.media_runtime_config import get_resolved_video_config
from app.schemas.wargame import Scene
from app.services.wargame_telemetry import append_session_telemetry, record_videos_generated

logger = logging.getLogger(__name__)

GENERATED_ROOT = Path(__file__).resolve().parents[2] / "data" / "generated"
USER_RECAP_LOG = GENERATED_ROOT / "_recap_user_log.json"

VideoStatus = Literal[
    "idle",
    "queued",
    "generating_clips",
    "stitching",
    "ready",
    "failed",
    "rate_limited",
]

# Minimal valid MP4 (blank ~0.1s) — safe for CI mock provider and browser playback smoke tests.
_MINIMAL_MP4 = bytes.fromhex(
    "0000001c6674797069736f6d0000020069736f6d69736f326176c1616d703431"
    "00000008667265650000000000000024736b6970000000000000000000000000"
    "0000000000000000000000000000000000000000000000000000000000000000"
    "000000086d64617400000000"
)


@dataclass
class VideoClipResult:
    """Reference to a generated recap clip."""

    path: Path
    source: Literal["generated", "mock", "cache"]


@dataclass
class RecapCostEstimate:
    """Rough cost/time estimate shown before opt-in."""

    clip_count: int
    turn_count: int
    estimated_usd: float
    estimated_seconds: int
    provider: str


class VideoGenAdapter(ABC):
    """Common interface for video providers."""

    @abstractmethod
    def generate_clip(
        self,
        prompt: str,
        *,
        duration_seconds: int = 4,
    ) -> bytes:
        """Return MP4 bytes for a short clip."""


class MockVideoProvider(VideoGenAdapter):
    """Default CI-safe provider — writes a minimal valid MP4."""

    def generate_clip(
        self,
        prompt: str,
        *,
        duration_seconds: int = 4,
    ) -> bytes:
        return _MINIMAL_MP4


class VeoVideoProvider(VideoGenAdapter):
    """Stub hook for Google Veo — not wired in MVP."""

    def generate_clip(
        self,
        prompt: str,
        *,
        duration_seconds: int = 4,
    ) -> bytes:
        raise NotImplementedError(
            "Google Veo provider is not implemented yet. Set VIDEO_PROVIDER=mock."
        )


class SoraVideoProvider(VideoGenAdapter):
    """Stub hook for OpenAI Sora — not wired in MVP."""

    def generate_clip(
        self,
        prompt: str,
        *,
        duration_seconds: int = 4,
    ) -> bytes:
        raise NotImplementedError(
            "OpenAI Sora provider is not implemented yet. Set VIDEO_PROVIDER=mock."
        )


class FalVideoProvider(VideoGenAdapter):
    """Stub hook for fal.ai video models — not wired in MVP."""

    def generate_clip(
        self,
        prompt: str,
        *,
        duration_seconds: int = 4,
    ) -> bytes:
        raise NotImplementedError(
            "fal.ai video provider is not implemented yet. Set VIDEO_PROVIDER=mock."
        )


def create_video_adapter() -> VideoGenAdapter:
    """Build a video adapter from runtime config (env fallback)."""
    provider = get_resolved_video_config().provider
    providers: dict[str, type[VideoGenAdapter]] = {
        "mock": MockVideoProvider,
        "veo": VeoVideoProvider,
        "sora": SoraVideoProvider,
        "fal": FalVideoProvider,
    }
    adapter_cls = providers.get(provider)
    if adapter_cls is None:
        raise ValueError(
            f"Unknown VIDEO_PROVIDER={provider!r}. "
            f"Supported: {', '.join(sorted(providers))}"
        )
    return adapter_cls()


def expand_video_prompt(scene: Scene) -> str:
    """Expand a turn's video_prompt into a full generation prompt."""
    try:
        return load_prompt(
            "video/recap_clip",
            turn=scene.turn,
            sim_time=scene.sim_time,
            focus_region=scene.map.focus_region,
            situation_excerpt=scene.situation[:280],
            video_prompt=scene.video_prompt,
        ).strip()
    except Exception:
        return (
            f"Cinematic broadcast recap, turn {scene.turn}, {scene.sim_time}. "
            f"Theater: {scene.map.focus_region}. {scene.video_prompt}. "
            f"Context: {scene.situation[:200]}"
        )


def session_dir(session_id: UUID) -> Path:
    return GENERATED_ROOT / str(session_id)


def clip_output_path(session_id: UUID, turn: int) -> Path:
    return session_dir(session_id) / "clips" / f"{turn}.mp4"


def recap_output_path(session_id: UUID) -> Path:
    return session_dir(session_id) / "recap.mp4"


def recap_status_path(session_id: UUID) -> Path:
    return session_dir(session_id) / "recap_status.json"


def estimate_recap_cost(turn_count: int, *, provider: str | None = None) -> RecapCostEstimate:
    """Return a rough cost/time estimate for the recap reel."""
    cfg = get_resolved_video_config()
    provider_name = (provider or cfg.provider or "mock").lower()
    clip_count = min(max(turn_count, 0), cfg.max_clips)
    per_clip_usd = {
        "mock": 0.0,
        "veo": 0.12,
        "sora": 0.20,
        "fal": 0.06,
    }.get(provider_name, 0.10)
    per_clip_seconds = {
        "mock": 2,
        "veo": 75,
        "sora": 120,
        "fal": 45,
    }.get(provider_name, 60)
    stitch_seconds = 10
    return RecapCostEstimate(
        clip_count=clip_count,
        turn_count=turn_count,
        estimated_usd=round(clip_count * per_clip_usd, 2),
        estimated_seconds=clip_count * per_clip_seconds + stitch_seconds,
        provider=provider_name,
    )


def get_recap_status(session_id: UUID) -> dict:
    """Return persisted recap job status for a session."""
    path = recap_status_path(session_id)
    if not path.exists():
        return {"status": "idle", "clip_count": 0, "clips_ready": 0}
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except json.JSONDecodeError:
        logger.warning("Corrupt recap status file: %s", path)
        return {"status": "failed", "error": "corrupt_status_file"}


def _save_recap_status(session_id: UUID, data: dict) -> None:
    path = recap_status_path(session_id)
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(data, indent=2), encoding="utf-8")


def _load_user_recap_log() -> dict[str, list[str]]:
    if not USER_RECAP_LOG.exists():
        return {}
    try:
        return json.loads(USER_RECAP_LOG.read_text(encoding="utf-8"))
    except json.JSONDecodeError:
        logger.warning("Corrupt user recap log: %s", USER_RECAP_LOG)
        return {}


def _save_user_recap_log(data: dict[str, list[str]]) -> None:
    GENERATED_ROOT.mkdir(parents=True, exist_ok=True)
    USER_RECAP_LOG.write_text(json.dumps(data, indent=2), encoding="utf-8")


def _user_recap_count_today(user_id: UUID) -> int:
    log = _load_user_recap_log()
    today = datetime.now(timezone.utc).date().isoformat()
    entries = log.get(str(user_id), [])
    return sum(1 for entry in entries if entry.startswith(today))


def _record_user_recap(user_id: UUID) -> None:
    log = _load_user_recap_log()
    key = str(user_id)
    today = datetime.now(timezone.utc).date().isoformat()
    stamp = f"{today}T{datetime.now(timezone.utc).isoformat()}"
    log.setdefault(key, []).append(stamp)
    log[key] = log[key][-50:]
    _save_user_recap_log(log)


def can_request_recap(user_id: UUID) -> tuple[bool, str | None]:
    """Check per-user daily rate limit."""
    count = _user_recap_count_today(user_id)
    limit = get_resolved_video_config().max_per_user_per_day
    if count >= limit:
        return False, (
            f"Daily recap limit reached ({limit} per day). "
            "Try again tomorrow."
        )
    return True, None


def queue_session_recap(
    session_id: UUID,
    *,
    user_id: UUID,
    scenes: list[Scene],
) -> dict:
    """Mark a recap job as queued (caller schedules background work)."""
    allowed, reason = can_request_recap(user_id)
    if not allowed:
        status = {
            "status": "rate_limited",
            "error": reason,
            "requested_at": datetime.now(timezone.utc).isoformat(),
        }
        _save_recap_status(session_id, status)
        return status

    current = get_recap_status(session_id)
    if current.get("status") in {"queued", "generating_clips", "stitching", "ready"}:
        return current

    estimate = estimate_recap_cost(len(scenes))
    status = {
        "status": "queued",
        "clip_count": estimate.clip_count,
        "clips_ready": 0,
        "turn_count": len(scenes),
        "estimated_usd": estimate.estimated_usd,
        "estimated_seconds": estimate.estimated_seconds,
        "provider": estimate.provider,
        "requested_at": datetime.now(timezone.utc).isoformat(),
        "user_id": str(user_id),
    }
    _save_recap_status(session_id, status)
    return status


def generate_session_recap(session_id: UUID, scenes: list[Scene]) -> None:
    """Generate per-turn clips and stitch into a recap reel (sync — background task)."""
    if not scenes:
        _save_recap_status(
            session_id,
            {
                "status": "failed",
                "error": "no_turns",
                "failed_at": datetime.now(timezone.utc).isoformat(),
            },
        )
        return

    capped = scenes[: get_resolved_video_config().max_clips]
    estimate = estimate_recap_cost(len(scenes))
    status = get_recap_status(session_id)
    status.update(
        {
            "status": "generating_clips",
            "clip_count": len(capped),
            "clips_ready": 0,
            "turn_count": len(scenes),
            "estimated_usd": estimate.estimated_usd,
            "estimated_seconds": estimate.estimated_seconds,
            "provider": estimate.provider,
            "started_at": datetime.now(timezone.utc).isoformat(),
        }
    )
    _save_recap_status(session_id, status)

    clips_dir = session_dir(session_id) / "clips"
    clips_dir.mkdir(parents=True, exist_ok=True)
    adapter = create_video_adapter()
    clip_paths: list[Path] = []

    try:
        for scene in capped:
            dest = clip_output_path(session_id, scene.turn)
            if dest.exists():
                clip_paths.append(dest)
                status["clips_ready"] = len(clip_paths)
                _save_recap_status(session_id, status)
                continue

            prompt = expand_video_prompt(scene)
            mp4_bytes = adapter.generate_clip(prompt)
            dest.write_bytes(mp4_bytes)
            clip_paths.append(dest)
            status["clips_ready"] = len(clip_paths)
            _save_recap_status(session_id, status)
            logger.info(
                "Generated recap clip session=%s turn=%s path=%s",
                session_id,
                scene.turn,
                dest,
            )

        status["status"] = "stitching"
        _save_recap_status(session_id, status)
        recap_path = recap_output_path(session_id)
        _stitch_clips(clip_paths, recap_path)

        status.update(
            {
                "status": "ready",
                "recap_path": str(recap_path.name),
                "duration_target_seconds": min(60, max(30, len(clip_paths) * 4)),
                "completed_at": datetime.now(timezone.utc).isoformat(),
            }
        )
        _save_recap_status(session_id, status)
        user_ref = status.get("user_id")
        if user_ref:
            _record_user_recap(UUID(user_ref))
        record_videos_generated(
            session_id,
            clip_count=len(clip_paths),
            estimated_usd=estimate.estimated_usd,
        )
        append_session_telemetry(session_id, "recap_complete")
        logger.info("Recap reel ready session=%s path=%s", session_id, recap_path)
    except Exception as exc:
        logger.exception("Recap generation failed session=%s", session_id)
        status.update(
            {
                "status": "failed",
                "error": str(exc),
                "failed_at": datetime.now(timezone.utc).isoformat(),
            }
        )
        _save_recap_status(session_id, status)


def _stitch_clips(clip_paths: list[Path], output_path: Path) -> None:
    """Concatenate clips into a single recap MP4."""
    if not clip_paths:
        raise ValueError("No clips to stitch")

    output_path.parent.mkdir(parents=True, exist_ok=True)
    ffmpeg = shutil.which("ffmpeg")
    if ffmpeg and len(clip_paths) > 1:
        list_file = output_path.parent / "clips_concat.txt"
        list_file.write_text(
            "\n".join(f"file '{path.resolve()}'" for path in clip_paths),
            encoding="utf-8",
        )
        try:
            subprocess.run(
                [
                    ffmpeg,
                    "-y",
                    "-f",
                    "concat",
                    "-safe",
                    "0",
                    "-i",
                    str(list_file),
                    "-c",
                    "copy",
                    str(output_path),
                ],
                check=True,
                capture_output=True,
                timeout=120,
            )
            return
        except (subprocess.CalledProcessError, subprocess.TimeoutExpired) as exc:
            logger.warning("ffmpeg stitch failed, falling back to single clip: %s", exc)

    shutil.copy2(clip_paths[0], output_path)


def download_remote_clip(url: str) -> bytes:
    """Fetch clip bytes from a provider URL (helper for future providers)."""
    response = httpx.get(url, timeout=180.0, follow_redirects=True)
    response.raise_for_status()
    return response.content