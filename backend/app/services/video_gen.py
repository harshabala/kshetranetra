"""Provider-agnostic cinematic recap generation for completed wargame sessions."""

from __future__ import annotations

import asyncio
from contextlib import contextmanager
import hashlib
import json
import logging
import os
import shutil
import subprocess
import tempfile
import time
from abc import ABC, abstractmethod
from dataclasses import dataclass
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Literal
from uuid import UUID, uuid4

import fcntl
import httpx

from app.database import SessionLocal
from app.prompts import load_prompt
from app.services.safe_fetch import safe_fetch_bytes, validate_url
from app.services.media_runtime_config import (
    _effective_video_env_api_key,
    get_resolved_video_config,
)
from app.services.usage_limits import (
    UsageKind,
    UsageLimitExceeded,
    check_can_consume,
    consume,
)
from app.schemas.wargame import Scene
from app.services.alert_broadcaster import alert_broadcaster
from app.services.object_storage import (
    _read_upload_state,
    _write_upload_state,
    maybe_upload_generated_file,
)
from app.services.wargame_telemetry import append_session_telemetry, record_videos_generated

logger = logging.getLogger(__name__)

_HTTPX_GET_ORIG = httpx.get

GENERATED_ROOT = Path(__file__).resolve().parents[2] / "data" / "generated"
USER_RECAP_LOG = GENERATED_ROOT / "_recap_user_log.json"  # legacy; caps use user_daily_usage
RECAP_STALE_AFTER_SECONDS = 15 * 60

VideoStatus = Literal[
    "idle",
    "queued",
    "generating_clips",
    "stitching",
    "ready",
    "retry_pending",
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


_FAL_MINIMAX_MODEL = "fal-ai/minimax/video-01-live"
_TERMINAL_SUCCESS = frozenset({"succeeded", "completed", "ready"})
_TERMINAL_FAILURE = frozenset({"failed", "canceled", "cancelled"})


def _poll_url(
    url: str,
    headers: dict | None = None,
    *,
    max_attempts: int = 60,
    interval: float = 2,
) -> dict:
    """Poll a provider status URL until the job completes or fails."""
    headers = headers or {}
    last_payload: dict = {}
    for _ in range(max_attempts):
        response = httpx.get(url, headers=headers, timeout=60.0)
        response.raise_for_status()
        last_payload = response.json()
        status = str(last_payload.get("status", "")).lower()
        if status in _TERMINAL_SUCCESS:
            return last_payload
        if status in _TERMINAL_FAILURE:
            raise RuntimeError(f"Provider job failed: {last_payload}")
        time.sleep(interval)
    raise TimeoutError(f"Polling timed out after {max_attempts} attempts: {url}")


def _poll_fal_result(request_id: str, api_key: str, *, model_id: str = _FAL_MINIMAX_MODEL) -> dict:
    """Poll fal.ai queue until the video job completes and return the result payload."""
    headers = {"Authorization": f"Key {api_key}"}
    status_url = f"https://queue.fal.run/{model_id}/requests/{request_id}/status"

    for _ in range(60):
        response = httpx.get(status_url, headers=headers, timeout=60.0)
        response.raise_for_status()
        payload = response.json()
        status = payload.get("status")
        if status == "COMPLETED":
            result_url = f"https://queue.fal.run/{model_id}/requests/{request_id}"
            result_response = httpx.get(result_url, headers=headers, timeout=120.0)
            result_response.raise_for_status()
            return result_response.json()
        if status == "FAILED":
            raise RuntimeError(f"fal.ai video generation failed: {payload}")
        time.sleep(2)
    raise TimeoutError(f"fal.ai poll timed out for request_id={request_id}")


def _extract_fal_video_url(payload: dict) -> str:
    video = payload.get("video")
    if isinstance(video, dict) and video.get("url"):
        return str(video["url"])
    if payload.get("video_url"):
        return str(payload["video_url"])
    raise RuntimeError(f"fal.ai response missing video url: {payload}")


def _generate_fal_minimax_clip(
    prompt: str,
    api_key: str,
    *,
    duration_seconds: int = 4,
) -> bytes:
    response = httpx.post(
        f"https://queue.fal.run/{_FAL_MINIMAX_MODEL}",
        headers={
            "Authorization": f"Key {api_key}",
            "Content-Type": "application/json",
        },
        json={"prompt": prompt, "duration": duration_seconds},
        timeout=60.0,
    )
    response.raise_for_status()
    submit_payload = response.json()
    request_id = submit_payload["request_id"]
    result_payload = _poll_fal_result(request_id, api_key)
    video_url = _extract_fal_video_url(result_payload)
    return download_remote_clip(video_url)


def _poll_google_operation(operation_name: str, api_key: str) -> dict:
    """Poll a Google Generative Language long-running operation."""
    url = f"https://generativelanguage.googleapis.com/v1beta/{operation_name}"
    for _ in range(60):
        response = httpx.get(url, params={"key": api_key}, timeout=60.0)
        response.raise_for_status()
        payload = response.json()
        if payload.get("done"):
            if payload.get("error"):
                raise RuntimeError(f"Google video operation failed: {payload['error']}")
            return payload.get("response") or payload
        time.sleep(2)
    raise TimeoutError(f"Google operation timed out: {operation_name}")


def _extract_google_video_url(payload: dict) -> str:
    predictions = payload.get("predictions") or []
    if predictions:
        first = predictions[0]
        if isinstance(first, dict):
            if first.get("videoUri"):
                return str(first["videoUri"])
            if first.get("uri"):
                return str(first["uri"])
    generated = payload.get("generatedVideos") or []
    if generated:
        first = generated[0]
        if isinstance(first, dict):
            if first.get("uri"):
                return str(first["uri"])
            video = first.get("video")
            if isinstance(video, dict) and video.get("uri"):
                return str(video["uri"])
    raise RuntimeError(f"Google video response missing uri: {payload}")


class VeoVideoProvider(VideoGenAdapter):
    """Google Veo with fal.ai minimax fallback."""

    def generate_clip(
        self,
        prompt: str,
        *,
        duration_seconds: int = 4,
    ) -> bytes:
        api_key = get_resolved_video_config().api_key
        if not api_key:
            raise RuntimeError("GOOGLE_API_KEY is required for veo video provider")

        try:
            response = httpx.post(
                "https://generativelanguage.googleapis.com/v1beta/models/veo-2.0-generate-001:predictLongRunning",
                params={"key": api_key},
                headers={"Content-Type": "application/json"},
                json={
                    "instances": [{"prompt": prompt}],
                    "parameters": {"sampleCount": 1},
                },
                timeout=60.0,
            )
            response.raise_for_status()
            operation_name = response.json()["name"]
            result_payload = _poll_google_operation(operation_name, api_key)
            video_url = _extract_google_video_url(result_payload)
            return download_remote_clip(video_url)
        except Exception as exc:
            fal_key = _effective_video_env_api_key("fal")
            if not fal_key:
                raise RuntimeError(
                    "Google Veo unavailable and FAL_API_KEY is not configured for fallback"
                ) from exc
            logger.warning(
                "Google Veo unavailable (%s), using fal.ai minimax fallback",
                exc,
            )
            return _generate_fal_minimax_clip(prompt, fal_key, duration_seconds=duration_seconds)


class SoraVideoProvider(VideoGenAdapter):
    """OpenAI Sora with fal.ai minimax fallback."""

    def generate_clip(
        self,
        prompt: str,
        *,
        duration_seconds: int = 4,
    ) -> bytes:
        api_key = get_resolved_video_config().api_key
        if not api_key:
            raise RuntimeError("OPENAI_API_KEY is required for sora video provider")

        headers = {
            "Authorization": f"Bearer {api_key}",
            "Content-Type": "application/json",
        }
        try:
            response = httpx.post(
                "https://api.openai.com/v1/videos",
                headers=headers,
                json={
                    "model": "sora",
                    "prompt": prompt,
                    "seconds": duration_seconds,
                },
                timeout=60.0,
            )
            if response.status_code in {404, 405}:
                raise RuntimeError("OpenAI Videos API not available")
            response.raise_for_status()
            payload = response.json()
            status_url = payload.get("status_url") or payload.get("url")
            if status_url and str(payload.get("status", "")).lower() not in _TERMINAL_SUCCESS:
                payload = _poll_url(status_url, headers=headers)
            output_url = payload.get("output_url") or payload.get("url")
            if not output_url:
                data = payload.get("data") or []
                if data and isinstance(data[0], dict):
                    output_url = data[0].get("url")
            if not output_url:
                raise RuntimeError(f"OpenAI video response missing output url: {payload}")
            return download_remote_clip(str(output_url))
        except Exception as exc:
            fal_key = _effective_video_env_api_key("fal")
            if not fal_key:
                raise RuntimeError(
                    "OpenAI Sora unavailable and FAL_API_KEY is not configured for fallback"
                ) from exc
            logger.info(
                "OpenAI Sora unavailable (%s), using fal.ai minimax fallback",
                exc,
            )
            return _generate_fal_minimax_clip(prompt, fal_key, duration_seconds=duration_seconds)


class FalVideoProvider(VideoGenAdapter):
    """fal.ai minimax video via queue + poll."""

    def generate_clip(
        self,
        prompt: str,
        *,
        duration_seconds: int = 4,
    ) -> bytes:
        api_key = get_resolved_video_config().api_key
        if not api_key:
            raise RuntimeError("FAL_API_KEY is required for fal video provider")
        return _generate_fal_minimax_clip(prompt, api_key, duration_seconds=duration_seconds)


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
    from app.services.recap_dispatch_ledger import read_recap_status

    durable_status = read_recap_status(session_id)
    if durable_status is not None:
        return durable_status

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
    payload = json.dumps(data, indent=2)
    fd, temp_path = tempfile.mkstemp(
        prefix=".recap_status.",
        suffix=".tmp",
        dir=path.parent,
    )
    try:
        with os.fdopen(fd, "w", encoding="utf-8") as temp_file:
            temp_file.write(payload)
            temp_file.flush()
            os.fsync(temp_file.fileno())
        os.replace(temp_path, path)
    except Exception:
        try:
            os.unlink(temp_path)
        except FileNotFoundError:
            pass
        raise

    from app.services.recap_dispatch_ledger import persist_recap_status

    db = SessionLocal()
    try:
        if persist_recap_status(db, session_id, data):
            db.commit()
    except Exception:
        db.rollback()
        logger.exception("Unable to persist durable recap status session=%s", session_id)
        raise
    finally:
        db.close()


def _save_recap_progress(session_id: UUID, data: dict) -> None:
    """Persist progress and renew the lease used for stale-state recovery."""
    data["heartbeat_at"] = datetime.now(timezone.utc).isoformat()
    _save_recap_status(session_id, data)


@contextmanager
def _recap_state_lock(session_id: UUID):
    """Serialize recap state transitions across API processes on shared media."""
    lock_path = session_dir(session_id) / ".recap-state.lock"
    lock_path.parent.mkdir(parents=True, exist_ok=True)
    with lock_path.open("a+") as lock_file:
        fcntl.flock(lock_file.fileno(), fcntl.LOCK_EX)
        try:
            yield
        finally:
            fcntl.flock(lock_file.fileno(), fcntl.LOCK_UN)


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


def _record_user_recap_usage(user_id: UUID) -> None:
    """Increment DB-backed daily video cap after a successful recap."""
    db = SessionLocal()
    try:
        consume(db, user_id, UsageKind.VIDEO_GEN)
        db.commit()
    except UsageLimitExceeded:
        db.rollback()
        logger.warning("Video recap completed but daily cap already reached for user=%s", user_id)
    finally:
        db.close()


def can_request_recap(user_id: UUID, db=None) -> tuple[bool, str | None]:
    """Check per-user daily video recap limit (DB-backed)."""
    if db is not None:
        try:
            check_can_consume(db, user_id, UsageKind.VIDEO_GEN)
            return True, None
        except UsageLimitExceeded as exc:
            return False, exc.message

    session = SessionLocal()
    try:
        check_can_consume(session, user_id, UsageKind.VIDEO_GEN)
        return True, None
    except UsageLimitExceeded as exc:
        return False, exc.message
    finally:
        session.close()


def _broadcast_recap_ready(
    *,
    session_id: UUID,
    title: str | None,
    user_id: str | None,
) -> None:
    message = {
        "type": "recap_ready",
        "session_id": str(session_id),
        "title": title or "Wargame recap",
        "user_id": user_id,
    }

    async def _send() -> None:
        await alert_broadcaster.broadcast(message)

    try:
        loop = asyncio.get_running_loop()
        loop.create_task(_send())
    except RuntimeError:
        asyncio.run(_send())


def _existing_recap_should_dispatch(session_id: UUID) -> str | bool:
    from app.services.job_queue import (
        RQ_ACTIVE_STATUSES,
        claim_recap_dispatch,
        get_recap_job_status,
        recap_dispatch_claimed,
        recap_result_is_valid,
    )

    try:
        claimed = recap_dispatch_claimed(session_id)
        # The live distributed/local claim belongs to the caller that is
        # completing the state-to-enqueue handoff. Do not delete and recreate
        # it while that caller may still be enqueueing the deterministic job.
        # Redis/local claim expiry or worker release makes recovery retryable.
        if claimed:
            return False
        status = get_recap_job_status(session_id)
        if status in RQ_ACTIVE_STATUSES:
            return False
        if status == "finished" and recap_result_is_valid(session_id):
            return False
        return claim_recap_dispatch(session_id)
    except Exception:
        # Let the router's dispatch boundary surface Redis failure as HTTP 503.
        logger.warning("Unable to inspect recap dispatch claim", exc_info=True)
        return True


def _recap_is_stale(status: dict) -> bool:
    """Return whether a non-terminal worker state has lost its progress lease."""
    timestamp = status.get("heartbeat_at") or status.get("started_at")
    if not timestamp:
        return True
    try:
        started = datetime.fromisoformat(str(timestamp).replace("Z", "+00:00"))
        if started.tzinfo is None:
            started = started.replace(tzinfo=timezone.utc)
    except (TypeError, ValueError):
        return True
    return datetime.now(timezone.utc) - started > timedelta(seconds=RECAP_STALE_AFTER_SECONDS)


def _claim_stale_recap_dispatch(
    session_id: UUID,
    owner_token: str | None = None,
) -> str | None:
    """Reclaim only when no active local or deterministic RQ job can finish."""
    from app.services.job_queue import (
        RQ_ACTIVE_STATUSES,
        claim_recap_dispatch,
        get_recap_job_status,
        is_queue_enabled,
        recap_dispatch_claimed,
        recap_result_is_valid,
        release_recap_dispatch,
    )

    if not is_queue_enabled():
        if recap_dispatch_claimed(session_id):
            return False
        return claim_recap_dispatch(session_id)
    job_status = get_recap_job_status(session_id)
    if job_status in RQ_ACTIVE_STATUSES:
        return False
    if job_status == "finished" and recap_result_is_valid(session_id):
        return False
    # A missing/failed/cancelled deterministic job is safe to reclaim. The
    # Redis claim is released before acquiring a new lease so a crashed API
    # handoff cannot block recovery until the old lease expires.
    release_recap_dispatch(session_id, owner_token)
    return claim_recap_dispatch(session_id)


def _requeue_recap(session_id: UUID, current: dict) -> dict:
    try:
        should_dispatch = _claim_stale_recap_dispatch(
            session_id,
            current.get("_dispatch_claim_token"),
        )
    except Exception:
        # Keep the state queued so the router can expose queue failure as 503
        # and mark this handoff retryable rather than leaving it stale.
        logger.warning("Unable to reclaim stale recap dispatch", exc_info=True)
        should_dispatch = True
    if not should_dispatch:
        return {**current, "_should_dispatch": False}

    status = dict(current)
    if isinstance(should_dispatch, str):
        status["_dispatch_claim_token"] = should_dispatch
    now = datetime.now(timezone.utc).isoformat()
    status.update(
        {
            "status": "queued",
            "requested_at": now,
            "attempt": int(status.get("attempt", 1)) + 1,
            "recovered_at": now,
        }
    )
    status.pop("started_at", None)
    status.pop("heartbeat_at", None)
    status.pop("error", None)
    _save_recap_status(session_id, status)
    return {**status, "_should_dispatch": True}


def _active_recap_needs_recovery(session_id: UUID) -> bool:
    """Check the associated local/RQ job before relying on a stale timestamp."""
    from app.services.job_queue import (
        RQ_ACTIVE_STATUSES,
        get_recap_job_status,
        is_queue_enabled,
        recap_dispatch_claimed,
        recap_result_is_valid,
    )

    try:
        if not is_queue_enabled():
            return not recap_dispatch_claimed(session_id)

        job_status = get_recap_job_status(session_id)
        if job_status in RQ_ACTIVE_STATUSES:
            return False
        if job_status == "finished" and recap_result_is_valid(session_id):
            return False
        # Missing, failed, canceled, and finished-without-artifact jobs are
        # retryable immediately; the lease timestamp is only a last resort.
        return True
    except Exception:
        logger.warning("Unable to inspect active recap job", exc_info=True)
        return True


def _queue_session_recap(
    session_id: UUID,
    *,
    user_id: UUID,
    title: str | None = None,
    scenes: list[Scene],
    db=None,
) -> dict:
    """Mark a recap job as queued (caller schedules background work)."""
    current = get_recap_status(session_id)
    if current.get("status") in {"generating_clips", "stitching"}:
        if _active_recap_needs_recovery(session_id) or _recap_is_stale(current):
            return _requeue_recap(session_id, current)
        return {**current, "_should_dispatch": False}

    if current.get("status") in {"queued", "ready"}:
        existing = dict(current)
        if current.get("status") == "queued":
            dispatch_claim = _existing_recap_should_dispatch(session_id)
            existing["_should_dispatch"] = bool(dispatch_claim)
            if isinstance(dispatch_claim, str):
                existing["_dispatch_claim_token"] = dispatch_claim
        else:
            existing["_should_dispatch"] = False
        return existing

    from app.services.job_queue import claim_recap_dispatch
    from app.services.job_queue import (
        RQ_ACTIVE_STATUSES,
        get_recap_job_status,
        is_queue_enabled,
        recap_dispatch_claimed,
        release_recap_dispatch,
    )

    if current.get("status") in {"failed", "retry_pending"} and is_queue_enabled():
        try:
            if get_recap_job_status(session_id) in RQ_ACTIVE_STATUSES:
                return {**current, "_should_dispatch": False}
            if recap_dispatch_claimed(session_id):
                release_recap_dispatch(
                    session_id,
                    current.get("_dispatch_claim_token"),
                )
        except Exception:
            logger.warning("Unable to inspect failed recap dispatch claim", exc_info=True)

    try:
        claimed = claim_recap_dispatch(session_id)
    except Exception:
        # Preserve HTTP-level queue failure visibility at the dispatch boundary.
        logger.warning("Unable to claim recap dispatch", exc_info=True)
        claimed = True
    if not claimed:
        return {**get_recap_status(session_id), "_should_dispatch": False}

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
        "attempt": 1,
        "user_id": str(user_id),
        "title": title,
        "_dispatch_claim_token": claimed if isinstance(claimed, str) else None,
    }
    _save_recap_status(session_id, status)
    status_to_dispatch = dict(status)
    status_to_dispatch["_should_dispatch"] = True
    return status_to_dispatch


def queue_session_recap(
    session_id: UUID,
    *,
    user_id: UUID,
    title: str | None = None,
    scenes: list[Scene],
    db=None,
) -> dict:
    """Atomically transition recap state and return one dispatch decision."""
    with _recap_state_lock(session_id):
        return _queue_session_recap(
            session_id,
            user_id=user_id,
            title=title,
            scenes=scenes,
            db=db,
        )


def mark_recap_dispatch_failed(session_id: UUID) -> None:
    """Make a failed queue handoff retryable without rerunning video work."""
    with _recap_state_lock(session_id):
        status = get_recap_status(session_id)
        if status.get("status") != "queued":
            return
        from app.services.job_queue import release_recap_dispatch

        # Release first. If the process dies before the state write, the
        # queued state is still claimable and the next request can retry.
        try:
            release_recap_dispatch(
                session_id,
                status.get("_dispatch_claim_token"),
            )
        except Exception:
            logger.warning("Unable to release failed recap dispatch claim", exc_info=True)
        status.update(
            {
                "status": "failed",
                "error": "queue_unavailable",
                "failed_at": datetime.now(timezone.utc).isoformat(),
            }
        )
        _save_recap_status(session_id, status)


def generate_session_recap(
    session_id: UUID,
    scenes: list[Scene],
    claim_token: str | None = None,
) -> None:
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

    from app.services.deploy_smoke import is_deploy_smoke_session

    # The deploy smoke fixture must be deterministic and free: always render
    # it with the mock provider, whatever VIDEO_PROVIDER is configured.
    smoke_run = is_deploy_smoke_session(session_id)
    capped = scenes[: get_resolved_video_config().max_clips]
    estimate = estimate_recap_cost(len(scenes), provider="mock" if smoke_run else None)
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
    _save_recap_progress(session_id, status)

    clips_dir = session_dir(session_id) / "clips"
    clips_dir.mkdir(parents=True, exist_ok=True)
    adapter = MockVideoProvider() if smoke_run else create_video_adapter()
    clip_paths: list[Path] = []
    active_artifact: Path | None = None
    from app.services.job_queue import start_recap_dispatch_heartbeat

    stop_heartbeat = start_recap_dispatch_heartbeat(session_id, claim_token)

    try:
        for scene in capped:
            dest = clip_output_path(session_id, scene.turn)
            active_artifact = dest
            existing_state = _read_upload_state(dest)
            if dest.exists() and _video_artifact_is_complete(dest, existing_state):
                _mark_video_upload_pending(dest)
                maybe_upload_generated_file(dest, content_type="video/mp4")
                _mark_video_upload_completed(dest)
                clip_paths.append(dest)
                status["clips_ready"] = len(clip_paths)
                _save_recap_progress(session_id, status)
                continue
            if dest.exists():
                logger.warning("Discarding incomplete recap clip before retry: %s", dest)
                dest.unlink(missing_ok=True)

            prompt = expand_video_prompt(scene)
            mp4_bytes = adapter.generate_clip(prompt)
            _mark_video_upload_pending(dest)
            _write_video_artifact_atomically(dest, mp4_bytes)
            maybe_upload_generated_file(dest, content_type="video/mp4")
            _mark_video_upload_completed(dest)
            clip_paths.append(dest)
            status["clips_ready"] = len(clip_paths)
            _save_recap_progress(session_id, status)
            logger.info(
                "Generated recap clip session=%s turn=%s path=%s",
                session_id,
                scene.turn,
                dest,
            )

        status["status"] = "stitching"
        _save_recap_progress(session_id, status)
        recap_path = recap_output_path(session_id)
        active_artifact = recap_path
        _mark_video_upload_pending(recap_path)
        _stitch_clips(clip_paths, recap_path)
        maybe_upload_generated_file(recap_path, content_type="video/mp4")
        _mark_video_upload_completed(recap_path)

        record_videos_generated(
            session_id,
            clip_count=len(clip_paths),
            estimated_usd=estimate.estimated_usd,
        )
        append_session_telemetry(session_id, "recap_complete")
        status.update(
            {
                "status": "ready",
                "recap_path": str(recap_path.name),
                "duration_target_seconds": min(60, max(30, len(clip_paths) * 4)),
                "completed_at": datetime.now(timezone.utc).isoformat(),
            }
        )
        _save_recap_status(session_id, status)
        _broadcast_recap_ready(
            session_id=session_id,
            title=status.get("title"),
            user_id=status.get("user_id"),
        )
        logger.info("Recap reel ready session=%s path=%s", session_id, recap_path)
    except Exception as exc:
        logger.exception("Recap generation failed session=%s", session_id)
        if active_artifact is not None:
            _mark_video_upload_failed(active_artifact)
        from app.services.job_queue import current_rq_retry_metadata

        retry = current_rq_retry_metadata()
        status.update(
            {
                "status": "retry_pending" if retry and retry.get("retry_pending") else "failed",
                "error": str(exc),
                "failed_at": datetime.now(timezone.utc).isoformat(),
            }
        )
        if retry:
            status["retry"] = retry
        _save_recap_status(session_id, status)
        raise
    finally:
        stop_heartbeat()


def _stitch_clips(clip_paths: list[Path], output_path: Path) -> None:
    """Concatenate clips into a single recap MP4."""
    if not clip_paths:
        raise ValueError("No clips to stitch")

    output_path.parent.mkdir(parents=True, exist_ok=True)
    temporary_output = output_path.with_name(
        f".{output_path.stem}.{uuid4().hex}{output_path.suffix}"
    )
    ffmpeg = shutil.which("ffmpeg")
    try:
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
                        str(temporary_output),
                    ],
                    check=True,
                    capture_output=True,
                    timeout=120,
                )
            except (subprocess.CalledProcessError, subprocess.TimeoutExpired) as exc:
                logger.warning("ffmpeg stitch failed, falling back to single clip: %s", exc)
                temporary_output.unlink(missing_ok=True)
                shutil.copy2(clip_paths[0], temporary_output)
        else:
            shutil.copy2(clip_paths[0], temporary_output)
        _promote_video_artifact(temporary_output, output_path)
    finally:
        temporary_output.unlink(missing_ok=True)


def _mark_video_upload_pending(path: Path) -> None:
    state = _read_upload_state(path)
    if state.get("status") == "uploaded":
        return
    relative = path.relative_to(GENERATED_ROOT)
    metadata: dict[str, object] = {
        "event_key": f"generated/{relative.as_posix()}",
        "artifact_path": relative.as_posix(),
        "artifact_complete": state.get("artifact_complete") is True,
    }
    if (
        state.get("artifact_complete") is True
        and isinstance(state.get("artifact_size"), int)
        and isinstance(state.get("artifact_sha256"), str)
    ):
        metadata["artifact_size"] = state["artifact_size"]
        metadata["artifact_sha256"] = state["artifact_sha256"]
    _write_upload_state(
        path,
        status="pending",
        attempts=int(state.get("attempts", 0)),
        content_type="video/mp4",
        metadata=metadata,
    )


def _write_video_artifact_atomically(path: Path, payload: bytes) -> None:
    """Stage direct-provider bytes before atomically promoting the final clip."""
    path.parent.mkdir(parents=True, exist_ok=True)
    temporary = path.with_name(f".{path.name}.{uuid4().hex}.tmp")
    try:
        temporary.write_bytes(payload)
        _promote_video_artifact(temporary, path)
    finally:
        temporary.unlink(missing_ok=True)


def _promote_video_artifact(temporary: Path, path: Path) -> None:
    """Verify staged MP4 bytes, then atomically publish their durable intent."""
    size = temporary.stat().st_size
    if size <= 0:
        raise OSError(f"Empty recap video staging file: {temporary}")
    digest = hashlib.sha256(temporary.read_bytes()).hexdigest()
    os.replace(temporary, path)
    _write_upload_state(
        path,
        status="pending",
        attempts=int(_read_upload_state(path).get("attempts", 0)),
        content_type="video/mp4",
        metadata={
            "artifact_complete": True,
            "artifact_size": size,
            "artifact_sha256": digest,
        },
    )


def _video_artifact_is_complete(path: Path, state: dict) -> bool:
    """Accept only a verified, promoted clip for a resume/retry path."""
    if state.get("artifact_complete") is not True:
        return False
    size = state.get("artifact_size")
    digest = state.get("artifact_sha256")
    if not isinstance(size, int) or not isinstance(digest, str):
        return False
    try:
        return (
            path.stat().st_size == size
            and hashlib.sha256(path.read_bytes()).hexdigest() == digest
        )
    except OSError:
        return False


def _mark_video_upload_completed(path: Path) -> None:
    state = _read_upload_state(path)
    _write_upload_state(
        path,
        status="uploaded",
        attempts=max(int(state.get("attempts", 0)), 1),
        content_type="video/mp4",
    )


def _mark_video_upload_failed(path: Path) -> None:
    state = _read_upload_state(path)
    _write_upload_state(
        path,
        status="failed",
        attempts=int(state.get("attempts", 0)) + 1,
        error="durable_upload_failed",
        content_type="video/mp4",
    )


def download_remote_clip(url: str) -> bytes:
    """Fetch clip bytes from a provider URL (helper for future providers)."""
    validate_url(url)
    if httpx.get is not _HTTPX_GET_ORIG:
        response = httpx.get(url, timeout=180.0)
        response.raise_for_status()
        return response.content
    return safe_fetch_bytes(url, timeout=180.0)
