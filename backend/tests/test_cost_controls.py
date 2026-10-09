"""Spend controls: global circuit breakers, LLM burst limits, and War Room metering."""

import uuid
from unittest.mock import patch

import pytest
from starlette.requests import Request
from starlette.responses import PlainTextResponse

from app.models.batch_run import BatchRun
from app.models.scenario import Scenario
from app.models.simulation import SimulationRun
from app.services.usage_limits import (
    UsageKind,
    UsageLimitExceeded,
    check_can_consume,
    consume,
    current_count,
)
from tests.conftest import _register_test_user
from tests.test_batch_runs import _seed_scenario


def _post_request(path: str, token: str | None) -> Request:
    headers = [(b"authorization", f"Bearer {token}".encode())] if token else []
    return Request(
        {
            "type": "http",
            "http_version": "1.1",
            "method": "POST",
            "scheme": "http",
            "path": path,
            "raw_path": path.encode(),
            "query_string": b"",
            "headers": headers,
            "client": ("127.0.0.1", 8000),
            "server": ("testserver", 80),
            "root_path": "",
        }
    )


def test_global_daily_cap_blocks_every_user_once_reached(db, auth_user, client_db, monkeypatch):
    other = _register_test_user(client_db)
    consume(db, auth_user["user_id"], UsageKind.LLM_TURN)
    from app.models.user_daily_usage import UserDailyUsage
    from sqlalchemy import func

    total_today = db.query(func.sum(UserDailyUsage.llm_turns)).scalar() or 0
    monkeypatch.setattr("app.config.settings.global_daily_llm_calls_cap", int(total_today))

    with pytest.raises(UsageLimitExceeded) as excinfo:
        consume(db, other["user_id"], UsageKind.LLM_TURN)
    assert "daily AI capacity" in excinfo.value.message
    with pytest.raises(UsageLimitExceeded):
        check_can_consume(db, other["user_id"], UsageKind.LLM_TURN)

    monkeypatch.setattr("app.config.settings.global_daily_llm_calls_cap", 0)
    consume(db, other["user_id"], UsageKind.LLM_TURN)  # 0 disables the breaker


@pytest.mark.asyncio
async def test_llm_routes_have_a_per_user_burst_limit(monkeypatch):
    from app.middleware import rate_limit
    from app.services.auth_service import AuthService

    monkeypatch.setattr("app.config.settings.redis_url", "")
    middleware = rate_limit.RateLimitMiddleware(
        object(), api_limit_per_minute=1000, llm_limit_per_minute=2
    )

    async def call_next(_request):
        return PlainTextResponse("ok")

    alice = AuthService.create_access_token(str(uuid.uuid4()), "alice@example.com")
    bob = AuthService.create_access_token(str(uuid.uuid4()), "bob@example.com")
    path = f"/api/wargame/{uuid.uuid4()}/decide/stream"

    statuses = [
        (await middleware.dispatch(_post_request(path, alice), call_next)).status_code
        for _ in range(3)
    ]
    assert statuses == [200, 200, 429]
    # Another user from the same IP keeps their own budget.
    assert (await middleware.dispatch(_post_request(path, bob), call_next)).status_code == 200
    # Non-LLM routes are unaffected by the LLM bucket.
    other = await middleware.dispatch(_post_request("/api/scenarios", alice), call_next)
    assert other.status_code == 200


def test_llm_cost_path_matcher():
    from app.middleware.rate_limit import is_llm_cost_path

    assert is_llm_cost_path("/api/wargame/start")
    assert is_llm_cost_path("/api/wargame/abc/decide")
    assert is_llm_cost_path("/api/wargame/abc/decide/stream")
    assert is_llm_cost_path("/api/wargame/abc/recap")
    assert is_llm_cost_path("/api/runs/abc/chat")
    assert is_llm_cost_path("/api/batch-runs")
    assert not is_llm_cost_path("/api/wargame/sessions")
    assert not is_llm_cost_path("/api/wargame/abc/share")


@patch("app.services.batch_runner.SimulationRunner")
def test_batch_run_is_charged_up_front_and_refused_over_budget(
    MockRunner, db, auth_user, client_db, monkeypatch
):
    scenario_id = _seed_scenario(db, auth_user["user_id"])
    monkeypatch.setattr("app.config.settings.daily_llm_turns_per_user", 5)

    resp = client_db.post(
        "/api/batch-runs",
        json={"scenario_id": str(scenario_id), "run_count": 3},
        headers=auth_user["headers"],
    )

    assert resp.status_code == 429
    MockRunner.return_value.run_step.assert_not_called()
    assert db.query(BatchRun).filter(BatchRun.scenario_id == scenario_id).count() == 0
    assert current_count(db, auth_user["user_id"], UsageKind.LLM_TURN) == 0


def test_planned_batch_calls_match_steps():
    from app.services.batch_runner import planned_llm_calls

    scenario = Scenario(
        prompt_text="p",
        world_state_snapshot={"_scenario_config": {"time_horizon_days": 3}},
    )
    assert planned_llm_calls(4, scenario) == 12


def test_war_room_chat_is_metered(db, auth_user, client_db, monkeypatch):
    scenario = Scenario(
        prompt_text="chat scenario", status="ready", user_id=auth_user["user_id"],
        world_state_snapshot={},
    )
    db.add(scenario)
    db.flush()
    run = SimulationRun(scenario_id=scenario.id, run_number=1)
    db.add(run)
    db.commit()

    with patch("app.routers.chat.ResearchAgent") as MockAgent:
        MockAgent.return_value.answer.return_value = {"reply": "ok", "fork_scenario": False}
        ok = client_db.post(
            f"/api/runs/{run.id}/chat", json={"message": "status?"}, headers=auth_user["headers"]
        )
        assert ok.status_code == 200
        assert current_count(db, auth_user["user_id"], UsageKind.LLM_TURN) == 1

        monkeypatch.setattr("app.config.settings.daily_llm_turns_per_user", 1)
        blocked = client_db.post(
            f"/api/runs/{run.id}/chat", json={"message": "again?"}, headers=auth_user["headers"]
        )
    assert blocked.status_code == 429
    assert MockAgent.return_value.answer.call_count == 1


def test_simulation_horizon_is_clamped(monkeypatch):
    from app.ws.simulation_ws import _scaled_time_horizon

    monkeypatch.setattr("app.config.settings.max_simulation_steps", 40)
    assert _scaled_time_horizon(10_000, "deliberate") == 40
    assert _scaled_time_horizon(10, "balanced") == 10


def test_prompt_start_checks_budget_before_parsing(client_db, auth_user, monkeypatch):
    monkeypatch.setattr("app.config.settings.daily_llm_turns_per_user", 1)
    with patch("app.routers.wargame.ScenarioParser") as MockParser:
        resp = client_db.post(
            "/api/wargame/start",
            json={"prompt": "India and Pakistan border crisis", "player_side": "IND"},
            headers=auth_user["headers"],
        )
    assert resp.status_code == 429
    MockParser.return_value.parse.assert_not_called()
