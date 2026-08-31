"""Tests for wargame token/cost telemetry."""

import json
import threading
import time
import uuid
from datetime import UTC, datetime, timedelta
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import patch

import pytest

from app.services import object_storage, wargame_telemetry
from app.services.object_storage import ObjectStorageUnavailable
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
                "app.services.wargame_telemetry.maybe_upload_generated_file",
                return_value=True,
            ) as upload,
        ):
            append_session_telemetry(session_id, "turn_resolve", turn=1)

        assert upload.call_count == 2
        uploaded_paths = [call.args[0] for call in upload.call_args_list]
        assert uploaded_paths[0].parent.name == "recent"
        assert uploaded_paths[1].parent.parent.name == "sessions"
        assert all(call.kwargs["content_type"] == "application/json" for call in upload.call_args_list)

    def test_configured_telemetry_uses_unique_durable_event_objects(self, telemetry_file: Path):
        with (
            patch("app.services.wargame_telemetry.is_object_storage_enabled", return_value=True),
            patch(
                "app.services.wargame_telemetry.maybe_upload_generated_file",
                return_value=True,
            ) as upload,
        ):
            append_session_telemetry(uuid.uuid4(), "turn_resolve", turn=1)
            append_session_telemetry(uuid.uuid4(), "turn_resolve", turn=1)

        assert upload.call_count == 4
        uploaded_paths = [call.args[0] for call in upload.call_args_list]
        assert len({path.name for path in uploaded_paths}) == 2
        assert sum(path.parent.name == "recent" for path in uploaded_paths) == 2
        assert sum(path.parent.parent.name == "sessions" for path in uploaded_paths) == 2

    def test_failed_durable_event_upload_is_retained_and_retried(self, telemetry_file: Path):
        session_id = uuid.uuid4()
        with (
            patch("app.services.wargame_telemetry.is_object_storage_enabled", return_value=True),
            patch("app.services.wargame_telemetry._schedule_pending_telemetry_retry"),
            patch(
                "app.services.wargame_telemetry.maybe_upload_generated_file",
                side_effect=ObjectStorageUnavailable("unavailable"),
            ) as upload,
        ):
            record = append_session_telemetry(session_id, "turn_resolve", turn=1)

        event_paths = [call.args[0] for call in upload.call_args_list]
        assert len(event_paths) == 2
        for event_path in event_paths:
            assert event_path.is_file()
            assert json.loads(event_path.read_text(encoding="utf-8")) == record
            assert event_path.with_name(f"{event_path.name}.upload.json").is_file()

        assert hasattr(wargame_telemetry, "retry_pending_telemetry_uploads")
        with (
            patch("app.services.wargame_telemetry.is_object_storage_enabled", return_value=True),
            patch(
                "app.services.wargame_telemetry.maybe_upload_generated_file",
                return_value=True,
            ) as upload,
        ):
            assert wargame_telemetry.retry_pending_telemetry_uploads() == 2

        assert upload.call_count == 2
        assert {call.args[0] for call in upload.call_args_list} == set(event_paths)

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
        assert len(outbox_paths) == 2
        event_paths = [Path(str(path).removesuffix(".upload.json")) for path in outbox_paths]
        for event_path in event_paths:
            pending_state = object_storage._read_upload_state(event_path)
            assert not event_path.exists()
            assert pending_state["status"] == "pending"
            assert json.loads(pending_state["payload"])["event_id"]

        with (
            patch("app.services.wargame_telemetry.is_object_storage_enabled", return_value=True),
            patch(
                "app.services.wargame_telemetry.maybe_upload_generated_file",
                return_value=True,
            ) as upload,
        ):
            assert wargame_telemetry.retry_pending_telemetry_uploads() == 2

        for event_path in event_paths:
            assert object_storage._read_upload_state(event_path)["status"] == "uploaded"
            assert event_path.is_file()
        assert {call.args[0] for call in upload.call_args_list} == set(event_paths)

    def test_outbox_is_persisted_before_local_cache_append(self, telemetry_file: Path):
        with patch(
            "app.services.wargame_telemetry._append_local_cache",
            side_effect=SystemExit("simulated cache crash"),
        ):
            with pytest.raises(SystemExit, match="simulated cache crash"):
                append_session_telemetry(uuid.uuid4(), "turn_resolve", turn=1)

        outbox_paths = list((telemetry_file.parent / "events").rglob("*.json.upload.json"))
        assert len(outbox_paths) == 2
        event_paths = [Path(str(path).removesuffix(".upload.json")) for path in outbox_paths]
        for event_path in event_paths:
            state = object_storage._read_upload_state(event_path)
            assert state["status"] == "pending"
            assert json.loads(state["payload"])["event_id"]
            assert state["event_key"].startswith("telemetry/events/")
        assert not telemetry_file.exists()

        with (
            patch("app.services.wargame_telemetry.is_object_storage_enabled", return_value=True),
            patch(
                "app.services.wargame_telemetry.maybe_upload_generated_file",
                return_value=True,
            ) as upload,
        ):
            assert wargame_telemetry.retry_pending_telemetry_uploads() == 2

        assert all(event_path.is_file() for event_path in event_paths)
        assert {call.args[0] for call in upload.call_args_list} == set(event_paths)

    def test_event_write_schedules_one_bounded_outbox_retry(self, telemetry_file: Path):
        pending_event = telemetry_file.parent / "events" / "pending.json"
        pending_event.parent.mkdir(parents=True)
        pending_event.write_text("{}", encoding="utf-8")
        object_storage._write_upload_state(
            pending_event,
            status="pending",
            attempts=0,
            content_type="application/json",
        )
        retried = threading.Event()

        def retry_once(*, limit: int):
            assert limit == 1
            object_storage._write_upload_state(
                pending_event,
                status="uploaded",
                attempts=1,
                content_type="application/json",
            )
            retried.set()
            return 1

        with (
            patch("app.services.wargame_telemetry.is_object_storage_enabled", return_value=True),
            patch(
                "app.services.wargame_telemetry.retry_pending_telemetry_uploads",
                side_effect=retry_once,
            ),
            patch(
                "app.services.wargame_telemetry.maybe_upload_generated_file",
                return_value=True,
            ),
        ):
            append_session_telemetry(uuid.uuid4(), "turn_resolve", turn=1)

        assert retried.wait(timeout=1)

    def test_background_retry_recovers_after_two_failures_without_new_event(
        self, telemetry_file: Path, monkeypatch
    ):
        pending_event = telemetry_file.parent / "events" / "recent" / "retry.json"
        pending_event.parent.mkdir(parents=True)
        pending_event.write_text("{}", encoding="utf-8")
        object_storage._write_upload_state(
            pending_event,
            status="pending",
            attempts=0,
            content_type="application/json",
        )
        recovered = threading.Event()
        attempts = 0

        def transient_upload(*_args, **_kwargs):
            nonlocal attempts
            attempts += 1
            if attempts < 3:
                raise ObjectStorageUnavailable("temporary outage")
            recovered.set()
            return True

        monkeypatch.setattr(
            wargame_telemetry, "_BACKGROUND_RETRY_INTERVAL_SECONDS", 0.01
        )
        with (
            patch("app.services.wargame_telemetry.is_object_storage_enabled", return_value=True),
            patch(
                "app.services.wargame_telemetry.maybe_upload_generated_file",
                side_effect=transient_upload,
            ),
        ):
            wargame_telemetry._schedule_pending_telemetry_retry()
            assert recovered.wait(timeout=1)

        assert attempts == 3
        deadline = time.monotonic() + 1
        while (
            object_storage._read_upload_state(pending_event).get("status") != "uploaded"
            and time.monotonic() < deadline
        ):
            time.sleep(0.01)
        assert object_storage._read_upload_state(pending_event)["status"] == "uploaded"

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
        events_dir = telemetry_file.parent / "events"
        uploaded_event = events_dir / "a-uploaded.json"
        pending_event = events_dir / "z-pending.json"
        events_dir.mkdir(parents=True)
        uploaded_event.write_text("{}", encoding="utf-8")
        pending_event.write_text("{}", encoding="utf-8")
        object_storage._write_upload_state(
            uploaded_event,
            status="uploaded",
            attempts=1,
            content_type="application/json",
        )
        object_storage._write_upload_state(
            pending_event,
            status="pending",
            attempts=0,
            content_type="application/json",
        )

        with (
            patch("app.services.wargame_telemetry.is_object_storage_enabled", return_value=True),
            patch(
                "app.services.wargame_telemetry.maybe_upload_generated_file",
                return_value=True,
            ) as upload,
        ):
            assert wargame_telemetry.retry_pending_telemetry_uploads(limit=1) == 1

        upload.assert_called_once_with(pending_event, content_type="application/json")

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
