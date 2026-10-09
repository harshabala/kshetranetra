"""Per-session token/cost telemetry for wargame LLM, image, and video usage."""

from __future__ import annotations

import json
import logging
import threading
import time
from itertools import islice
from dataclasses import asdict, dataclass, field
from datetime import UTC, datetime
from pathlib import Path
from typing import Literal
from uuid import UUID, uuid4

from app.config import settings
from app.services.media_runtime_config import get_resolved_image_config
from app.services.object_storage import (
    _read_upload_state,
    _write_upload_state,
    archive_completed_upload_state,
    is_object_storage_enabled,
    read_json_objects,
    upload_file,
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
_TELEMETRY_RECOVERY_BATCH_SIZE = 20
_TELEMETRY_RECOVERY_SCAN_MAX_SIZE = 100
_TELEMETRY_COMPLETED_RETENTION_SECONDS = 7 * 24 * 60 * 60
_TELEMETRY_COMPLETED_PRUNE_BATCH_SIZE = 100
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
_telemetry_recovery_state_lock = threading.Lock()
_telemetry_recovery_offset = 0
_telemetry_recovery_cycle_complete = False
_telemetry_recovery_cycle_has_pending = False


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
    ledger_path = event_paths[0]
    _mark_event_ledger_pending(ledger_path, event_paths, payload=line)

    _append_local_cache(line)
    for event_path in event_paths:
        _write_event_payload(event_path, line)

    if is_object_storage_enabled():
        _reconcile_event_ledger(ledger_path)
        # The supervisor also prunes completed entries. Scheduling it after
        # every durable write keeps retention bounded even when uploads never
        # fail, while its single-flight guard avoids duplicate workers.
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
    """Atomically cache the ledger payload; recovery always overwrites stale bytes."""
    event_path.parent.mkdir(parents=True, exist_ok=True)
    temporary = event_path.with_name(f".{event_path.name}.{uuid4().hex}.tmp")
    try:
        temporary.write_text(payload, encoding="utf-8")
        temporary.replace(event_path)
    finally:
        temporary.unlink(missing_ok=True)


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


def _mark_event_ledger_pending(
    ledger_path: Path, event_paths: tuple[Path, Path], *, payload: str
) -> None:
    state = _read_upload_state(ledger_path)
    if isinstance(state.get("destinations"), list):
        return
    _write_upload_state(
        ledger_path,
        status="pending",
        attempts=int(state.get("attempts", 0)),
        content_type="application/json",
        metadata={
            "payload": payload,
            "event_key": _event_key_for_path(ledger_path),
            "destinations": [
                {
                    "path": path.relative_to(TELEMETRY_DIR).as_posix(),
                    "key": _event_key_for_path(path),
                    "status": "pending",
                    "attempts": 0,
                }
                for path in event_paths
            ],
        },
    )


def retry_pending_telemetry_uploads(*, limit: int = 20) -> int:
    """Retry immutable telemetry events retained by this instance's local outbox."""
    if not is_object_storage_enabled() or limit <= 0:
        return 0

    retried = 0
    events_dir = TELEMETRY_DIR / "events"
    if not events_dir.is_dir():
        return retried

    scan_limit = min(max(limit * 2, limit), _TELEMETRY_RECOVERY_SCAN_MAX_SIZE)
    candidates: list[tuple[int, str, Path]] = []
    for state_path in _next_telemetry_ledger_batch(events_dir, scan_limit):
        event_path = Path(str(state_path)[: -len(".upload.json")])
        state = _read_upload_state(event_path)
        if state.get("status") == "uploaded":
            # A crash after ledger completion but before archival must not
            # leave a terminal entry consuming every later recovery batch.
            archive_completed_upload_state(event_path)
            continue
        if state.get("status") not in {"pending", "failed"}:
            continue
        destinations = state.get("destinations")
        if not isinstance(destinations, list):
            continue
        _note_pending_telemetry()
        # Attempts and timestamps are persisted in the ledger. Ordering the
        # bounded batch by those values prevents a permanently failing first
        # path from starving later durable events after process restarts.
        attempts = state.get("attempts", 0)
        candidates.append(
            (
                attempts if isinstance(attempts, int) else 0,
                str(state.get("updated_at", "")),
                event_path,
            )
        )

    for _attempts, _updated_at, event_path in sorted(candidates)[:limit]:
        if _reconcile_event_ledger(event_path):
            retried += 1
    return retried


def _next_telemetry_ledger_batch(events_dir: Path, scan_limit: int) -> list[Path]:
    """Advance the durable telemetry cursor by one bounded page."""
    global _telemetry_recovery_offset, _telemetry_recovery_cycle_complete
    if scan_limit <= 0:
        return []
    with _telemetry_recovery_state_lock:
        batch = list(
            islice(
                events_dir.rglob("*.json.upload.json"),
                _telemetry_recovery_offset,
                _telemetry_recovery_offset + scan_limit,
            )
        )
        if batch:
            if len(batch) < scan_limit:
                _telemetry_recovery_offset = 0
                _telemetry_recovery_cycle_complete = True
            else:
                _telemetry_recovery_offset += len(batch)
            return batch
        if _telemetry_recovery_offset:
            # A page exactly filled the prior call. Complete the cycle and
            # restart so lower-attempt ledgers in that page still rotate.
            _telemetry_recovery_offset = 0
            _telemetry_recovery_cycle_complete = True
            batch = list(islice(events_dir.rglob("*.json.upload.json"), scan_limit))
            if batch:
                _telemetry_recovery_offset = len(batch) if len(batch) == scan_limit else 0
                return batch
        _telemetry_recovery_cycle_complete = True
        return []


def _note_pending_telemetry() -> None:
    global _telemetry_recovery_cycle_has_pending
    with _telemetry_recovery_state_lock:
        _telemetry_recovery_cycle_has_pending = True


def prune_completed_telemetry_outbox(
    *,
    max_entries: int = _TELEMETRY_COMPLETED_PRUNE_BATCH_SIZE,
    max_age_seconds: float = _TELEMETRY_COMPLETED_RETENTION_SECONDS,
) -> int:
    """Bound retention for completed telemetry payloads and their ledgers."""
    if max_entries <= 0 or max_age_seconds < 0:
        return 0
    events_dir = TELEMETRY_DIR / "events"
    if not events_dir.is_dir():
        return 0

    scan_limit = max(max_entries * 10, _TELEMETRY_COMPLETED_PRUNE_BATCH_SIZE)
    completed = list(
        islice(events_dir.rglob("*.json.upload.json.completed"), scan_limit)
    )
    cutoff = time.time() - max_age_seconds
    removed = 0
    def modified_at(path: Path) -> float:
        try:
            return path.stat().st_mtime
        except OSError:
            return float("inf")

    for state_path in sorted(completed, key=modified_at):
        if removed >= max_entries:
            break
        try:
            if state_path.stat().st_mtime > cutoff:
                continue
            ledger_path = Path(str(state_path)[: -len(".upload.json.completed")])
            state = _read_upload_state(ledger_path)
            if state.get("status") != "uploaded":
                continue
            destinations = state.get("destinations")
            if not isinstance(destinations, list):
                continue
            payload_paths: list[Path] = []
            for destination in destinations:
                path_value = destination.get("path") if isinstance(destination, dict) else None
                if not isinstance(path_value, str):
                    payload_paths = []
                    break
                payload_path = (TELEMETRY_DIR / path_value).resolve()
                payload_path.relative_to(TELEMETRY_DIR.resolve())
                payload_paths.append(payload_path)
            if not payload_paths:
                continue
            for payload_path in payload_paths:
                payload_path.unlink(missing_ok=True)
            state_path.unlink(missing_ok=True)
            removed += 1
        except (OSError, ValueError):
            logger.warning("Unable to prune completed telemetry outbox %s", state_path, exc_info=True)
    return removed


_inflight_ledgers: set[str] = set()
_inflight_ledgers_lock = threading.Lock()


def _reconcile_event_ledger(ledger_path: Path) -> bool:
    """Reconcile one ledger, unless another thread is already doing so.

    The request thread and the background outbox worker can both reach a
    freshly written pending ledger; without this single-flight guard they
    upload the same objects twice. Returns False when skipped.
    """
    key = str(Path(ledger_path).resolve())
    with _inflight_ledgers_lock:
        if key in _inflight_ledgers:
            return False
        _inflight_ledgers.add(key)
    try:
        return _reconcile_event_ledger_once(ledger_path)
    finally:
        with _inflight_ledgers_lock:
            _inflight_ledgers.discard(key)


def _reconcile_event_ledger_once(ledger_path: Path) -> bool:
    """Reconcile both immutable destinations from one atomic event ledger."""
    state = _read_upload_state(ledger_path)
    payload = state.get("payload")
    destinations = state.get("destinations")
    if not isinstance(payload, str) or not isinstance(destinations, list):
        return False

    updated_destinations = [
        dict(destination) for destination in destinations if isinstance(destination, dict)
    ]
    if len(updated_destinations) != len(destinations):
        return False
    for index, destination in enumerate(updated_destinations):
        if not isinstance(destination, dict):
            continue
        path_value = destination.get("path")
        key = destination.get("key")
        if not isinstance(path_value, str) or not isinstance(key, str):
            return False
        event_path = (TELEMETRY_DIR / path_value).resolve()
        try:
            event_path.relative_to(TELEMETRY_DIR.resolve())
        except ValueError:
            return False
        updated = dict(destination)
        if updated.get("status") == "uploaded":
            continue
        try:
            # The ledger is authoritative. Always rebuild the local cache so
            # an interrupted write cannot become a durable telemetry event.
            _write_event_payload(event_path, payload)
        except OSError:
            continue
        try:
            if upload_file(
                event_path,
                content_type="application/json",
                object_key=key,
                persist_state=False,
            ):
                updated["status"] = "uploaded"
        except Exception as exc:
            # Keep the atomic ledger pending even if a client wrapper raises
            # instead of returning False. SystemExit/KeyboardInterrupt are
            # deliberately not caught: they model a real process crash.
            updated["error"] = str(exc)
            logger.warning(
                "Telemetry durable upload is pending retry key=%s", key, exc_info=True
            )
        updated["attempts"] = int(updated.get("attempts", 0)) + 1
        updated_destinations[index] = updated
        _write_event_ledger(ledger_path, state, updated_destinations)

    complete = bool(updated_destinations) and all(
        destination.get("status") == "uploaded" for destination in updated_destinations
    )
    _write_event_ledger(ledger_path, state, updated_destinations, complete=complete)
    return complete


def _write_event_ledger(
    ledger_path: Path,
    state: dict,
    destinations: list[dict],
    *,
    complete: bool | None = None,
) -> None:
    if complete is None:
        complete = bool(destinations) and all(
            destination.get("status") == "uploaded" for destination in destinations
        )
    _write_upload_state(
        ledger_path,
        status="uploaded" if complete else "pending",
        attempts=int(state.get("attempts", 0)) + 1,
        content_type="application/json",
        metadata={
            "payload": state.get("payload"),
            "event_key": state.get("event_key"),
            "destinations": destinations,
        },
    )
    if complete:
        archive_completed_upload_state(ledger_path)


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
                    retry_pending_telemetry_uploads(limit=_TELEMETRY_RECOVERY_BATCH_SIZE)
                except Exception:
                    logger.exception("Background telemetry outbox retry failed")
                # Retention is independent of current retry state: one
                # unavailable object must not retain completed ledgers forever.
                prune_completed_telemetry_outbox()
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


def _has_pending_telemetry_uploads(
    *, scan_limit: int = _TELEMETRY_RECOVERY_SCAN_MAX_SIZE
) -> bool:
    """Report state from the preceding bounded retry page, never full-scan."""
    del scan_limit  # The preceding retry owns the bounded scan budget.
    global _telemetry_recovery_cycle_complete, _telemetry_recovery_cycle_has_pending
    with _telemetry_recovery_state_lock:
        if not _telemetry_recovery_cycle_complete:
            return True
        has_pending = _telemetry_recovery_cycle_has_pending
        _telemetry_recovery_cycle_complete = False
        _telemetry_recovery_cycle_has_pending = False
        return has_pending


def start_telemetry_outbox_recovery() -> None:
    """Schedule recovery of persisted telemetry ledgers without blocking startup."""
    if is_object_storage_enabled():
        _schedule_pending_telemetry_retry()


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
            limit=_DURABLE_READ_LIMIT,
            min_distinct_sessions=limit,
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
    reset_telemetry_outbox_recovery_state()


def reset_telemetry_outbox_recovery_state() -> None:
    """Clear in-memory durable-outbox scan state; intended for tests."""
    global _telemetry_recovery_offset
    global _telemetry_recovery_cycle_complete, _telemetry_recovery_cycle_has_pending
    with _telemetry_recovery_state_lock:
        _telemetry_recovery_offset = 0
        _telemetry_recovery_cycle_complete = False
        _telemetry_recovery_cycle_has_pending = False


def set_telemetry_file(path: Path) -> None:
    """Redirect telemetry output — intended for tests."""
    global TELEMETRY_FILE, TELEMETRY_DIR
    TELEMETRY_FILE = path
    TELEMETRY_DIR = path.parent
