"""Per-session token/cost telemetry for wargame LLM, image, and video usage."""

from __future__ import annotations

import json
import logging
import threading
import time
from dataclasses import asdict, dataclass, field
from datetime import UTC, datetime
from pathlib import Path
from typing import Literal
from uuid import UUID, uuid4

from app.config import settings
from app.services.media_runtime_config import get_resolved_image_config
from app.services.object_storage import (
    ObjectStorageUnavailable,
    _read_upload_state,
    _write_upload_state,
    is_object_storage_enabled,
    maybe_upload_generated_file,
    read_json_objects,
)

logger = logging.getLogger(__name__)

TELEMETRY_DIR = Path(__file__).resolve().parents[2] / "data" / "telemetry"
TELEMETRY_FILE = TELEMETRY_DIR / "wargame_sessions.jsonl"

ESTIMATED_TOKENS_PER_LLM_CALL = 500
USD_PER_TOKEN = 0.000002
USD_PER_IMAGE = 0.02
_DURABLE_EVENT_PREFIX = "telemetry/events/recent/"
_DURABLE_SESSION_PREFIX = "telemetry/events/sessions/"
_DURABLE_READ_LIMIT = 500
_BACKGROUND_RETRY_INTERVAL_SECONDS = 30.0
_MAX_EVENT_TIMESTAMP_MILLISECONDS = 9_999_999_999_999
_USAGE_METRICS = (
    "llm_calls",
    "estimated_llm_tokens",
    "actual_llm_tokens",
    "images_generated",
    "videos_generated",
    "llm_usd",
    "image_usd",
    "video_usd",
    "estimated_usd",
)

TelemetryEvent = Literal["turn_resolve", "recap_complete"]

_lock = threading.Lock()
_session_stats: dict[str, "SessionTelemetry"] = {}
_last_emitted_usage: dict[str, dict[str, float | int]] = {}
_background_retry_lock = threading.Lock()
_background_retry_active = False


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
    usage_delta = _usage_delta(stats)
    record = {
        "event_id": event_id,
        "session_id": stats.session_id,
        "event": event,
        "turn": turn,
        "timestamp": stats.updated_at,
        "usage_delta": usage_delta,
        **{k: v for k, v in asdict(stats).items() if k not in {"session_id", "updated_at"}},
    }

    line = json.dumps(record, separators=(",", ":"))
    event_paths = (
        telemetry_event_path(event_id, timestamp=stats.updated_at),
        telemetry_session_event_path(
            stats.session_id, event_id, timestamp=stats.updated_at
        ),
    )
    # Create fully recoverable outbox entries before either local cache write.
    # Each copy uses an immutable object key: recent records select sessions,
    # while the session partition supplies the complete aggregate.
    for event_path in event_paths:
        _mark_event_upload_pending(
            event_path,
            payload=line,
            event_key=_event_key_for_path(event_path),
        )

    _append_local_cache(line)
    for event_path in event_paths:
        _write_event_payload(event_path, line)

    if is_object_storage_enabled():
        for event_path in event_paths:
            try:
                maybe_upload_generated_file(event_path, content_type="application/json")
                _mark_event_upload_completed(event_path)
            except ObjectStorageUnavailable as exc:
                _mark_event_upload_failed(event_path, error=str(exc))
                logger.error(
                    "Telemetry durable upload is pending retry session=%s event=%s",
                    stats.session_id,
                    event_id,
                )
        if _has_pending_telemetry_uploads():
            _schedule_pending_telemetry_retry()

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


def _append_local_cache(line: str) -> None:
    TELEMETRY_DIR.mkdir(parents=True, exist_ok=True)
    with _lock:
        with TELEMETRY_FILE.open("a", encoding="utf-8") as handle:
            handle.write(line + "\n")

def telemetry_event_path(event_id: str, *, timestamp: str | datetime) -> Path:
    """Return an immutable key whose ascending order is newest-first."""
    if isinstance(timestamp, str):
        parsed = datetime.fromisoformat(timestamp)
    else:
        parsed = timestamp
    if parsed.tzinfo is None:
        parsed = parsed.replace(tzinfo=UTC)
    milliseconds = int(parsed.astimezone(UTC).timestamp() * 1000)
    reverse_timestamp = max(_MAX_EVENT_TIMESTAMP_MILLISECONDS - milliseconds, 0)
    return TELEMETRY_DIR / "events" / "recent" / f"{reverse_timestamp:013d}-{event_id}.json"


def telemetry_session_event_path(
    session_id: UUID | str, event_id: str, *, timestamp: str | datetime
) -> Path:
    """Return the immutable per-session durable event path."""
    return (
        TELEMETRY_DIR
        / "events"
        / "sessions"
        / str(session_id)
        / telemetry_event_path(event_id, timestamp=timestamp).name
    )


def _event_key_for_path(event_path: Path) -> str:
    return f"telemetry/{event_path.relative_to(TELEMETRY_DIR).as_posix()}"


def _write_event_payload(event_path: Path, payload: str) -> None:
    event_path.parent.mkdir(parents=True, exist_ok=True)
    event_path.write_text(payload, encoding="utf-8")


def _usage_delta(stats: SessionTelemetry) -> dict[str, float | int]:
    current: dict[str, float | int] = {
        "llm_calls": stats.llm_calls,
        "estimated_llm_tokens": stats.estimated_llm_tokens,
        "actual_llm_tokens": stats.actual_llm_tokens or 0,
        "images_generated": stats.images_generated,
        "videos_generated": stats.videos_generated,
        "llm_usd": stats.llm_usd,
        "image_usd": stats.image_usd,
        "video_usd": stats.video_usd,
        "estimated_usd": stats.estimated_usd,
    }
    previous = _last_emitted_usage.get(stats.session_id, {})
    delta: dict[str, float | int] = {}
    for metric, value in current.items():
        change = value - previous.get(metric, 0)
        delta[metric] = round(change, 4) if isinstance(change, float) else change
    _last_emitted_usage[stats.session_id] = current
    return delta


def _mark_event_upload_pending(
    event_path: Path, *, payload: str, event_key: str
) -> None:
    state = _read_upload_state(event_path)
    if state.get("status") in {"pending", "failed", "uploaded"}:
        return
    _write_upload_state(
        event_path,
        status="pending",
        attempts=int(state.get("attempts", 0)),
        content_type="application/json",
        metadata={"payload": payload, "event_key": event_key},
    )


def _mark_event_upload_completed(event_path: Path) -> None:
    state = _read_upload_state(event_path)
    _write_upload_state(
        event_path,
        status="uploaded",
        attempts=max(int(state.get("attempts", 0)), 1),
        content_type="application/json",
    )


def _mark_event_upload_failed(event_path: Path, *, error: str) -> None:
    state = _read_upload_state(event_path)
    if state.get("status") == "failed":
        return
    _write_upload_state(
        event_path,
        status="failed",
        attempts=int(state.get("attempts", 0)) + 1,
        error=error,
        content_type="application/json",
    )


def retry_pending_telemetry_uploads(*, limit: int = 20) -> int:
    """Retry immutable telemetry events retained by this instance's local outbox."""
    if not is_object_storage_enabled() or limit <= 0:
        return 0

    retried = 0
    events_dir = TELEMETRY_DIR / "events"
    if not events_dir.is_dir():
        return retried

    attempted = 0
    for state_path in sorted(events_dir.rglob("*.json.upload.json")):
        event_path = Path(str(state_path)[: -len(".upload.json")])
        state = _read_upload_state(event_path)
        if state.get("status") not in {"pending", "failed"}:
            continue
        if not event_path.is_file() and not _restore_event_payload(event_path, state):
            continue
        attempted += 1
        try:
            if maybe_upload_generated_file(event_path, content_type="application/json"):
                _mark_event_upload_completed(event_path)
                retried += 1
        except ObjectStorageUnavailable as exc:
            _mark_event_upload_failed(event_path, error=str(exc))
        if attempted == limit:
            break
    return retried


def _restore_event_payload(event_path: Path, state: dict) -> bool:
    payload = state.get("payload")
    if not isinstance(payload, str):
        return False
    try:
        parsed = json.loads(payload)
    except json.JSONDecodeError:
        logger.error("Telemetry outbox payload is corrupt: %s", event_path)
        return False
    if not isinstance(parsed, dict):
        return False
    try:
        _write_event_payload(event_path, payload)
    except OSError:
        logger.exception("Unable to restore telemetry event from outbox: %s", event_path)
        return False
    return True


def _schedule_pending_telemetry_retry() -> None:
    """Keep one throttled outbox worker alive until pending events drain."""
    global _background_retry_active
    with _background_retry_lock:
        if _background_retry_active:
            return
        _background_retry_active = True

    def retry_until_drained() -> None:
        try:
            while is_object_storage_enabled():
                try:
                    retry_pending_telemetry_uploads(limit=1)
                except Exception:
                    logger.exception("Background telemetry outbox retry failed")
                if not _has_pending_telemetry_uploads():
                    return
                time.sleep(_BACKGROUND_RETRY_INTERVAL_SECONDS)
        finally:
            global _background_retry_active
            with _background_retry_lock:
                _background_retry_active = False

    threading.Thread(
        target=retry_until_drained,
        name="telemetry-outbox-retry",
        daemon=True,
    ).start()


def _has_pending_telemetry_uploads() -> bool:
    events_dir = TELEMETRY_DIR / "events"
    if not events_dir.is_dir():
        return False
    return any(
        _read_upload_state(Path(str(state_path)[: -len(".upload.json")])).get("status")
        in {"pending", "failed"}
        for state_path in events_dir.rglob("*.json.upload.json")
    )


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
    """Return current per-session totals, newest first."""
    if limit <= 0:
        return []

    if settings.environment.lower() == "production":
        recent_records = read_json_objects(
            _DURABLE_EVENT_PREFIX,
            limit=min(max(limit * 4, 200), _DURABLE_READ_LIMIT),
        )
        recent_by_session = _latest_telemetry_records(recent_records)
        selected = sorted(
            recent_by_session.values(),
            key=lambda item: item.get("timestamp", ""),
            reverse=True,
        )[:limit]
        records = []
        for selection in selected:
            session_id = selection.get("session_id")
            if not session_id:
                continue
            partition_records = read_json_objects(
                f"{_DURABLE_SESSION_PREFIX}{session_id}/",
                limit=None,
                max_pages=None,
            )
            records.extend(partition_records or [selection])
    else:
        records = _read_local_telemetry_records()

    latest = list(_aggregate_telemetry_records(records).values())
    latest.sort(key=lambda item: item.get("timestamp", ""), reverse=True)
    return latest[:limit]


def _read_local_telemetry_records() -> list[dict]:
    if not TELEMETRY_FILE.is_file():
        return []

    try:
        lines = TELEMETRY_FILE.read_text(encoding="utf-8").splitlines()
    except OSError:
        logger.exception("Failed to read wargame telemetry file")
        return []

    records: list[dict] = []
    for line in lines:
        line = line.strip()
        if not line:
            continue
        try:
            record = json.loads(line)
        except json.JSONDecodeError:
            logger.warning("Skipping corrupt telemetry line: %s", line[:120])
            continue
        if isinstance(record, dict):
            records.append(record)
    return records


def _latest_telemetry_records(records: list[dict]) -> dict[str, dict]:
    latest_by_session: dict[str, dict] = {}
    for record in records:
        session_id = record.get("session_id")
        if not session_id:
            continue
        existing = latest_by_session.get(str(session_id))
        if existing is None or record.get("timestamp", "") >= existing.get("timestamp", ""):
            latest_by_session[str(session_id)] = record
    return latest_by_session


def _aggregate_telemetry_records(records: list[dict]) -> dict[str, dict]:
    """Merge immutable deltas so one worker cannot overwrite another's totals."""
    records_by_session: dict[str, list[dict]] = {}
    for record in records:
        session_id = record.get("session_id")
        if session_id:
            records_by_session.setdefault(str(session_id), []).append(record)

    totals: dict[str, dict] = {}
    for session_id, session_records in records_by_session.items():
        session_records.sort(key=lambda item: item.get("timestamp", ""))
        delta_records = [
            item for item in session_records if isinstance(item.get("usage_delta"), dict)
        ]
        if not delta_records:
            totals[session_id] = _latest_telemetry_records(session_records)[session_id]
            continue

        total: dict[str, float | int | str | None] = {
            "session_id": session_id,
            **{metric: 0 for metric in _USAGE_METRICS},
            "last_event": None,
            "last_turn": None,
            "timestamp": "",
        }
        for record in delta_records:
            delta = record["usage_delta"]
            for metric in _USAGE_METRICS:
                if metric == "estimated_usd" and metric not in delta:
                    continue
                value = delta.get(metric, 0)
                if isinstance(value, (int, float)):
                    total[metric] = round(float(total[metric]) + value, 4)
            if "estimated_usd" not in delta:
                total["estimated_usd"] = round(
                    float(total["estimated_usd"])
                    + sum(
                        float(delta.get(metric, 0))
                        for metric in ("llm_usd", "image_usd", "video_usd")
                        if isinstance(delta.get(metric, 0), (int, float))
                    ),
                    4,
                )
            total["timestamp"] = record.get("timestamp", total["timestamp"])
            total["last_event"] = record.get("event", total["last_event"])
            turn = record.get("turn")
            if not isinstance(turn, int):
                turn = record.get("last_turn")
            if isinstance(turn, int):
                previous_turn = total["last_turn"]
                total["last_turn"] = max(previous_turn or 0, turn)
        totals[session_id] = total
    return totals


def reset_telemetry_state() -> None:
    """Clear in-memory counters — intended for tests."""
    global _background_retry_active
    with _lock:
        _session_stats.clear()
        _last_emitted_usage.clear()
    with _background_retry_lock:
        _background_retry_active = False


def set_telemetry_file(path: Path) -> None:
    """Redirect telemetry output — intended for tests."""
    global TELEMETRY_FILE, TELEMETRY_DIR
    TELEMETRY_FILE = path
    TELEMETRY_DIR = path.parent
