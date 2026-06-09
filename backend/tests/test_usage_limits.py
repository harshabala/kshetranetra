import uuid
from datetime import date

import pytest
from fastapi.testclient import TestClient

from app.models.user_daily_usage import UserDailyUsage
from app.services.usage_limits import (
    UsageKind,
    UsageLimitExceeded,
    check_can_consume,
    consume,
    estimated_daily_usd,
    get_or_create_usage,
    remaining,
    seconds_until_utc_midnight,
)
from tests.test_wargame import MOCK_SCENE_TURN_1


def test_get_or_create_usage_creates_row(db, auth_user):
    user_id = auth_user["user_id"]
    row = get_or_create_usage(db, user_id)
    assert row.user_id == user_id
    assert row.llm_turns == 0
    assert row.usage_date == date.today()


def test_consume_increments_counters(db, auth_user):
    user_id = auth_user["user_id"]
    consume(db, user_id, UsageKind.LLM_TURN)
    consume(db, user_id, UsageKind.IMAGE_GEN, amount=2)
    consume(db, user_id, UsageKind.VIDEO_GEN)

    row = db.query(UserDailyUsage).filter(UserDailyUsage.user_id == user_id).one()
    assert row.llm_turns == 1
    assert row.image_gens == 2
    assert row.video_gens == 1


def test_check_raises_when_limit_exceeded(db, auth_user, monkeypatch):
    monkeypatch.setattr("app.config.settings.daily_llm_turns_per_user", 1)
    user_id = auth_user["user_id"]
    consume(db, user_id, UsageKind.LLM_TURN)

    with pytest.raises(UsageLimitExceeded) as exc_info:
        check_can_consume(db, user_id, UsageKind.LLM_TURN)

    assert exc_info.value.limit == 1
    assert exc_info.value.current == 1
    assert exc_info.value.retry_after_seconds() == seconds_until_utc_midnight()


def test_remaining_reflects_consumption(db, auth_user, monkeypatch):
    monkeypatch.setattr("app.config.settings.daily_image_gens_per_user", 3)
    user_id = auth_user["user_id"]
    consume(db, user_id, UsageKind.IMAGE_GEN, amount=2)
    assert remaining(db, user_id, UsageKind.IMAGE_GEN) == 1


def test_estimated_daily_usd(db, auth_user):
    user_id = auth_user["user_id"]
    row = get_or_create_usage(db, user_id)
    row.llm_turns = 10
    row.image_gens = 5
    row.video_gens = 1
    estimate = estimated_daily_usd(row)
    assert estimate == round(10 * 0.03 + 5 * 0.04 + 1 * 0.50, 4)


def test_wargame_decide_returns_429_when_llm_cap_hit(
    client_db: TestClient,
    db,
    auth_user,
    monkeypatch,
):
    from app.models.game_session import GameSession, GameTurn
    from app.schemas.wargame import Scene

    monkeypatch.setattr("app.config.settings.daily_llm_turns_per_user", 0)

    session_id = uuid.uuid4()
    scene = Scene.model_validate(MOCK_SCENE_TURN_1)
    session = GameSession(
        id=session_id,
        user_id=auth_user["user_id"],
        scenario_id=None,
        player_side="IND",
        status="active",
        current_turn=1,
    )
    db.add(session)
    db.add(
        GameTurn(
            session_id=session_id,
            turn_number=1,
            parent_turn_id=None,
            scene=scene.model_dump(mode="json"),
            player_decision=None,
            resolved_state={"player_side": "IND", "scenario_config": {}, "world_state": {}},
        )
    )
    db.commit()

    response = client_db.post(
        f"/api/wargame/{session_id}/decide",
        headers=auth_user["headers"],
        json={"choice_id": "c1"},
    )
    assert response.status_code == 429
    assert "Retry-After" in response.headers
    assert "limit" in response.json()["detail"].lower()


def test_image_gen_skips_when_daily_cap_hit(db, auth_user, monkeypatch, tmp_path):
    from app.services.image_gen import (
        GENERATED_ROOT,
        generate_scene_images,
        get_turn_image_status,
    )
    from app.schemas.wargame import Scene

    monkeypatch.setattr("app.config.settings.daily_image_gens_per_user", 0)
    generated = tmp_path / "generated"
    monkeypatch.setattr("app.services.image_gen.GENERATED_ROOT", generated)
    generated.mkdir(parents=True, exist_ok=True)

    session_id = uuid.uuid4()
    scene = Scene.model_validate(MOCK_SCENE_TURN_1)
    generate_scene_images(session_id, scene, user_id=auth_user["user_id"])

    status = get_turn_image_status(session_id, scene.turn)
    assert status.get("hero") == "budget_exceeded"