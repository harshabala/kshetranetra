"""Per-session token/cost telemetry for wargame LLM, image, and video usage."""

from __future__ import annotations

import json
import logging
import threading
from dataclasses import asdict, dataclass, field
from datetime import UTC, datetime
from pathlib import Path
from typing import Literal
from uuid import UUID, uuid4

from app.services.media_runtime_config import get_resolved_image_config
from app.services.object_storage import (
    ObjectStorageUnavailable,
    _read_upload_state,
    _write_upload_state,
    is_object_storage_enabled,
    maybe_upload_generated_file,
)

logger = logging.getLogger(__name__)

TELEMETRY_DIR = Path(__file__).resolve().parents[2] / "data" / "telemetry"
TELEMETRY_FILE = TELEMETRY_DIR / "wargame_sessions.jsonl"

ESTIMATED_TOKENS_PER_LLM_CALL = 500
USD_PER_TOKEN = 0.000002
USD_PER_IMAGE = 0.02

TelemetryEvent = Literal["turn_resolve", "recap_complete"]

_lock = threading.Lock()
_session_stats: dict[str, "SessionTelemetry"] = {}


@dataclass
class SessionTelemetry:
    """Cumulative per-session usage counters."""

    session_id: str
    llm_calls: int = 0
    estimated_llm_tokens: int = 0
    actual_llm_tokens: int | None = None
    images_generated: int = 0
    videos_generated: int = 0
    llm_usd: float = 0.0
    image_usd: float = 0.0
    video_usd: float = 0.0
    estimated_usd: float = 0.0
    last_event: TelemetryEvent | None = None
    last_turn: int | None = None
    updated_at: str = field(default_factory=lambda: datetime.now(UTC).isoformat())

    def recompute_total(self) -> None:
        self.estimated_usd = round(self.llm_usd + self.image_usd + self.video_usd, 4)


def _get_or_create(session_id: UUID | str) -> SessionTelemetry:
    key = str(session_id)
    stats = _session_stats.get(key)
    if stats is None:
        stats = SessionTelemetry(session_id=key)
        _session_stats[key] = stats
    return stats


def _image_unit_cost() -> float:
    provider = get_resolved_image_config().provider
    return 0.0 if provider == "mock" else USD_PER_IMAGE


def _billing_llm_tokens(stats: SessionTelemetry) -> int:
    return (stats.actual_llm_tokens or 0) + stats.estimated_llm_tokens


def record_llm_calls(
    session_id: UUID | str,
    *,
    calls: int = 1,
    tokens: int | None = None,
) -> SessionTelemetry:
    """Record LLM adjudication calls (typically one per turn, plus retries)."""
    stats = _get_or_create(session_id)
    stats.llm_calls += max(calls, 0)
    if tokens is not None:
        stats.actual_llm_tokens = (stats.actual_llm_tokens or 0) + max(tokens, 0)
    else:
        stats.estimated_llm_tokens += max(calls, 0) * ESTIMATED_TOKENS_PER_LLM_CALL
    stats.llm_usd = round(_billing_llm_tokens(stats) * USD_PER_TOKEN, 4)
    stats.recompute_total()
    stats.updated_at = datetime.now(UTC).isoformat()
    return stats


def record_images_generated(
    session_id: UUID | str,
    *,
    count: int = 1,
) -> SessionTelemetry:
    """Record newly generated images (excludes cache hits)."""
    if count <= 0:
        return _get_or_create(session_id)

    stats = _get_or_create(session_id)
    stats.images_generated += count
    stats.image_usd = round(stats.images_generated * _image_unit_cost(), 4)
    stats.recompute_total()
    stats.updated_at = datetime.now(UTC).isoformat()
    return stats


def record_videos_generated(
    session_id: UUID | str,
    *,
    clip_count: int,
    estimated_usd: float,
) -> SessionTelemetry:
    """Record recap video clips generated for a session."""
    stats = _get_or_create(session_id)
    stats.videos_generated += max(clip_count, 0)
    stats.video_usd = round(float(estimated_usd), 4)
    stats.recompute_total()
    stats.updated_at = datetime.now(UTC).isoformat()
    return stats


def append_session_telemetry(
    session_id: UUID | str,
    event: TelemetryEvent,
    *,
    turn: int | None = None,
) -> dict:
    """Persist a telemetry snapshot to the JSONL log."""
    stats = _get_or_create(session_id)
    stats.last_event = event
    if turn is not None:
        stats.last_turn = turn
    stats.updated_at = datetime.now(UTC).isoformat()

    event_id = uuid4().hex
    record = {
        "event_id": event_id,
        "session_id": stats.session_id,
        "event": event,
        "turn": turn,
        "timestamp": stats.updated_at,
        **{k: v for k, v in asdict(stats).items() if k not in {"session_id", "updated_at"}},
    }

    TELEMETRY_DIR.mkdir(parents=True, exist_ok=True)
    line = json.dumps(record, separators=(",", ":"))
    with _lock:
        with TELEMETRY_FILE.open("a", encoding="utf-8") as handle:
            handle.write(line + "\n")

    event_path = TELEMETRY_DIR / "events" / f"{event_id}.json"
    event_path.parent.mkdir(parents=True, exist_ok=True)
    event_path.write_text(line, encoding="utf-8")

    if is_object_storage_enabled():
        try:
            maybe_upload_generated_file(event_path, content_type="application/json")
        except ObjectStorageUnavailable as exc:
            _mark_event_upload_failed(event_path, error=str(exc))
            logger.error(
                "Telemetry durable upload is pending retry session=%s event=%s",
                stats.session_id,
                event_id,
            )

    logger.info(
        "Wargame telemetry session=%s event=%s llm_calls=%s images=%s videos=%s usd=%.4f",
        stats.session_id,
        event,
        stats.llm_calls,
        stats.images_generated,
        stats.videos_generated,
        stats.estimated_usd,
    )
    return record


def _mark_event_upload_failed(event_path: Path, *, error: str) -> None:
    state = _read_upload_state(event_path)
    _write_upload_state(
        event_path,
        status="failed",
        attempts=int(state.get("attempts", 0)) + 1,
        error=error,
        content_type="application/json",
    )


def retry_pending_telemetry_uploads() -> int:
    """Retry immutable telemetry events retained by this instance's local outbox."""
    if not is_object_storage_enabled():
        return 0

    retried = 0
    events_dir = TELEMETRY_DIR / "events"
    if not events_dir.is_dir():
        return retried

    for state_path in events_dir.glob("*.json.upload.json"):
        event_path = Path(str(state_path)[: -len(".upload.json")])
        state = _read_upload_state(event_path)
        if state.get("status") != "failed" or not event_path.is_file():
            continue
        try:
            if maybe_upload_generated_file(event_path, content_type="application/json"):
                _write_upload_state(
                    event_path,
                    status="uploaded",
                    attempts=int(state.get("attempts", 0)) + 1,
                    content_type="application/json",
                )
                retried += 1
        except ObjectStorageUnavailable as exc:
            _mark_event_upload_failed(event_path, error=str(exc))
    return retried


def get_session_telemetry(session_id: UUID | str) -> SessionTelemetry | None:
    key = str(session_id)
    return _session_stats.get(key)


def get_hub_telemetry_summary() -> dict[str, float | int]:
    """Community-wide LLM usage summary from recent session telemetry."""
    records = list_recent_session_telemetry(limit=200)
    with_turns = [
        record
        for record in records
        if (record.get("llm_calls") or 0) > 0 and (record.get("last_turn") or 0) > 0
    ]
    if not with_turns:
        return {"sessions_with_turns": 0, "avg_llm_calls": 0.0}

    per_turn_rates = [
        (record.get("llm_calls") or 0) / max(record.get("last_turn") or 1, 1)
        for record in with_turns
    ]
    return {
        "sessions_with_turns": len(with_turns),
        "avg_llm_calls": round(sum(per_turn_rates) / len(per_turn_rates), 2),
    }


def list_recent_session_telemetry(*, limit: int = 50) -> list[dict]:
    """Return the latest telemetry record per session, newest first."""
    if limit <= 0:
        return []

    if not TELEMETRY_FILE.is_file():
        return []

    latest_by_session: dict[str, dict] = {}
    try:
        lines = TELEMETRY_FILE.read_text(encoding="utf-8").splitlines()
    except OSError:
        logger.exception("Failed to read wargame telemetry file")
        return []

    for line in lines:
        line = line.strip()
        if not line:
            continue
        try:
            record = json.loads(line)
        except json.JSONDecodeError:
            logger.warning("Skipping corrupt telemetry line: %s", line[:120])
            continue
        session_id = record.get("session_id")
        if not session_id:
            continue
        latest_by_session[str(session_id)] = record

    records = list(latest_by_session.values())
    records.sort(key=lambda item: item.get("timestamp", ""), reverse=True)
    return records[:limit]


def reset_telemetry_state() -> None:
    """Clear in-memory counters — intended for tests."""
    with _lock:
        _session_stats.clear()


def set_telemetry_file(path: Path) -> None:
    """Redirect telemetry output — intended for tests."""
    global TELEMETRY_FILE, TELEMETRY_DIR
    TELEMETRY_FILE = path
    TELEMETRY_DIR = path.parent
