"""Tests for wargame token/cost telemetry."""

import json
import logging
import uuid
from pathlib import Path
from unittest.mock import patch

import pytest

from app.models.game_session import GameTurn
from app.models.user_daily_usage import UserDailyUsage
from app.services import wargame_master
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
from tests.test_wargame import (
    MOCK_SCENE_TURN_1,
    _create_ready_scenario,
    _mock_scene_turn_2,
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

    def test_committed_action_telemetry_failure_is_retryable_and_non_fatal(
        self, telemetry_file: Path, caplog
    ):
        """A post-commit telemetry failure is observable without failing the action."""
        session_id = uuid.uuid4()
        with (
            patch(
                "app.services.wargame_master.append_session_telemetry",
                side_effect=OSError("telemetry volume unavailable"),
            ),
            caplog.at_level(logging.ERROR, logger="app.services.wargame_master"),
        ):
            result = wargame_master._persist_telemetry_best_effort(
                session_id, "turn_resolve", turn=1
            )

        assert result is None
        assert any(
            "retryable" in record.getMessage().lower()
            and getattr(record, "telemetry_retryable", False)
            for record in caplog.records
        )

    def test_start_returns_success_when_telemetry_fails_after_commit(
        self, client_db, db, auth_user, telemetry_file: Path
    ):
        scenario = _create_ready_scenario(db, auth_user["user_id"])
        with (
            patch(
                "app.services.wargame_llm_client.create_llm_adapter"
            ) as MockAdapter,
            patch(
                "app.services.wargame_master.append_session_telemetry",
                side_effect=OSError("telemetry volume unavailable"),
            ),
            patch("app.routers.wargame.enqueue_scene_images"),
        ):
            MockAdapter.return_value.complete.return_value = MOCK_SCENE_TURN_1
            response = client_db.post(
                "/api/wargame/start",
                json={"scenario_id": str(scenario.id), "player_side": "IND"},
                headers=auth_user["headers"],
            )

        assert response.status_code == 200, response.text
        assert (
            db.query(GameTurn)
            .filter(GameTurn.session_id == response.json()["session_id"])
            .count()
            == 1
        )
        usage = (
            db.query(UserDailyUsage)
            .filter(UserDailyUsage.user_id == auth_user["user_id"])
            .one()
        )
        assert usage.llm_turns == 1

    def test_decide_returns_success_when_telemetry_fails_after_commit(
        self, client_db, db, auth_user, telemetry_file: Path
    ):
        scenario = _create_ready_scenario(db, auth_user["user_id"])
        with (
            patch("app.services.wargame_llm_client.create_llm_adapter") as MockAdapter,
            patch(
                "app.services.wargame_master.append_session_telemetry",
                side_effect=[None, OSError("telemetry volume unavailable")],
            ),
            patch("app.routers.wargame.enqueue_scene_images"),
        ):
            MockAdapter.return_value.complete.side_effect = [
                MOCK_SCENE_TURN_1,
                _mock_scene_turn_2(),
            ]
            start_response = client_db.post(
                "/api/wargame/start",
                json={"scenario_id": str(scenario.id), "player_side": "IND"},
                headers=auth_user["headers"],
            )
            assert start_response.status_code == 200, start_response.text
            response = client_db.post(
                f"/api/wargame/{start_response.json()['session_id']}/decide",
                json={"choice_id": "c1", "acting_turn": 1},
                headers=auth_user["headers"],
            )

        assert response.status_code == 200, response.text
        assert response.json()["turn"] == 2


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
