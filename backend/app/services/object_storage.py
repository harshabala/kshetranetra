"""S3/R2-compatible object storage for generated wargame media."""

from __future__ import annotations

import json
import logging
import threading
import time
from hashlib import sha256
from datetime import UTC, datetime
from itertools import islice
from pathlib import Path
from uuid import uuid4

from app.config import settings

logger = logging.getLogger(__name__)

GENERATED_ROOT = Path(__file__).resolve().parents[2] / "data" / "generated"
TELEMETRY_ROOT = Path(__file__).resolve().parents[2] / "data" / "telemetry"
_OBJECT_PREFIX = "generated"
_TELEMETRY_PREFIX = "telemetry"
_UPLOAD_STATE_SUFFIX = ".upload.json"
_PROBE_PREFIX = "_health/readiness/"
_MAX_JSON_READS = 500
_MAX_JSON_PAGES = 10
_JSON_PAGE_SIZE = 100
_MAX_JSON_DISCOVERY_READS = 1_000
_MAX_JSON_DISCOVERY_PAGES = 10
_PENDING_UPLOAD_RECOVERY_BATCH_SIZE = 20
_PENDING_UPLOAD_RECOVERY_SCAN_SIZE = 100
_PENDING_UPLOAD_RECOVERY_INTERVAL_SECONDS = 30.0

_pending_upload_recovery_lock = threading.Lock()
_pending_upload_recovery_active = False
_media_recovery_state_lock = threading.Lock()
_media_recovery_offset = 0
_media_recovery_root_index = 0
_media_recovery_cycle_complete = False
_media_recovery_cycle_has_pending = False
_media_recovery_roots_snapshot: tuple[Path, Path] | None = None


class ObjectStorageUnavailable(RuntimeError):
    """Raised when configured durable object storage cannot be used."""


def is_object_storage_enabled() -> bool:
    return bool(settings.s3_bucket.strip())


def validate_object_storage_configuration() -> None:
    """Fail startup when production cannot reach its configured bucket."""
    if not is_object_storage_enabled():
        raise ObjectStorageUnavailable(
            "Durable object storage is not configured; set S3_BUCKET"
        )
    ok, _error_code = check_object_storage_access()
    if not ok:
        logger.error("Configured object storage is unavailable")
        raise ObjectStorageUnavailable(
            "Configured durable object storage is unavailable"
        ) from None


def object_key_for_local_path(local_path: Path) -> str | None:
    """Map generated media and telemetry files to durable object keys."""
    resolved = local_path.resolve()
    for root, prefix in (
        (GENERATED_ROOT, _OBJECT_PREFIX),
        (TELEMETRY_ROOT, _TELEMETRY_PREFIX),
    ):
        try:
            relative = resolved.relative_to(root.resolve())
        except ValueError:
            continue
        return f"{prefix}/{relative.as_posix()}"
    return None


def upload_state_path(local_path: Path) -> Path:
    return local_path.with_name(f"{local_path.name}{_UPLOAD_STATE_SUFFIX}")


def _completed_upload_state_path(local_path: Path) -> Path:
    """Return the archival path for a completed, immutable outbox entry."""
    state_path = upload_state_path(local_path)
    return state_path.with_name(f"{state_path.name}.completed")


def _read_upload_state(local_path: Path) -> dict:
    for state_path in (upload_state_path(local_path), _completed_upload_state_path(local_path)):
        try:
            return json.loads(state_path.read_text(encoding="utf-8"))
        except (FileNotFoundError, json.JSONDecodeError, OSError):
            continue
    return {}


def _write_upload_state(
    local_path: Path,
    *,
    status: str,
    attempts: int,
    error: str | None = None,
    content_type: str = "application/octet-stream",
    metadata: dict[str, object] | None = None,
) -> None:
    previous = _read_upload_state(local_path)
    state = {
        "status": status,
        "attempts": attempts,
        "content_type": content_type,
        "updated_at": datetime.now(UTC).isoformat(),
    }
    for key in (
        "payload",
        "event_key",
        "destinations",
        "artifact_path",
        "artifact_complete",
        "artifact_size",
        "artifact_sha256",
    ):
        if key in previous:
            state[key] = previous[key]
    if metadata:
        state.update(metadata)
    if error:
        state["error"] = error
    path = upload_state_path(local_path)
    path.parent.mkdir(parents=True, exist_ok=True)
    temporary = path.with_name(f".{path.name}.{uuid4().hex}.tmp")
    try:
        temporary.write_text(json.dumps(state, separators=(",", ":")), encoding="utf-8")
        temporary.replace(path)
    finally:
        temporary.unlink(missing_ok=True)


def archive_completed_upload_state(local_path: Path) -> None:
    """Move a terminal outbox state out of the pending retry scan atomically."""
    state_path = upload_state_path(local_path)
    if not state_path.is_file():
        return
    state_path.replace(_completed_upload_state_path(local_path))


def _generated_artifact_is_complete(local_path: Path, state: dict) -> bool:
    """Reject a generated file that was not atomically promoted and verified."""
    try:
        local_path.resolve().relative_to(GENERATED_ROOT.resolve())
    except ValueError:
        return True

    # Pre-existing images did not have promotion metadata. Keep their retry
    # compatibility, but fail closed for recap videos: a partial MP4 can look
    # like a valid final path to a recovery worker.
    if "artifact_complete" not in state:
        return local_path.suffix.lower() != ".mp4"
    if state.get("artifact_complete") is not True:
        return False

    expected_size = state.get("artifact_size")
    expected_digest = state.get("artifact_sha256")
    if not isinstance(expected_size, int) or expected_size < 0:
        return False
    if not isinstance(expected_digest, str) or len(expected_digest) != 64:
        return False
    try:
        if local_path.stat().st_size != expected_size:
            return False
        return sha256(local_path.read_bytes()).hexdigest() == expected_digest
    except OSError:
        return False


def _file_integrity(local_path: Path) -> tuple[int, str]:
    """Return a size and digest without loading a recap video into memory."""
    digest = sha256()
    size = 0
    with local_path.open("rb") as handle:
        while chunk := handle.read(1024 * 1024):
            size += len(chunk)
            digest.update(chunk)
    return size, digest.hexdigest()


def _state_integrity(state: dict) -> tuple[int, str] | None:
    size = state.get("artifact_size")
    digest = state.get("artifact_sha256")
    if isinstance(size, int) and size >= 0 and isinstance(digest, str) and len(digest) == 64:
        return size, digest
    return None


def _remote_integrity(client, key: str) -> tuple[int, str] | None:
    """Read integrity metadata written alongside a durable media object."""
    try:
        head = client.head_object(Bucket=settings.s3_bucket, Key=key)
    except Exception:
        logger.warning("Unable to inspect durable media integrity key=%s", key, exc_info=True)
        return None
    metadata = head.get("Metadata") if isinstance(head, dict) else None
    if not isinstance(metadata, dict):
        return None
    digest = metadata.get("kshetranetra-sha256")
    declared_size = metadata.get("kshetranetra-size")
    try:
        size = int(declared_size)
    except (TypeError, ValueError):
        return None
    if size < 0 or not isinstance(digest, str) or len(digest) != 64:
        return None
    content_length = head.get("ContentLength") if isinstance(head, dict) else None
    if isinstance(content_length, int) and content_length != size:
        return None
    return size, digest


def _s3_client():
    import boto3
    from botocore.config import Config

    kwargs: dict = {
        "service_name": "s3",
        "region_name": settings.s3_region or "auto",
        "aws_access_key_id": settings.s3_access_key_id or None,
        "aws_secret_access_key": settings.s3_secret_access_key or None,
        "config": Config(
            signature_version="s3v4",
            connect_timeout=settings.s3_connect_timeout_seconds,
            read_timeout=settings.s3_read_timeout_seconds,
            retries={"mode": "standard", "total_max_attempts": settings.s3_max_attempts},
        ),
    }
    if settings.s3_endpoint_url:
        kwargs["endpoint_url"] = settings.s3_endpoint_url
    return boto3.client(**kwargs)


def check_object_storage_access() -> tuple[bool, str | None]:
    """Verify bucket write/read/delete permissions with a short-lived probe object."""
    if not is_object_storage_enabled():
        return False, "not_configured"

    client = None
    key = f"{_PROBE_PREFIX}{uuid4().hex}"
    payload = b"kshetranetra-object-storage-readiness"
    probe_ok = False
    delete_ok = True
    try:
        client = _s3_client()
        client.head_bucket(Bucket=settings.s3_bucket)
        client.put_object(
            Bucket=settings.s3_bucket,
            Key=key,
            Body=payload,
            ContentType="application/octet-stream",
        )
        response = client.get_object(Bucket=settings.s3_bucket, Key=key)
        if response["Body"].read() != payload:
            raise ObjectStorageUnavailable("object storage probe returned unexpected data")
        probe_ok = True
    except Exception:
        logger.exception("Durable object storage permission probe failed")
    finally:
        if client is not None:
            try:
                client.delete_object(Bucket=settings.s3_bucket, Key=key)
            except Exception:
                delete_ok = False
                logger.exception("Unable to delete object storage readiness probe")
    if probe_ok and delete_ok:
        return True, None
    return False, "unavailable"


def upload_file(
    local_path: Path,
    *,
    content_type: str,
    object_key: str | None = None,
    persist_state: bool = True,
) -> bool:
    """Upload a local generated media file to object storage when configured."""
    if not is_object_storage_enabled() or not local_path.is_file():
        return False

    if not _generated_artifact_is_complete(local_path, _read_upload_state(local_path)):
        logger.warning("Refusing to upload incomplete generated artifact: %s", local_path)
        return False

    key = object_key or object_key_for_local_path(local_path)
    if not key:
        if persist_state:
            _write_upload_state(
                local_path,
                status="failed",
                attempts=int(_read_upload_state(local_path).get("attempts", 0)) + 1,
                error="path_outside_durable_storage_roots",
                content_type=content_type,
            )
        logger.error("Object upload path is outside durable storage roots: %s", local_path)
        return False

    try:
        client = _s3_client()
        size, digest = _file_integrity(local_path)
        extra_args = {
            "ContentType": content_type,
            "Metadata": {
                "kshetranetra-sha256": digest,
                "kshetranetra-size": str(size),
            },
        }
        client.upload_file(
            str(local_path),
            settings.s3_bucket,
            key,
            ExtraArgs=extra_args,
        )
        if persist_state:
            attempts = int(_read_upload_state(local_path).get("attempts", 0)) + 1
            _write_upload_state(
                local_path,
                status="uploaded",
                attempts=attempts,
                content_type=content_type,
            )
        logger.info("Uploaded generated media to s3://%s/%s", settings.s3_bucket, key)
        return True
    except Exception as exc:
        if persist_state:
            attempts = int(_read_upload_state(local_path).get("attempts", 0)) + 1
            _write_upload_state(
                local_path,
                status="failed",
                attempts=attempts,
                error=str(exc),
                content_type=content_type,
            )
        logger.exception("Object storage upload failed for %s", local_path)
        return False


def download_file(key: str, dest: Path) -> bool:
    """Atomically download a verified durable object without exposing partial media."""
    if not is_object_storage_enabled():
        return False
    temporary = dest.with_name(f".{dest.name}.{uuid4().hex}.download")
    try:
        dest.parent.mkdir(parents=True, exist_ok=True)
        client = _s3_client()
        expected = _state_integrity(_read_upload_state(dest))
        if expected is None:
            expected = _remote_integrity(client, key)
        if expected is None:
            logger.warning("Refusing unverified durable media download key=%s", key)
            return False
        client.download_file(settings.s3_bucket, key, str(temporary))
        if not _downloaded_media_is_complete(temporary, expected):
            logger.warning("Discarding incomplete object storage download key=%s", key)
            if not _generated_artifact_is_complete(dest, _read_upload_state(dest)):
                dest.unlink(missing_ok=True)
            return False
        temporary.replace(dest)
        return True
    except Exception:
        logger.exception("Object storage download failed for key=%s", key)
        if not _generated_artifact_is_complete(dest, _read_upload_state(dest)):
            dest.unlink(missing_ok=True)
        return False
    finally:
        temporary.unlink(missing_ok=True)


def _downloaded_media_is_complete(temporary: Path, expected: tuple[int, str]) -> bool:
    """Validate a staged download before publishing it at its final path."""
    if not temporary.is_file():
        return False
    expected_size, expected_digest = expected
    try:
        actual_size, actual_digest = _file_integrity(temporary)
        return actual_size == expected_size and actual_digest == expected_digest
    except OSError:
        return False


def object_exists(key: str) -> bool:
    if not is_object_storage_enabled():
        return False
    try:
        client = _s3_client()
        client.head_object(Bucket=settings.s3_bucket, Key=key)
        return True
    except Exception:
        return False


def read_json_objects(
    prefix: str,
    *,
    limit: int | None = _MAX_JSON_READS,
    max_pages: int | None = _MAX_JSON_PAGES,
    min_distinct_sessions: int | None = None,
) -> list[dict]:
    """Read JSON objects under a prefix with bounded pagination.

    A session-discovery caller can request enough distinct session ids. In
    that mode the read stays bounded, but does not let one busy session use up
    the entire ordinary result window before later pages are inspected.
    """
    if not is_object_storage_enabled() or (limit is not None and limit <= 0):
        return []

    records: list[dict] = []
    requested_distinct = max(min_distinct_sessions or 0, 0)
    remaining = min(limit, _MAX_JSON_READS) if limit is not None else None
    if requested_distinct:
        # Recent keys are newest-first. Keep only the first (newest) event for
        # each session and continue one bounded page at a time until enough
        # distinct sessions have been found or the prefix is exhausted.
        read_budget = None
        pages = None
    else:
        read_budget = remaining
        pages = min(max(max_pages, 1), _MAX_JSON_PAGES) if max_pages is not None else None
    continuation_token: str | None = None
    distinct_sessions: set[str] = set()
    scanned_objects = 0
    try:
        client = _s3_client()
        page_number = 0
        while pages is None or page_number < pages:
            if read_budget is not None and scanned_objects >= read_budget:
                break
            page_number += 1
            request = {
                "Bucket": settings.s3_bucket,
                "Prefix": prefix,
                "MaxKeys": min(_JSON_PAGE_SIZE, read_budget - scanned_objects)
                if read_budget is not None
                else _JSON_PAGE_SIZE,
            }
            if continuation_token:
                request["ContinuationToken"] = continuation_token
            page = client.list_objects_v2(**request)
            for item in page.get("Contents", []):
                key = item.get("Key", "")
                if not key.endswith(".json"):
                    continue
                scanned_objects += 1
                body = None
                try:
                    response = client.get_object(Bucket=settings.s3_bucket, Key=key)
                    body = response["Body"]
                    payload = body.read()
                    record = json.loads(payload)
                    if isinstance(record, dict):
                        session_id = record.get("session_id")
                        if requested_distinct:
                            if session_id and str(session_id) not in distinct_sessions:
                                distinct_sessions.add(str(session_id))
                                records.append(record)
                        else:
                            records.append(record)
                            if session_id:
                                distinct_sessions.add(str(session_id))
                            if remaining is not None:
                                remaining -= 1
                except Exception:
                    logger.warning("Skipping unreadable JSON object key=%s", key, exc_info=True)
                finally:
                    if body is not None:
                        try:
                            body.close()
                        except Exception:
                            logger.debug("Failed to close JSON object body key=%s", key)
                if requested_distinct and len(distinct_sessions) >= requested_distinct:
                    return records
                if not requested_distinct and remaining == 0:
                    return records
            if not page.get("IsTruncated"):
                break
            continuation_token = page.get("NextContinuationToken")
            if not continuation_token:
                break
    except Exception:
        logger.warning("Unable to list durable JSON objects prefix=%s", prefix, exc_info=True)
    return records


def ensure_local_media(local_path: Path) -> Path:
    """Return a readable local path, fetching from object storage when needed."""
    if local_path.is_file():
        if _generated_artifact_is_complete(local_path, _read_upload_state(local_path)):
            return local_path
        local_path.unlink(missing_ok=True)

    key = object_key_for_local_path(local_path)
    if key and download_file(key, local_path):
        return local_path
    return local_path


def maybe_upload_generated_file(local_path: Path, *, content_type: str) -> bool:
    """Upload media or telemetry; configured failures remain retryable and explicit."""
    if not is_object_storage_enabled():
        return True
    if upload_file(local_path, content_type=content_type):
        return True
    raise ObjectStorageUnavailable(
        f"Durable object upload failed for {local_path.name}; retry state was recorded"
    )


def retry_pending_uploads(
    *,
    limit: int = _PENDING_UPLOAD_RECOVERY_BATCH_SIZE,
    scan_limit: int = _PENDING_UPLOAD_RECOVERY_SCAN_SIZE,
) -> int:
    """Retry a bounded batch of failed non-telemetry media uploads."""
    if not is_object_storage_enabled():
        return 0

    retried = 0
    candidates: list[tuple[int, str, Path, dict]] = []
    for state_path in _next_media_state_batch(scan_limit):
        local_path = Path(str(state_path)[: -len(_UPLOAD_STATE_SUFFIX)])
        state = _read_upload_state(local_path)
        if state.get("status") not in {"pending", "failed"}:
            continue
        if isinstance(state.get("destinations"), list):
            continue
        _note_media_pending()
        if not _generated_artifact_is_complete(local_path, state):
            logger.warning("Skipping incomplete generated artifact recovery: %s", local_path)
            continue
        if not local_path.is_file() and not _restore_pending_telemetry_payload(
            local_path, state
        ):
            continue
        attempts = state.get("attempts", 0)
        candidates.append(
            (
                attempts if isinstance(attempts, int) else 0,
                str(state.get("updated_at", "")),
                local_path,
                state,
            )
        )

    for _attempts, _updated_at, local_path, state in sorted(candidates)[:limit]:
        if upload_file(
            local_path,
            content_type=state.get("content_type", "application/octet-stream"),
        ):
            retried += 1
    return retried


def _has_pending_media_uploads(*, scan_limit: int = _PENDING_UPLOAD_RECOVERY_SCAN_SIZE) -> bool:
    """Return recovery progress without re-scanning a fixed first window."""
    del scan_limit  # The preceding retry owns the bounded scan budget.
    global _media_recovery_cycle_complete, _media_recovery_cycle_has_pending
    with _media_recovery_state_lock:
        if not _media_recovery_cycle_complete:
            return True
        has_pending = _media_recovery_cycle_has_pending
        _media_recovery_cycle_complete = False
        _media_recovery_cycle_has_pending = False
        return has_pending


def _media_recovery_roots() -> tuple[Path, Path]:
    return GENERATED_ROOT, TELEMETRY_ROOT


def _next_media_state_batch(scan_limit: int) -> list[Path]:
    """Advance a cursor through media state files without materializing an outbox."""
    global _media_recovery_offset, _media_recovery_root_index, _media_recovery_cycle_complete
    global _media_recovery_cycle_has_pending, _media_recovery_roots_snapshot
    if scan_limit <= 0:
        return []
    with _media_recovery_state_lock:
        roots = _media_recovery_roots()
        if _media_recovery_roots_snapshot != roots:
            _media_recovery_roots_snapshot = roots
            _media_recovery_offset = 0
            _media_recovery_root_index = 0
            _media_recovery_cycle_complete = False
            _media_recovery_cycle_has_pending = False
        for _ in roots:
            root = roots[_media_recovery_root_index]
            if not root.is_dir():
                _media_recovery_root_index = (_media_recovery_root_index + 1) % len(roots)
                _media_recovery_offset = 0
                if _media_recovery_root_index == 0:
                    _media_recovery_cycle_complete = True
                continue
            batch = list(
                islice(
                    root.rglob(f"*{_UPLOAD_STATE_SUFFIX}"),
                    _media_recovery_offset,
                    _media_recovery_offset + scan_limit,
                )
            )
            if batch:
                if len(batch) < scan_limit:
                    _media_recovery_root_index = (_media_recovery_root_index + 1) % len(roots)
                    _media_recovery_offset = 0
                    if _media_recovery_root_index == 0:
                        _media_recovery_cycle_complete = True
                else:
                    _media_recovery_offset += len(batch)
                return batch
            if _media_recovery_offset:
                # Exactly-full page: move to the next root before wrapping so
                # generated-media states cannot hide a telemetry-cache retry.
                _media_recovery_offset = 0
                _media_recovery_root_index = (_media_recovery_root_index + 1) % len(roots)
                if _media_recovery_root_index == 0:
                    _media_recovery_cycle_complete = True
                continue
            _media_recovery_root_index = (_media_recovery_root_index + 1) % len(roots)
            if _media_recovery_root_index == 0:
                _media_recovery_cycle_complete = True
        return []


def _note_media_pending() -> None:
    global _media_recovery_cycle_has_pending
    with _media_recovery_state_lock:
        _media_recovery_cycle_has_pending = True


def reset_pending_upload_recovery_state() -> None:
    """Clear in-memory media scan cursors; intended for tests."""
    global _media_recovery_offset, _media_recovery_root_index
    global _media_recovery_cycle_complete, _media_recovery_cycle_has_pending
    global _media_recovery_roots_snapshot
    with _media_recovery_state_lock:
        _media_recovery_offset = 0
        _media_recovery_root_index = 0
        _media_recovery_cycle_complete = False
        _media_recovery_cycle_has_pending = False
        _media_recovery_roots_snapshot = None


def start_pending_upload_recovery() -> None:
    """Schedule bounded media recovery without delaying worker startup."""
    global _pending_upload_recovery_active
    if not is_object_storage_enabled():
        return
    with _pending_upload_recovery_lock:
        if _pending_upload_recovery_active:
            return
        _pending_upload_recovery_active = True

    def retry_until_drained() -> None:
        global _pending_upload_recovery_active
        try:
            while is_object_storage_enabled():
                retry_pending_uploads()
                if not _has_pending_media_uploads():
                    return
                time.sleep(_PENDING_UPLOAD_RECOVERY_INTERVAL_SECONDS)
        except Exception:
            logger.exception("Background durable media recovery failed")
        finally:
            with _pending_upload_recovery_lock:
                _pending_upload_recovery_active = False

    threading.Thread(
        target=retry_until_drained,
        name="media-upload-recovery",
        daemon=True,
    ).start()


def _restore_pending_telemetry_payload(local_path: Path, state: dict) -> bool:
    """Recreate a telemetry event persisted in its outbox before a crash."""
    try:
        local_path.resolve().relative_to(TELEMETRY_ROOT.resolve())
    except ValueError:
        return False

    payload = state.get("payload")
    if local_path.suffix != ".json" or not isinstance(payload, str):
        return False
    try:
        decoded = json.loads(payload)
    except json.JSONDecodeError:
        logger.error("Pending telemetry outbox payload is corrupt: %s", local_path)
        return False
    if not isinstance(decoded, dict):
        return False

    try:
        local_path.parent.mkdir(parents=True, exist_ok=True)
        temporary = local_path.with_name(f".{local_path.name}.{uuid4().hex}.tmp")
        try:
            temporary.write_text(payload, encoding="utf-8")
            temporary.replace(local_path)
        finally:
            temporary.unlink(missing_ok=True)
    except OSError:
        logger.exception("Unable to restore pending telemetry event: %s", local_path)
        return False
    return True
