"""Tests for wargame token/cost telemetry."""

import json
import asyncio
import os
import threading
import time
import uuid
from datetime import UTC, datetime, timedelta
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import MagicMock, call, patch

import pytest

from app.services import object_storage, wargame_telemetry
from app.services.wargame_telemetry import (
    append_session_telemetry,
    get_hub_telemetry_summary,
    list_recent_session_telemetry,
    record_images_generated,
    record_llm_calls,
    record_videos_generated,
    reset_telemetry_state,
    set_telemetry_file,
)


@pytest.fixture
def telemetry_file(tmp_path: Path):
    path = tmp_path / "wargame_sessions.jsonl"
    set_telemetry_file(path)
    reset_telemetry_state()
    yield path
    reset_telemetry_state()


def _create_pending_event_ledger(*, event_id: str | None = None) -> tuple[Path, tuple[Path, Path]]:
    """Create one atomic telemetry outbox whose two destinations are pending."""
    event_id = event_id or uuid.uuid4().hex
    session_id = str(uuid.uuid4())
    timestamp = datetime.now(UTC).isoformat()
    payload = json.dumps(
        {
            "event_id": event_id,
            "session_id": session_id,
            "event": "turn_resolve",
            "timestamp": timestamp,
            "usage_delta": {"llm_calls": 1},
        },
        separators=(",", ":"),
    )
    event_paths = (
        wargame_telemetry.telemetry_event_path(event_id, timestamp=timestamp),
        wargame_telemetry.telemetry_session_event_path(
            session_id, event_id, timestamp=timestamp
        ),
    )
    wargame_telemetry._mark_event_ledger_pending(
        event_paths[0], event_paths, payload=payload
    )
    return event_paths[0], event_paths


class TestWargameTelemetryService:
    def test_record_llm_calls_and_append(self, telemetry_file: Path):
        session_id = uuid.uuid4()
        record_llm_calls(session_id, calls=2)
        record = append_session_telemetry(session_id, "turn_resolve", turn=1)

        assert record["llm_calls"] == 2
        assert record["estimated_llm_tokens"] == 1000
        assert record["actual_llm_tokens"] is None
        assert record["llm_usd"] == 0.002
        assert record["estimated_usd"] == 0.002

        lines = telemetry_file.read_text(encoding="utf-8").strip().splitlines()
        assert len(lines) == 1
        persisted = json.loads(lines[0])
        assert persisted["session_id"] == str(session_id)
        assert persisted["event"] == "turn_resolve"

    def test_configured_telemetry_requests_durable_upload(self, telemetry_file: Path):
        session_id = uuid.uuid4()
        with (
            patch("app.services.wargame_telemetry.is_object_storage_enabled", return_value=True),
            patch(
                "app.services.wargame_telemetry.upload_file",
                return_value=True,
            ) as upload,
        ):
            append_session_telemetry(session_id, "turn_resolve", turn=1)

        assert upload.call_count == 2
        uploaded_paths = [call.args[0] for call in upload.call_args_list]
        assert uploaded_paths[0].parent.name == "recent"
        assert uploaded_paths[1].parent.parent.name == "sessions"
        assert all(call.kwargs["content_type"] == "application/json" for call in upload.call_args_list)
        assert all(call.kwargs["persist_state"] is False for call in upload.call_args_list)
        assert all(call.kwargs["object_key"].startswith("telemetry/events/") for call in upload.call_args_list)

    def test_configured_telemetry_uses_unique_durable_event_objects(self, telemetry_file: Path):
        # This test covers the synchronous fanout on append. Keep the
        # background outbox worker (and any worker left over from an earlier
        # test, which scans the same patched TELEMETRY_DIR) out of the count.
        with (
            patch("app.services.wargame_telemetry.is_object_storage_enabled", return_value=True),
            patch("app.services.wargame_telemetry._schedule_pending_telemetry_retry"),
            patch("app.services.wargame_telemetry.retry_pending_telemetry_uploads", return_value=0),
            patch(
                "app.services.wargame_telemetry.upload_file",
                return_value=True,
            ) as upload,
        ):
            append_session_telemetry(uuid.uuid4(), "turn_resolve", turn=1)
            append_session_telemetry(uuid.uuid4(), "turn_resolve", turn=1)

        # Retry threads left running by earlier tests can call the patched
        # upload_file for *their* telemetry dirs; count only this test's files.
        root = telemetry_file.parent.resolve()
        uploaded_paths = [
            call.args[0]
            for call in upload.call_args_list
            if Path(call.args[0]).resolve().is_relative_to(root)
        ]
        assert len(uploaded_paths) == 4
        assert len({path.name for path in uploaded_paths}) == 2
        assert sum(path.parent.name == "recent" for path in uploaded_paths) == 2
        assert sum(path.parent.parent.name == "sessions" for path in uploaded_paths) == 2

    def test_failed_durable_event_upload_is_retained_and_retried(self, telemetry_file: Path):
        session_id = uuid.uuid4()
        with (
            patch("app.services.wargame_telemetry.is_object_storage_enabled", return_value=True),
            patch("app.services.wargame_telemetry._schedule_pending_telemetry_retry"),
            patch(
                "app.services.wargame_telemetry.upload_file",
                return_value=False,
            ) as upload,
        ):
            record = append_session_telemetry(session_id, "turn_resolve", turn=1)

        assert upload.call_count == 2
        ledger_states = list((telemetry_file.parent / "events").rglob("*.json.upload.json"))
        assert len(ledger_states) == 1
        ledger_path = Path(str(ledger_states[0]).removesuffix(".upload.json"))
        ledger = object_storage._read_upload_state(ledger_path)
        assert ledger["status"] == "pending"
        assert json.loads(ledger["payload"]) == record
        assert len(ledger["destinations"]) == 2
        assert {destination["status"] for destination in ledger["destinations"]} == {"pending"}
        event_paths = tuple(
            telemetry_file.parent / destination["path"]
            for destination in ledger["destinations"]
        )
        for event_path in event_paths:
            assert event_path.is_file()
            assert json.loads(event_path.read_text(encoding="utf-8")) == record

        with (
            patch("app.services.wargame_telemetry.is_object_storage_enabled", return_value=True),
            patch(
                "app.services.wargame_telemetry.upload_file",
                return_value=True,
            ) as upload,
        ):
            assert wargame_telemetry.retry_pending_telemetry_uploads() == 1

        assert upload.call_count == 2
        assert {call.args[0] for call in upload.call_args_list} == set(event_paths)
        recovered = object_storage._read_upload_state(ledger_path)
        assert recovered["status"] == "uploaded"
        assert {destination["status"] for destination in recovered["destinations"]} == {"uploaded"}

    def test_production_telemetry_uses_durable_records_from_multiple_instances(
        self, telemetry_file: Path, monkeypatch
    ):
        first_session = str(uuid.uuid4())
        second_session = str(uuid.uuid4())
        durable_records = [
            {
                "event_id": "instance-a-event",
                "session_id": first_session,
                "timestamp": "2026-08-31T10:00:00+00:00",
                "llm_calls": 2,
                "last_turn": 1,
            },
            {
                "event_id": "instance-b-event",
                "session_id": second_session,
                "timestamp": "2026-08-31T10:01:00+00:00",
                "llm_calls": 4,
                "last_turn": 2,
            },
        ]
        monkeypatch.setattr(
            wargame_telemetry,
            "settings",
            SimpleNamespace(environment="production"),
            raising=False,
        )
        monkeypatch.setattr(
            wargame_telemetry,
            "read_json_objects",
            lambda _prefix, **_kwargs: durable_records,
            raising=False,
        )

        records = list_recent_session_telemetry(limit=10)

        assert {record["session_id"] for record in records} == {
            first_session,
            second_session,
        }
        assert get_hub_telemetry_summary() == {
            "sessions_with_turns": 2,
            "avg_llm_calls": 2.0,
        }

    def test_crash_before_first_event_upload_leaves_pending_outbox_for_recovery(
        self, telemetry_file: Path
    ):
        def crash_before_event_file(*_args, **_kwargs):
            raise SystemExit("simulated process crash")

        with (
            patch("app.services.wargame_telemetry.is_object_storage_enabled", return_value=True),
            patch(
                "app.services.wargame_telemetry._write_event_payload",
                side_effect=crash_before_event_file,
                create=True,
            ),
        ):
            with pytest.raises(SystemExit, match="simulated process crash"):
                append_session_telemetry(uuid.uuid4(), "turn_resolve", turn=1)

        outbox_paths = list((telemetry_file.parent / "events").rglob("*.json.upload.json"))
        assert len(outbox_paths) == 1
        ledger_path = Path(str(outbox_paths[0]).removesuffix(".upload.json"))
        pending_state = object_storage._read_upload_state(ledger_path)
        assert pending_state["status"] == "pending"
        assert json.loads(pending_state["payload"])["event_id"]
        assert len(pending_state["destinations"]) == 2
        event_paths = tuple(
            telemetry_file.parent / destination["path"]
            for destination in pending_state["destinations"]
        )
        assert all(not event_path.exists() for event_path in event_paths)

        with (
            patch("app.services.wargame_telemetry.is_object_storage_enabled", return_value=True),
            patch(
                "app.services.wargame_telemetry.upload_file",
                return_value=True,
            ) as upload,
        ):
            assert wargame_telemetry.retry_pending_telemetry_uploads() == 1

        assert object_storage._read_upload_state(ledger_path)["status"] == "uploaded"
        assert all(event_path.is_file() for event_path in event_paths)
        assert {call.args[0] for call in upload.call_args_list} == set(event_paths)

    def test_recovery_rebuilds_corrupt_event_files_from_full_ledger_payload(
        self, telemetry_file: Path
    ):
        ledger_path, event_paths = _create_pending_event_ledger(event_id="corrupt")
        ledger = object_storage._read_upload_state(ledger_path)
        for event_path in event_paths:
            event_path.parent.mkdir(parents=True, exist_ok=True)
            event_path.write_text('{"corrupt":true}', encoding="utf-8")

        uploaded_payloads: dict[str, str] = {}

        def upload_known_good(event_path: Path, *, object_key: str, **_kwargs) -> bool:
            uploaded_payloads[object_key] = event_path.read_text(encoding="utf-8")
            return True

        with (
            patch("app.services.wargame_telemetry.is_object_storage_enabled", return_value=True),
            patch(
                "app.services.wargame_telemetry.upload_file",
                side_effect=upload_known_good,
            ),
        ):
            assert wargame_telemetry.retry_pending_telemetry_uploads() == 1

        assert set(uploaded_payloads) == {
            destination["key"] for destination in ledger["destinations"]
        }
        assert set(uploaded_payloads.values()) == {ledger["payload"]}
        assert {event_path.read_text(encoding="utf-8") for event_path in event_paths} == {
            ledger["payload"]
        }

    def test_completed_telemetry_ledger_leaves_the_retry_set(self, telemetry_file: Path):
        ledger_path, _event_paths = _create_pending_event_ledger(event_id="complete")

        with (
            patch("app.services.wargame_telemetry.is_object_storage_enabled", return_value=True),
            patch("app.services.wargame_telemetry.upload_file", return_value=True),
        ):
            assert wargame_telemetry.retry_pending_telemetry_uploads() == 1

        assert not object_storage.upload_state_path(ledger_path).exists()

    def test_outbox_is_persisted_before_local_cache_append(self, telemetry_file: Path):
        with patch(
            "app.services.wargame_telemetry._append_local_cache",
            side_effect=SystemExit("simulated cache crash"),
        ):
            with pytest.raises(SystemExit, match="simulated cache crash"):
                append_session_telemetry(uuid.uuid4(), "turn_resolve", turn=1)

        outbox_paths = list((telemetry_file.parent / "events").rglob("*.json.upload.json"))
        assert len(outbox_paths) == 1
        ledger_path = Path(str(outbox_paths[0]).removesuffix(".upload.json"))
        state = object_storage._read_upload_state(ledger_path)
        assert state["status"] == "pending"
        assert json.loads(state["payload"])["event_id"]
        assert state["event_key"].startswith("telemetry/events/")
        assert len(state["destinations"]) == 2
        event_paths = tuple(
            telemetry_file.parent / destination["path"] for destination in state["destinations"]
        )
        assert not telemetry_file.exists()

        with (
            patch("app.services.wargame_telemetry.is_object_storage_enabled", return_value=True),
            patch(
                "app.services.wargame_telemetry.upload_file",
                return_value=True,
            ) as upload,
        ):
            assert wargame_telemetry.retry_pending_telemetry_uploads() == 1

        assert all(event_path.is_file() for event_path in event_paths)
        assert {call.args[0] for call in upload.call_args_list} == set(event_paths)

    def test_one_telemetry_ledger_recovers_after_crash_between_destinations(
        self, telemetry_file: Path
    ):
        with (
            patch("app.services.wargame_telemetry.is_object_storage_enabled", return_value=True),
            patch(
                "app.services.wargame_telemetry.upload_file",
                side_effect=[True, SystemExit("simulated destination crash")],
                create=True,
            ),
        ):
            with pytest.raises(SystemExit, match="simulated destination crash"):
                append_session_telemetry(uuid.uuid4(), "turn_resolve", turn=1)

        ledgers = list((telemetry_file.parent / "events").rglob("*.json.upload.json"))
        assert len(ledgers) == 1
        ledger_path = Path(str(ledgers[0]).removesuffix(".upload.json"))
        ledger = object_storage._read_upload_state(ledger_path)
        assert len(ledger["destinations"]) == 2
        assert [entry["status"] for entry in ledger["destinations"]] == [
            "uploaded",
            "pending",
        ]

        with (
            patch("app.services.wargame_telemetry.is_object_storage_enabled", return_value=True),
            patch(
                "app.services.wargame_telemetry.upload_file",
                return_value=True,
                create=True,
            ) as upload,
        ):
            assert wargame_telemetry.retry_pending_telemetry_uploads() == 1

        assert upload.call_count == 1
        recovered = object_storage._read_upload_state(ledger_path)
        assert recovered["status"] == "uploaded"
        assert [entry["status"] for entry in recovered["destinations"]] == [
            "uploaded",
            "uploaded",
        ]

    def test_lifespan_schedules_pending_telemetry_recovery(self, telemetry_file: Path, monkeypatch):
        import app.main as main

        class FakeDatabase:
            def execute(self, _statement):
                return None

            def commit(self):
                return None

            def rollback(self):
                return None

            def close(self):
                return None

        recovery = MagicMock()
        monkeypatch.setenv("TESTING", "true")
        monkeypatch.setattr(main, "SessionLocal", FakeDatabase)
        monkeypatch.setattr(main, "get_redis_url", lambda: "redis://configured")
        monkeypatch.setattr(main, "start_telemetry_outbox_recovery", recovery, raising=False)
        monkeypatch.setattr(main.app_settings, "environment", "development")

        async def run_lifespan():
            async with main.lifespan(main.app):
                pass

        asyncio.run(run_lifespan())
        recovery.assert_called_once_with()

    def test_startup_schedules_recovery_without_scanning_telemetry_history(
        self, telemetry_file: Path
    ):
        with (
            patch("app.services.wargame_telemetry.is_object_storage_enabled", return_value=True),
            patch("app.services.wargame_telemetry._schedule_pending_telemetry_retry") as schedule,
            patch(
                "app.services.wargame_telemetry._has_pending_telemetry_uploads",
                side_effect=AssertionError("startup must not scan historical telemetry"),
            ),
        ):
            wargame_telemetry.start_telemetry_outbox_recovery()

        schedule.assert_called_once_with()

    def test_background_recovery_uses_bounded_batches(self, telemetry_file: Path, monkeypatch):
        monkeypatch.setattr(
            wargame_telemetry, "_TELEMETRY_RECOVERY_BATCH_SIZE", 3, raising=False
        )
        worker = MagicMock()
        with (
            patch("app.services.wargame_telemetry.is_object_storage_enabled", return_value=True),
            patch("app.services.wargame_telemetry.threading.Thread", return_value=worker) as thread,
        ):
            wargame_telemetry._schedule_pending_telemetry_retry()
            target = thread.call_args.kwargs["target"]
            with (
                patch("app.services.wargame_telemetry.retry_pending_telemetry_uploads") as retry,
                patch(
                    "app.services.wargame_telemetry._has_pending_telemetry_uploads",
                    side_effect=[True, False],
                ),
                patch("app.services.wargame_telemetry.time.sleep"),
            ):
                target()

        assert retry.call_args_list == [
            call(limit=3),
            call(limit=3),
        ]

    def test_pending_recovery_stops_scanning_after_the_bounded_batch(
        self, telemetry_file: Path, monkeypatch
    ):
        """A recovery cycle must not materialize telemetry beyond its work budget."""
        monkeypatch.setattr(
            wargame_telemetry, "_TELEMETRY_RECOVERY_SCAN_MAX_SIZE", 3
        )
        ledgers = [_create_pending_event_ledger(event_id=f"bounded-{index}")[0] for index in range(4)]
        state_paths = [object_storage.upload_state_path(ledger) for ledger in ledgers]
        events_dir = telemetry_file.parent / "events"

        def bounded_rglob(path: Path, pattern: str):
            assert path == events_dir
            assert pattern == "*.json.upload.json"
            for index, state_path in enumerate(state_paths):
                if index == 3:
                    raise AssertionError("recovery scanned beyond its bounded batch")
                yield state_path

        monkeypatch.setattr(Path, "rglob", bounded_rglob)
        with (
            patch("app.services.wargame_telemetry.is_object_storage_enabled", return_value=True),
            patch("app.services.wargame_telemetry.upload_file", return_value=True) as upload,
        ):
            assert wargame_telemetry.retry_pending_telemetry_uploads(limit=3) == 3

        assert upload.call_count == 6

    def test_failed_ledger_defers_so_a_later_pending_ledger_is_not_starved(
        self, telemetry_file: Path, monkeypatch
    ):
        first_ledger, _first_paths = _create_pending_event_ledger(event_id="first")
        second_ledger, second_paths = _create_pending_event_ledger(event_id="second")
        state_paths = [
            object_storage.upload_state_path(first_ledger),
            object_storage.upload_state_path(second_ledger),
        ]
        events_dir = telemetry_file.parent / "events"

        def ordered_rglob(path: Path, pattern: str):
            assert path == events_dir
            assert pattern == "*.json.upload.json"
            yield from state_paths

        monkeypatch.setattr(Path, "rglob", ordered_rglob)
        second_keys = {
            destination["key"]
            for destination in object_storage._read_upload_state(second_ledger)["destinations"]
        }

        def upload_with_first_failure(_path: Path, *, object_key: str, **_kwargs) -> bool:
            return object_key in second_keys

        with (
            patch("app.services.wargame_telemetry.is_object_storage_enabled", return_value=True),
            patch(
                "app.services.wargame_telemetry.upload_file",
                side_effect=upload_with_first_failure,
            ) as upload,
        ):
            assert wargame_telemetry.retry_pending_telemetry_uploads(limit=1) == 0
            assert wargame_telemetry.retry_pending_telemetry_uploads(limit=1) == 1

        assert {call.args[0] for call in upload.call_args_list[-2:]} == set(second_paths)
        assert object_storage._read_upload_state(first_ledger)["status"] == "pending"
        assert object_storage._read_upload_state(second_ledger)["status"] == "uploaded"

    def test_retry_cursor_reaches_pending_ledger_beyond_a_full_failing_batch(
        self, telemetry_file: Path, monkeypatch
    ):
        """A fixed scan prefix cannot starve later telemetry forever."""
        monkeypatch.setattr(wargame_telemetry, "_TELEMETRY_RECOVERY_SCAN_MAX_SIZE", 2)
        wargame_telemetry.reset_telemetry_outbox_recovery_state()
        first, _first_paths = _create_pending_event_ledger(event_id="first")
        second, _second_paths = _create_pending_event_ledger(event_id="second")
        third, third_paths = _create_pending_event_ledger(event_id="third")
        state_paths = [
            object_storage.upload_state_path(first),
            object_storage.upload_state_path(second),
            object_storage.upload_state_path(third),
        ]
        events_dir = telemetry_file.parent / "events"

        def ordered_rglob(path: Path, pattern: str):
            assert path == events_dir
            assert pattern == "*.json.upload.json"
            yield from state_paths

        monkeypatch.setattr(Path, "rglob", ordered_rglob)
        third_keys = {
            entry["key"]
            for entry in object_storage._read_upload_state(third)["destinations"]
        }

        def only_third_succeeds(_path: Path, *, object_key: str, **_kwargs) -> bool:
            return object_key in third_keys

        with (
            patch("app.services.wargame_telemetry.is_object_storage_enabled", return_value=True),
            patch(
                "app.services.wargame_telemetry.upload_file",
                side_effect=only_third_succeeds,
            ) as upload,
        ):
            assert wargame_telemetry.retry_pending_telemetry_uploads(limit=1) == 0
            assert wargame_telemetry.retry_pending_telemetry_uploads(limit=1) == 1

        assert {call.args[0] for call in upload.call_args_list[-2:]} == set(third_paths)

    def test_pending_check_is_bounded_and_keeps_scanning_when_page_is_full(
        self, telemetry_file: Path, monkeypatch
    ):
        """A full page with no pending entry cannot terminate recovery early."""
        wargame_telemetry.reset_telemetry_outbox_recovery_state()
        monkeypatch.setattr(wargame_telemetry, "_TELEMETRY_RECOVERY_SCAN_MAX_SIZE", 2)
        ledgers = [_create_pending_event_ledger(event_id=f"terminal-{index}")[0] for index in range(3)]
        for ledger in ledgers:
            object_storage._write_upload_state(ledger, status="uploaded", attempts=1)
        state_paths = [object_storage.upload_state_path(ledger) for ledger in ledgers]
        events_dir = telemetry_file.parent / "events"

        def bounded_rglob(path: Path, pattern: str):
            assert path == events_dir
            assert pattern == "*.json.upload.json"
            for index, state_path in enumerate(state_paths):
                if index == 2:
                    raise AssertionError("pending check scanned past its page")
                yield state_path

        monkeypatch.setattr(Path, "rglob", bounded_rglob)
        with patch("app.services.wargame_telemetry.is_object_storage_enabled", return_value=True):
            assert wargame_telemetry.retry_pending_telemetry_uploads(limit=1) == 0
        assert wargame_telemetry._has_pending_telemetry_uploads(scan_limit=2) is True

    def test_prune_completed_telemetry_outbox_removes_old_completed_only(
        self, telemetry_file: Path
    ):
        old_ledger, old_paths = _create_pending_event_ledger(event_id="old")
        fresh_ledger, fresh_paths = _create_pending_event_ledger(event_id="fresh")
        pending_ledger, pending_paths = _create_pending_event_ledger(event_id="pending")

        with (
            patch("app.services.wargame_telemetry.is_object_storage_enabled", return_value=True),
            patch("app.services.wargame_telemetry.upload_file", return_value=True),
        ):
            assert wargame_telemetry._reconcile_event_ledger(old_ledger) is True
            assert wargame_telemetry._reconcile_event_ledger(fresh_ledger) is True

        old_state = object_storage.upload_state_path(old_ledger).with_name(
            f"{object_storage.upload_state_path(old_ledger).name}.completed"
        )
        old_timestamp = datetime.now().timestamp() - 86_400
        os.utime(old_state, (old_timestamp, old_timestamp))

        removed = wargame_telemetry.prune_completed_telemetry_outbox(
            max_entries=1,
            max_age_seconds=60,
        )

        assert removed == 1
        assert not old_state.exists()
        assert all(not path.exists() for path in old_paths)
        assert object_storage._read_upload_state(fresh_ledger)["status"] == "uploaded"
        assert all(path.exists() for path in fresh_paths)
        assert object_storage.upload_state_path(pending_ledger).exists()
        assert all(not path.exists() for path in pending_paths)

    def test_background_retry_prunes_completed_entries_even_while_work_remains(
        self, telemetry_file: Path
    ):
        worker = MagicMock()
        with (
            patch("app.services.wargame_telemetry.is_object_storage_enabled", return_value=True),
            patch("app.services.wargame_telemetry.threading.Thread", return_value=worker) as thread,
        ):
            wargame_telemetry._schedule_pending_telemetry_retry()
            target = thread.call_args.kwargs["target"]
            with (
                patch("app.services.wargame_telemetry.retry_pending_telemetry_uploads"),
                patch("app.services.wargame_telemetry.prune_completed_telemetry_outbox") as prune,
                patch(
                    "app.services.wargame_telemetry._has_pending_telemetry_uploads",
                    side_effect=[True, False],
                ),
                patch("app.services.wargame_telemetry.time.sleep"),
            ):
                target()

        assert prune.call_count == 2

    def test_production_recent_sessions_requests_distinct_session_pagination(
        self, telemetry_file: Path, monkeypatch
    ):
        busy_session = str(uuid.uuid4())
        quieter_session = str(uuid.uuid4())
        calls: list[tuple[str, dict]] = []

        def paginated_read(prefix: str, **kwargs):
            calls.append((prefix, kwargs))
            if prefix == "telemetry/events/recent/":
                if kwargs.get("min_distinct_sessions") == 2:
                    return [
                        {
                            "session_id": busy_session,
                            "timestamp": "2026-08-31T10:02:00+00:00",
                            "llm_calls": 5,
                            "last_turn": 3,
                        },
                        {
                            "session_id": quieter_session,
                            "timestamp": "2026-08-31T10:01:00+00:00",
                            "llm_calls": 1,
                            "last_turn": 1,
                        },
                    ]
                return [
                    {
                        "session_id": busy_session,
                        "timestamp": "2026-08-31T10:02:00+00:00",
                        "llm_calls": 5,
                        "last_turn": 3,
                    }
                ]
            return []

        monkeypatch.setattr(
            wargame_telemetry,
            "settings",
            SimpleNamespace(environment="production"),
            raising=False,
        )
        monkeypatch.setattr(wargame_telemetry, "read_json_objects", paginated_read)

        records = list_recent_session_telemetry(limit=2)

        assert {record["session_id"] for record in records} == {
            busy_session,
            quieter_session,
        }
        assert calls[0] == (
            "telemetry/events/recent/",
            {
                "limit": wargame_telemetry._DURABLE_READ_LIMIT,
                "min_distinct_sessions": 2,
            },
        )

    def test_event_write_schedules_one_bounded_outbox_retry(self, telemetry_file: Path):
        with (
            patch("app.services.wargame_telemetry.is_object_storage_enabled", return_value=True),
            patch(
                "app.services.wargame_telemetry.upload_file", return_value=False
            ),
            patch("app.services.wargame_telemetry._schedule_pending_telemetry_retry") as schedule,
        ):
            append_session_telemetry(uuid.uuid4(), "turn_resolve", turn=1)

        schedule.assert_called_once_with()

    def test_background_retry_recovers_after_two_failures_without_new_event(
        self, telemetry_file: Path, monkeypatch
    ):
        ledger_path, event_paths = _create_pending_event_ledger(event_id="retry")
        recovered = threading.Event()
        attempts = 0

        def transient_upload(*_args, **_kwargs):
            nonlocal attempts
            attempts += 1
            if attempts <= 2:
                return False
            if attempts == 4:
                recovered.set()
            return True

        monkeypatch.setattr(
            wargame_telemetry, "_BACKGROUND_RETRY_INTERVAL_SECONDS", 0.01
        )
        with (
            patch("app.services.wargame_telemetry.is_object_storage_enabled", return_value=True),
            patch(
                "app.services.wargame_telemetry.upload_file",
                side_effect=transient_upload,
            ),
        ):
            wargame_telemetry._schedule_pending_telemetry_retry()
            assert recovered.wait(timeout=1)

        assert attempts == 4
        deadline = time.monotonic() + 1
        while (
            object_storage._read_upload_state(ledger_path).get("status") != "uploaded"
            and time.monotonic() < deadline
        ):
            time.sleep(0.01)
        state = object_storage._read_upload_state(ledger_path)
        assert state["status"] == "uploaded"
        assert all(event_path.is_file() for event_path in event_paths)
        assert {destination["status"] for destination in state["destinations"]} == {"uploaded"}

    def test_recent_durable_keys_sort_newest_events_inside_read_bound(
        self, telemetry_file: Path, monkeypatch
    ):
        assert hasattr(wargame_telemetry, "telemetry_event_path")
        base = datetime(2026, 8, 31, tzinfo=UTC)
        records_by_path = []
        for offset in range(wargame_telemetry._DURABLE_READ_LIMIT + 1):
            timestamp = base + timedelta(seconds=offset)
            event_path = wargame_telemetry.telemetry_event_path(
                f"event-{offset}", timestamp=timestamp
            )
            records_by_path.append(
                (
                    event_path,
                    {
                        "event_id": f"event-{offset}",
                        "session_id": str(uuid.uuid4()),
                        "timestamp": timestamp.isoformat(),
                        "llm_calls": offset,
                        "last_turn": 1,
                    },
                )
            )

        newest_first = sorted(records_by_path, key=lambda item: item[0].name)
        assert newest_first[0][1]["event_id"] == f"event-{wargame_telemetry._DURABLE_READ_LIMIT}"

        def read_newest_keys(prefix: str, *, limit: int, **_kwargs):
            if prefix == "telemetry/events/recent/":
                return [record for _path, record in newest_first[:limit]]
            assert prefix.startswith("telemetry/events/sessions/")
            return []

        monkeypatch.setattr(
            wargame_telemetry,
            "settings",
            SimpleNamespace(environment="production"),
            raising=False,
        )
        monkeypatch.setattr(wargame_telemetry, "read_json_objects", read_newest_keys)

        records = list_recent_session_telemetry(limit=1)
        assert records[0]["event_id"] == f"event-{wargame_telemetry._DURABLE_READ_LIMIT}"

    def test_durable_event_deltas_merge_instances_without_recap_erasing_totals(
        self, telemetry_file: Path, monkeypatch
    ):
        session_id = str(uuid.uuid4())
        durable_records = [
            {
                "event_id": "instance-a-turn",
                "session_id": session_id,
                "timestamp": "2026-08-31T10:00:00+00:00",
                "event": "turn_resolve",
                "last_turn": 1,
                "usage_delta": {"llm_calls": 2, "estimated_usd": 0.002},
            },
            {
                "event_id": "instance-b-turn",
                "session_id": session_id,
                "timestamp": "2026-08-31T10:01:00+00:00",
                "event": "turn_resolve",
                "last_turn": 2,
                "usage_delta": {"llm_calls": 1, "estimated_usd": 0.001},
            },
            {
                "event_id": "instance-b-recap",
                "session_id": session_id,
                "timestamp": "2026-08-31T10:02:00+00:00",
                "event": "recap_complete",
                "last_turn": 2,
                "usage_delta": {"videos_generated": 4, "video_usd": 0.48},
            },
        ]
        monkeypatch.setattr(
            wargame_telemetry,
            "settings",
            SimpleNamespace(environment="production"),
            raising=False,
        )
        monkeypatch.setattr(
            wargame_telemetry,
            "read_json_objects",
            lambda _prefix, **_kwargs: durable_records,
        )

        records = list_recent_session_telemetry(limit=10)

        assert len(records) == 1
        assert records[0]["llm_calls"] == 3
        assert records[0]["videos_generated"] == 4
        assert records[0]["estimated_usd"] == pytest.approx(0.483)

    def test_production_totals_full_page_selected_session_partition(
        self, telemetry_file: Path, monkeypatch
    ):
        session_id = str(uuid.uuid4())
        event_count = wargame_telemetry._DURABLE_READ_LIMIT + 1
        events = [
            {
                "event_id": f"event-{offset}",
                "session_id": session_id,
                "timestamp": f"2026-08-31T10:{offset // 60:02d}:{offset % 60:02d}+00:00",
                "event": "turn_resolve",
                "turn": offset + 1,
                "usage_delta": {"llm_calls": 1, "estimated_usd": 0.001},
            }
            for offset in range(event_count)
        ]
        recent = [events[-1]]
        requested_prefixes: list[str] = []

        def durable_read(prefix: str, **_kwargs):
            requested_prefixes.append(prefix)
            if prefix == "telemetry/events/recent/":
                return recent
            assert prefix == f"telemetry/events/sessions/{session_id}/"
            return events

        monkeypatch.setattr(
            wargame_telemetry,
            "settings",
            SimpleNamespace(environment="production"),
            raising=False,
        )
        monkeypatch.setattr(wargame_telemetry, "read_json_objects", durable_read)

        records = list_recent_session_telemetry(limit=1)

        assert requested_prefixes == [
            "telemetry/events/recent/",
            f"telemetry/events/sessions/{session_id}/",
        ]
        assert records[0]["session_id"] == session_id
        assert records[0]["llm_calls"] == event_count
        assert records[0]["estimated_usd"] == pytest.approx(event_count * 0.001)

    def test_bounded_outbox_retry_skips_uploaded_events(self, telemetry_file: Path):
        uploaded_ledger, _uploaded_paths = _create_pending_event_ledger(event_id="uploaded")
        pending_ledger, pending_paths = _create_pending_event_ledger(event_id="pending")
        uploaded_state = object_storage._read_upload_state(uploaded_ledger)
        uploaded_destinations = [
            {**destination, "status": "uploaded", "attempts": 1}
            for destination in uploaded_state["destinations"]
        ]
        object_storage._write_upload_state(
            uploaded_ledger,
            status="uploaded",
            attempts=1,
            content_type="application/json",
            metadata={
                "payload": uploaded_state["payload"],
                "event_key": uploaded_state["event_key"],
                "destinations": uploaded_destinations,
            },
        )

        with (
            patch("app.services.wargame_telemetry.is_object_storage_enabled", return_value=True),
            patch(
                "app.services.wargame_telemetry.upload_file",
                return_value=True,
            ) as upload,
        ):
            assert wargame_telemetry.retry_pending_telemetry_uploads(limit=1) == 1

        assert upload.call_count == 2
        assert {call.args[0] for call in upload.call_args_list} == set(pending_paths)
        assert object_storage._read_upload_state(uploaded_ledger)["status"] == "uploaded"
        assert object_storage._read_upload_state(pending_ledger)["status"] == "uploaded"

    def test_record_llm_calls_with_actual_tokens(self, telemetry_file: Path):
        session_id = uuid.uuid4()
        record_llm_calls(session_id, calls=1, tokens=1234)
        record = append_session_telemetry(session_id, "turn_resolve", turn=1)

        assert record["llm_calls"] == 1
        assert record["estimated_llm_tokens"] == 0
        assert record["actual_llm_tokens"] == 1234
        assert record["llm_usd"] == 0.0025

        record_llm_calls(session_id, calls=1)
        record = append_session_telemetry(session_id, "turn_resolve", turn=2)
        assert record["llm_calls"] == 2
        assert record["actual_llm_tokens"] == 1234
        assert record["estimated_llm_tokens"] == 500
        assert record["llm_usd"] == 0.0035

    def test_record_images_mock_provider_zero_cost(self, telemetry_file: Path):
        session_id = uuid.uuid4()
        with patch(
            "app.services.wargame_telemetry.get_resolved_image_config"
        ) as mock_cfg:
            mock_cfg.return_value.provider = "mock"
            record_images_generated(session_id, count=3)

        record = append_session_telemetry(session_id, "turn_resolve", turn=2)
        assert record["images_generated"] == 3
        assert record["image_usd"] == 0.0
        assert record["estimated_usd"] == 0.0

    def test_record_images_openai_provider_cost(self, telemetry_file: Path):
        session_id = uuid.uuid4()
        with patch(
            "app.services.wargame_telemetry.get_resolved_image_config"
        ) as mock_cfg:
            mock_cfg.return_value.provider = "openai"
            record_images_generated(session_id, count=2)

        record = append_session_telemetry(session_id, "turn_resolve", turn=1)
        assert record["images_generated"] == 2
        assert record["image_usd"] == 0.04
        assert record["estimated_usd"] == 0.04

    def test_record_videos_and_recap_complete(self, telemetry_file: Path):
        session_id = uuid.uuid4()
        record_llm_calls(session_id, calls=1)
        record_videos_generated(session_id, clip_count=4, estimated_usd=0.48)
        record = append_session_telemetry(session_id, "recap_complete")

        assert record["videos_generated"] == 4
        assert record["video_usd"] == 0.48
        assert record["llm_usd"] == 0.001
        assert record["estimated_usd"] == 0.481

    def test_get_hub_telemetry_summary(self, telemetry_file: Path):
        session_id = uuid.uuid4()
        record_llm_calls(session_id, calls=4)
        append_session_telemetry(session_id, "turn_resolve", turn=2)

        other_id = uuid.uuid4()
        record_llm_calls(other_id, calls=3)
        append_session_telemetry(other_id, "turn_resolve", turn=3)

        summary = get_hub_telemetry_summary()
        assert summary["sessions_with_turns"] == 2
        assert summary["avg_llm_calls"] == 1.5

    def test_list_recent_session_telemetry_dedupes_latest(self, telemetry_file: Path):
        session_id = uuid.uuid4()
        record_llm_calls(session_id, calls=1)
        append_session_telemetry(session_id, "turn_resolve", turn=1)
        record_llm_calls(session_id, calls=1)
        append_session_telemetry(session_id, "turn_resolve", turn=2)

        other_id = uuid.uuid4()
        record_llm_calls(other_id, calls=3)
        append_session_telemetry(other_id, "turn_resolve", turn=1)

        records = list_recent_session_telemetry(limit=10)
        assert len(records) == 2
        by_session = {item["session_id"]: item for item in records}
        assert by_session[str(session_id)]["llm_calls"] == 2
        assert by_session[str(other_id)]["llm_calls"] == 3


class TestWargameTelemetryAdminEndpoint:
    def test_requires_admin(self, client, auth_headers):
        resp = client.get("/api/admin/wargame-telemetry", headers=auth_headers)
        assert resp.status_code == 403

    def test_admin_success(self, client, admin_headers, telemetry_file: Path):
        session_id = uuid.uuid4()
        record_llm_calls(session_id, calls=1)
        append_session_telemetry(session_id, "turn_resolve", turn=1)

        resp = client.get("/api/admin/wargame-telemetry", headers=admin_headers)
        assert resp.status_code == 200
        body = resp.json()
        assert "sessions" in body
        assert "total_estimated_usd" in body
        assert isinstance(body["sessions"], list)
        assert body["total_estimated_usd"] >= 0.001

        matching = [row for row in body["sessions"] if row["session_id"] == str(session_id)]
        assert len(matching) == 1
        assert matching[0]["llm_calls"] == 1
        assert matching[0]["estimated_llm_tokens"] == 500


def test_concurrent_reconciliation_of_one_ledger_uploads_once(tmp_path, monkeypatch):
    """Request thread + outbox worker must not upload the same event twice."""
    import threading

    from app.services import wargame_telemetry

    monkeypatch.setattr(wargame_telemetry, "TELEMETRY_DIR", tmp_path)
    ledger = tmp_path / "events" / "recent" / "evt.json"
    started = threading.Event()
    release = threading.Event()
    calls = []

    def slow_reconcile(path):
        calls.append(path)
        started.set()
        release.wait(timeout=5)
        return True

    monkeypatch.setattr(wargame_telemetry, "_reconcile_event_ledger_once", slow_reconcile)
    results = []
    worker = threading.Thread(
        target=lambda: results.append(wargame_telemetry._reconcile_event_ledger(ledger))
    )
    worker.start()
    assert started.wait(timeout=5)
    # Second caller while the first is in flight is skipped, not duplicated.
    assert wargame_telemetry._reconcile_event_ledger(ledger) is False
    release.set()
    worker.join(timeout=5)
    assert results == [True]
    assert len(calls) == 1
    # Once finished, the ledger can be reconciled again.
    release.set()
    assert wargame_telemetry._reconcile_event_ledger(ledger) is True
