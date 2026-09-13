import os
import uuid
from concurrent.futures import ThreadPoolExecutor

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.exc import OperationalError
from sqlalchemy.orm import sessionmaker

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
    utc_today,
)
from tests.test_wargame import MOCK_SCENE_TURN_1, _create_ready_scenario


def test_get_or_create_usage_creates_row(db, auth_user):
    user_id = auth_user["user_id"]
    row = get_or_create_usage(db, user_id)
    assert row.user_id == user_id
    assert row.llm_turns == 0
    assert row.usage_date == utc_today()


def test_consume_increments_counters(db, auth_user):
    user_id = auth_user["user_id"]
    consume(db, user_id, UsageKind.LLM_TURN)
    consume(db, user_id, UsageKind.IMAGE_GEN, amount=2)
    consume(db, user_id, UsageKind.VIDEO_GEN)

    row = db.query(UserDailyUsage).filter(UserDailyUsage.user_id == user_id).one()
    assert row.llm_turns == 1
    assert row.image_gens == 2
    assert row.video_gens == 1


def test_consume_uses_atomic_database_update(db, auth_user, monkeypatch):
    """The cap decision must happen in the same SQL statement as the increment."""
    user_id = auth_user["user_id"]

    def fail_non_atomic_precheck(*_args, **_kwargs):
        raise AssertionError("consume must not use the read-then-write precheck")

    monkeypatch.setattr(
        "app.services.usage_limits.check_can_consume", fail_non_atomic_precheck
    )

    consume(db, user_id, UsageKind.LLM_TURN)
    row = db.query(UserDailyUsage).filter(UserDailyUsage.user_id == user_id).one()
    assert row.llm_turns == 1


def test_consume_refreshes_an_already_loaded_usage_row(db, auth_user):
    """Core upserts must not return a stale ORM identity-map instance."""
    user_id = auth_user["user_id"]
    loaded = get_or_create_usage(db, user_id)
    assert loaded.llm_turns == 0

    consumed = consume(db, user_id, UsageKind.LLM_TURN)

    assert consumed is loaded
    assert loaded.llm_turns == 1


def _postgres_concurrency_url() -> str | None:
    """Return an opt-in Postgres URL for the real multi-connection race test."""
    explicit = os.getenv("USAGE_CONCURRENCY_DATABASE_URL")
    if explicit:
        return explicit
    host = os.getenv("DB_HOST")
    if not host:
        return None
    user = os.getenv("DB_USER", "ci")
    password = os.getenv("DB_PASSWORD", "ci")
    port = os.getenv("DB_PORT", "5432")
    database = os.getenv("DB_NAME", "kshetranetra")
    return f"postgresql+psycopg2://{user}:{password}@{host}:{port}/{database}"


def test_concurrent_first_row_creation_never_overshoots_postgres_cap(monkeypatch):
    """Independent PostgreSQL transactions cannot spend the same quota twice."""
    database_url = _postgres_concurrency_url()
    if not database_url:
        pytest.skip(
            "set USAGE_CONCURRENCY_DATABASE_URL to run the PostgreSQL race test"
        )

    from app.models.user import User

    monkeypatch.setattr("app.config.settings.daily_llm_turns_per_user", 3)
    engine = create_engine(database_url, pool_size=8, max_overflow=0)
    try:
        with engine.connect():
            pass
    except OperationalError:
        engine.dispose()
        pytest.skip("configured PostgreSQL concurrency database is unavailable")
    Session = sessionmaker(bind=engine)
    user_id = uuid.uuid4()
    setup = Session()
    try:
        setup.add(
            User(
                id=user_id,
                email=f"usage-race-{user_id.hex}@test.local",
                hashed_password="test-only",
                display_name="Usage Race",
            )
        )
        setup.commit()
    finally:
        setup.close()

    def spend_once() -> bool:
        local = Session()
        try:
            consume(local, user_id, UsageKind.LLM_TURN)
            local.commit()
            return True
        except UsageLimitExceeded:
            local.rollback()
            return False
        finally:
            local.close()

    try:
        with ThreadPoolExecutor(max_workers=8) as pool:
            results = list(pool.map(lambda _index: spend_once(), range(8)))
        assert sum(results) == 3
        verify = Session()
        try:
            row = (
                verify.query(UserDailyUsage)
                .filter(UserDailyUsage.user_id == user_id)
                .one()
            )
            assert row.llm_turns == 3
        finally:
            verify.close()
    finally:
        cleanup = Session()
        try:
            cleanup.query(UserDailyUsage).filter(
                UserDailyUsage.user_id == user_id
            ).delete(synchronize_session=False)
            cleanup.query(User).filter(User.id == user_id).delete(
                synchronize_session=False
            )
            cleanup.commit()
        finally:
            cleanup.close()
            engine.dispose()


def test_check_raises_when_limit_exceeded(db, auth_user, monkeypatch):
    monkeypatch.setattr("app.config.settings.daily_llm_turns_per_user", 1)
    user_id = auth_user["user_id"]
    consume(db, user_id, UsageKind.LLM_TURN)

    with pytest.raises(UsageLimitExceeded) as exc_info:
        check_can_consume(db, user_id, UsageKind.LLM_TURN)

    assert exc_info.value.limit == 1
    assert exc_info.value.current == 1
    assert exc_info.value.retry_after_seconds() == seconds_until_utc_midnight()


def test_consume_raises_from_atomic_cap_predicate(db, auth_user, monkeypatch):
    monkeypatch.setattr("app.config.settings.daily_llm_turns_per_user", 1)
    user_id = auth_user["user_id"]
    consume(db, user_id, UsageKind.LLM_TURN)

    with pytest.raises(UsageLimitExceeded) as exc_info:
        consume(db, user_id, UsageKind.LLM_TURN)

    assert exc_info.value.limit == 1
    assert exc_info.value.current == 1
    assert (
        db.query(UserDailyUsage)
        .filter(UserDailyUsage.user_id == user_id)
        .one()
        .llm_turns
        == 1
    )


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


def test_start_provider_failure_rolls_back_quota_reservation(client_db, db, auth_user):
    """A provider failure cannot burn a paid turn when reservation is transactional."""
    from unittest.mock import patch

    from app.models.game_session import GameSession

    scenario = _create_ready_scenario(db, auth_user["user_id"])
    with (
        patch("app.services.wargame_llm_client.create_llm_adapter") as MockAdapter,
        patch("app.routers.wargame.enqueue_scene_images"),
    ):
        MockAdapter.return_value.complete.side_effect = RuntimeError(
            "provider unavailable"
        )
        response = client_db.post(
            "/api/wargame/start",
            json={"scenario_id": str(scenario.id), "player_side": "IND"},
            headers=auth_user["headers"],
        )

    assert response.status_code == 502
    assert (
        db.query(GameSession)
        .filter(GameSession.user_id == auth_user["user_id"])
        .count()
        == 0
    )
    usage = (
        db.query(UserDailyUsage)
        .filter(UserDailyUsage.user_id == auth_user["user_id"])
        .one_or_none()
    )
    assert usage is None or usage.llm_turns == 0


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
