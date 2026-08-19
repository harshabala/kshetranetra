"""Tests for wargame token/cost telemetry."""

import json
import uuid
from pathlib import Path
from unittest.mock import patch

import pytest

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

        upload.assert_called_once_with(
            telemetry_file,
            content_type="application/x-ndjson",
        )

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
