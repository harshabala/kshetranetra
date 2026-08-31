import uuid
import threading
from concurrent.futures import ThreadPoolExecutor
from datetime import date, datetime, timedelta, timezone
from unittest.mock import MagicMock, patch

import pytest
from fastapi.testclient import TestClient

from app.models.game_session import GameSession
from app.models.recap_dispatch_ledger import RecapDispatchLedger
from app.models.user_daily_usage import UserDailyUsage
from app.schemas.wargame import Scene
from tests.conftest import ensure_user
from app.services import object_storage
from app.services.video_gen import (
    GENERATED_ROOT,
    FalVideoProvider,
    MockVideoProvider,
    USER_RECAP_LOG,
    _MINIMAL_MP4,
    create_video_adapter,
    estimate_recap_cost,
    expand_video_prompt,
    generate_session_recap,
    get_recap_status,
    queue_session_recap,
    recap_output_path,
    recap_status_path,
    _save_recap_status,
    clip_output_path,
)
from app.services.object_storage import ObjectStorageUnavailable, _read_upload_state, _write_upload_state
from app.services.media_runtime_config import ResolvedVideoConfig
from tests.test_wargame import MOCK_SCENE_TURN_1


@pytest.fixture(autouse=True)
def isolated_video_root(tmp_path, monkeypatch):
    generated = tmp_path / "generated"
    monkeypatch.setattr("app.services.video_gen.GENERATED_ROOT", generated)
    monkeypatch.setattr("app.services.video_gen.USER_RECAP_LOG", generated / "_recap_user_log.json")
    monkeypatch.setattr("app.services.wargame_telemetry.TELEMETRY_DIR", generated / "telemetry")
    monkeypatch.setattr(
        "app.services.wargame_telemetry.TELEMETRY_FILE",
        generated / "telemetry" / "wargame_sessions.jsonl",
    )
    generated.mkdir(parents=True, exist_ok=True)
    yield generated


def _scene_turn(turn: int = 1) -> Scene:
    data = dict(MOCK_SCENE_TURN_1)
    data["turn"] = turn
    data["video_prompt"] = f"Breaking news recap for turn {turn}."
    return Scene.model_validate(data)


def test_mock_provider_generates_mp4_bytes():
    provider = MockVideoProvider()
    mp4 = provider.generate_clip("test prompt")
    assert mp4[:4] == b"\x00\x00\x00\x1c" or mp4[4:8] == b"ftyp"
    assert len(mp4) > 16


def test_create_video_adapter_defaults_to_mock(monkeypatch):
    monkeypatch.setenv("VIDEO_PROVIDER", "mock")
    adapter = create_video_adapter()
    assert isinstance(adapter, MockVideoProvider)


def test_expand_video_prompt_includes_scene_context():
    scene = _scene_turn()
    prompt = expand_video_prompt(scene)
    assert scene.video_prompt in prompt
    assert scene.map.focus_region in prompt
    assert str(scene.turn) in prompt


def test_estimate_recap_cost_caps_clips(monkeypatch):
    monkeypatch.setattr("app.config.settings.video_max_clips", 3)
    estimate = estimate_recap_cost(10, provider="mock")
    assert estimate.clip_count == 3
    assert estimate.turn_count == 10
    assert estimate.estimated_usd == 0.0


def test_generate_session_recap_writes_reel(isolated_video_root):
    session_id = uuid.uuid4()
    scenes = [_scene_turn(1), _scene_turn(2)]

    generate_session_recap(session_id, scenes)

    recap = recap_output_path(session_id)
    assert recap.is_file()
    status = get_recap_status(session_id)
    assert status["status"] == "ready"
    assert status["clip_count"] == 2


def test_partial_video_without_promotion_marker_is_not_retried_or_accepted(
    isolated_video_root, monkeypatch
):
    """A final-looking partial clip must be discarded, not uploaded or reused."""
    monkeypatch.setattr(object_storage, "GENERATED_ROOT", isolated_video_root)
    session_id = uuid.uuid4()
    clip = clip_output_path(session_id, 1)
    clip.parent.mkdir(parents=True)
    clip.write_bytes(b"partial-mp4")
    clip.with_name(f".{clip.name}.interrupted.tmp").write_bytes(b"partial-temp")
    _write_upload_state(
        clip,
        status="pending",
        attempts=0,
        content_type="video/mp4",
    )

    with (
        patch("app.services.object_storage.is_object_storage_enabled", return_value=True),
        patch("app.services.object_storage.upload_file") as recovery_upload,
    ):
        assert object_storage.retry_pending_uploads() == 0
    recovery_upload.assert_not_called()

    adapter = MagicMock()
    adapter.generate_clip.return_value = _MINIMAL_MP4
    monkeypatch.setattr("app.services.video_gen.create_video_adapter", lambda: adapter)
    with patch("app.services.video_gen.maybe_upload_generated_file", return_value=True):
        generate_session_recap(session_id, [_scene_turn(1)])

    assert adapter.generate_clip.call_count == 1
    assert clip.read_bytes() == _MINIMAL_MP4
    state = _read_upload_state(clip)
    assert state["status"] == "uploaded"
    assert state["artifact_complete"] is True


def test_durable_video_retry_preserves_promoted_clip_until_upload_succeeds(
    isolated_video_root, monkeypatch
):
    """A storage outage retains the exact promoted clip for a later durable retry."""
    session_id = uuid.uuid4()
    adapter = MagicMock()
    adapter.generate_clip.return_value = _MINIMAL_MP4
    monkeypatch.setattr("app.services.video_gen.create_video_adapter", lambda: adapter)

    with (
        patch(
            "app.services.video_gen.maybe_upload_generated_file",
            side_effect=ObjectStorageUnavailable("storage unavailable"),
        ),
        pytest.raises(RuntimeError, match="storage unavailable"),
    ):
        generate_session_recap(session_id, [_scene_turn(1)])

    clip = clip_output_path(session_id, 1)
    assert clip.read_bytes() == _MINIMAL_MP4
    failed_state = _read_upload_state(clip)
    assert failed_state["status"] == "failed"
    assert failed_state["artifact_complete"] is True

    with patch("app.services.video_gen.maybe_upload_generated_file", return_value=True):
        generate_session_recap(session_id, [_scene_turn(1)])

    assert adapter.generate_clip.call_count == 1
    assert get_recap_status(session_id)["status"] == "ready"
    assert _read_upload_state(clip)["status"] == "uploaded"


def test_recap_status_write_replaces_file_atomically(isolated_video_root):
    from app.services import video_gen

    session_id = uuid.uuid4()
    with patch.object(video_gen.os, "replace", wraps=video_gen.os.replace) as replace:
        _save_recap_status(session_id, {"status": "queued", "clip_count": 1})

    replace.assert_called_once()
    assert get_recap_status(session_id)["status"] == "queued"
    assert not list(recap_status_path(session_id).parent.glob(".recap_status.*.tmp"))


def test_recap_status_prefers_durable_ledger_over_local_cache(isolated_video_root):
    from app.database import SessionLocal

    db = SessionLocal()
    try:
        user_id = ensure_user(db)
        session_id = uuid.uuid4()
        db.add(
            GameSession(
                id=session_id,
                user_id=user_id,
                player_side="IND",
                status="complete",
                current_turn=1,
            )
        )
        durable_status = {
            "status": "ready",
            "clip_count": 1,
            "clips_ready": 1,
            "recap_path": "recap.mp4",
        }
        db.add(
            RecapDispatchLedger(
                session_id=session_id,
                user_id=user_id,
                usage_date=date.today(),
                job_id=f"wargame-session-recap:{session_id}",
                status="enqueued",
                quota_charged=True,
                recap_status_payload=durable_status,
            )
        )
        db.commit()
    finally:
        db.close()

    status_path = recap_status_path(session_id)
    status_path.parent.mkdir(parents=True, exist_ok=True)
    status_path.write_text('{"status":"failed"}', encoding="utf-8")

    assert get_recap_status(session_id)["status"] == "ready"
    status_path.unlink()
    assert get_recap_status(session_id)["status"] == "ready"


def test_recap_failure_preserves_retry_pending_metadata(monkeypatch, isolated_video_root):
    from app.services import job_queue

    session_id = uuid.uuid4()
    adapter = MagicMock()
    adapter.generate_clip.side_effect = RuntimeError("provider unavailable")
    monkeypatch.setattr("app.services.video_gen.create_video_adapter", lambda: adapter)
    monkeypatch.setattr(
        job_queue,
        "current_rq_retry_metadata",
        lambda: {
            "retry_pending": True,
            "retry_count": 1,
            "retry_max": 3,
            "retries_left": 2,
            "next_retry_at": "2030-01-01T00:00:00+00:00",
        },
        raising=False,
    )

    with pytest.raises(RuntimeError, match="provider unavailable"):
        generate_session_recap(session_id, [_scene_turn()])

    status = get_recap_status(session_id)
    assert status["status"] == "retry_pending"
    assert status["retry"]["retries_left"] == 2


@pytest.mark.parametrize(
    "rq_status",
    [
        "queued",
        "started",
        "deferred",
        "scheduled",
    ],
)
def test_retry_pending_reuses_active_rq_job(monkeypatch, isolated_video_root, rq_status):
    from app.services import job_queue

    session_id = uuid.uuid4()
    retry = {
        "retry_pending": True,
        "retry_count": 1,
        "retry_max": 3,
        "retries_left": 2,
        "next_retry_at": "2030-01-01T00:00:00+00:00",
    }
    _save_recap_status(
        session_id,
        {"status": "retry_pending", "retry": retry, "attempt": 1},
    )
    monkeypatch.setattr("app.config.settings.redis_url", "redis://localhost:6379/0")
    monkeypatch.setattr(job_queue, "is_queue_enabled", lambda: True)
    monkeypatch.setattr(job_queue, "get_recap_job_status", lambda _session_id: rq_status)
    claim = MagicMock()
    monkeypatch.setattr(job_queue, "claim_recap_dispatch", claim)

    assert job_queue.RQ_ACTIVE_STATUSES == frozenset(
        {"queued", "started", "deferred", "scheduled"}
    )

    result = queue_session_recap(
        session_id,
        user_id=uuid.uuid4(),
        scenes=[_scene_turn()],
    )

    assert result["status"] == "retry_pending"
    assert result["retry"] == retry
    assert result["_should_dispatch"] is False
    claim.assert_not_called()


def test_queue_session_recap_leaves_quota_to_request_dispatch_boundary(
    monkeypatch, isolated_video_root, db
):
    session_a = uuid.uuid4()
    session_b = uuid.uuid4()
    user_id = ensure_user(db)
    scenes = [_scene_turn(1)]

    first = queue_session_recap(session_a, user_id=user_id, scenes=scenes, db=db)
    assert first["status"] == "queued"
    generate_session_recap(session_a, scenes)

    second = queue_session_recap(session_b, user_id=user_id, scenes=scenes, db=db)
    assert second["status"] == "queued"
    assert (
        db.query(UserDailyUsage)
        .filter(UserDailyUsage.user_id == user_id)
        .one_or_none()
        is None
    )


def test_concurrent_recap_requests_claim_one_dispatch(monkeypatch, isolated_video_root):
    from app.services import job_queue

    session_id = uuid.uuid4()
    user_id = uuid.uuid4()
    scenes = [_scene_turn(1)]
    claims: set[uuid.UUID] = set()
    claims_lock = threading.Lock()

    monkeypatch.setattr("app.services.video_gen.can_request_recap", lambda *_args, **_kwargs: (True, None))
    monkeypatch.setattr(job_queue, "is_queue_enabled", lambda: True)

    def claim(candidate):
        with claims_lock:
            if candidate in claims:
                return False
            claims.add(candidate)
            return True

    monkeypatch.setattr(job_queue, "claim_recap_dispatch", claim)
    monkeypatch.setattr(job_queue, "recap_dispatch_claimed", lambda candidate: candidate in claims)
    monkeypatch.setattr(job_queue, "get_recap_job_status", lambda _candidate: None)
    release = MagicMock(side_effect=lambda candidate: claims.discard(candidate))
    monkeypatch.setattr(job_queue, "release_recap_dispatch", release)

    def request():
        return queue_session_recap(
            session_id,
            user_id=user_id,
            scenes=scenes,
        )

    with ThreadPoolExecutor(max_workers=2) as executor:
        results = list(executor.map(lambda _index: request(), range(2)))

    assert sum(result.get("_should_dispatch") is True for result in results) == 1
    release.assert_not_called()


def test_no_redis_queued_recap_reclaims_after_enqueue_crash(monkeypatch, isolated_video_root):
    from app.services import job_queue

    session_id = uuid.uuid4()
    monkeypatch.setattr("app.services.video_gen.can_request_recap", lambda *_args, **_kwargs: (True, None))
    monkeypatch.setattr("app.config.settings.redis_url", "")

    first = queue_session_recap(
        session_id,
        user_id=uuid.uuid4(),
        scenes=[_scene_turn(1)],
    )
    assert first["_should_dispatch"] is True

    duplicate = queue_session_recap(
        session_id,
        user_id=uuid.uuid4(),
        scenes=[_scene_turn(1)],
    )
    assert duplicate["_should_dispatch"] is False

    # The state write completed, but the process died before BackgroundTasks
    # accepted the job. A new process has no local claim and must retry.
    job_queue.release_recap_dispatch(session_id, first["_dispatch_claim_token"])
    retry = queue_session_recap(
        session_id,
        user_id=uuid.uuid4(),
        scenes=[_scene_turn(1)],
    )

    assert retry["status"] == "queued"
    assert retry["_should_dispatch"] is True


def test_no_redis_stale_recap_reclaims_missing_claim_with_new_token(monkeypatch, isolated_video_root):
    from app.services import job_queue

    session_id = uuid.uuid4()
    old_token = "orphaned-recap-claim"
    new_token = "reclaimed-recap-claim"
    stale = (datetime.now(timezone.utc) - timedelta(hours=1)).isoformat()
    _save_recap_status(
        session_id,
        {
            "status": "stitching",
            "attempt": 1,
            "started_at": stale,
            "heartbeat_at": stale,
            "_dispatch_claim_token": old_token,
        },
    )
    monkeypatch.setattr("app.config.settings.redis_url", "")
    monkeypatch.setattr(job_queue, "claim_recap_dispatch", lambda _session_id: new_token)

    result = queue_session_recap(session_id, user_id=uuid.uuid4(), scenes=[_scene_turn(1)])

    assert result["status"] == "queued"
    assert result["_should_dispatch"] is True
    assert result["_dispatch_claim_token"] == new_token
    assert result["_dispatch_claim_token"] != old_token


def test_failed_recap_dispatch_can_be_reclaimed(monkeypatch, isolated_video_root):
    from app.services import job_queue

    session_id = uuid.uuid4()
    claims: dict[uuid.UUID, str] = {}
    monkeypatch.setattr("app.services.video_gen.can_request_recap", lambda *_args, **_kwargs: (True, None))
    monkeypatch.setattr(job_queue, "is_queue_enabled", lambda: True)

    def claim(candidate):
        if candidate in claims:
            return None
        token = f"claim-{len(claims) + 1}"
        claims[candidate] = token
        return token

    monkeypatch.setattr(job_queue, "claim_recap_dispatch", claim)
    monkeypatch.setattr(job_queue, "recap_dispatch_claimed", lambda candidate: candidate in claims)
    monkeypatch.setattr(job_queue, "get_recap_job_status", lambda _candidate: None)

    def release(candidate, owner_token=None):
        if claims.get(candidate) == owner_token:
            claims.pop(candidate)

    monkeypatch.setattr(job_queue, "release_recap_dispatch", release)

    first = queue_session_recap(session_id, user_id=uuid.uuid4(), scenes=[_scene_turn(1)])
    from app.services.video_gen import mark_recap_dispatch_failed

    mark_recap_dispatch_failed(session_id)
    retry = queue_session_recap(session_id, user_id=uuid.uuid4(), scenes=[_scene_turn(1)])

    assert first["_should_dispatch"] is True
    assert retry["status"] == "queued"
    assert retry["_should_dispatch"] is True


def test_recap_claim_recovers_after_api_crash_before_enqueue(monkeypatch, isolated_video_root):
    from app.services import job_queue

    session_id = uuid.uuid4()
    claims: set[uuid.UUID] = set()
    monkeypatch.setattr("app.services.video_gen.can_request_recap", lambda *_args, **_kwargs: (True, None))
    monkeypatch.setattr(job_queue, "is_queue_enabled", lambda: True)

    def claim(candidate):
        if candidate in claims:
            return False
        claims.add(candidate)
        return True

    monkeypatch.setattr(job_queue, "claim_recap_dispatch", claim)
    monkeypatch.setattr(job_queue, "recap_dispatch_claimed", lambda candidate: candidate in claims)
    monkeypatch.setattr(job_queue, "get_recap_job_status", lambda _candidate: None)

    first = queue_session_recap(session_id, user_id=uuid.uuid4(), scenes=[_scene_turn(1)])
    assert first["_should_dispatch"] is True

    # Simulate a process dying after the state write but before enqueue. The
    # distributed claim lease eventually expires; a retry must claim again.
    claims.clear()
    retry = queue_session_recap(session_id, user_id=uuid.uuid4(), scenes=[_scene_turn(1)])

    assert retry["status"] == "queued"
    assert retry["_should_dispatch"] is True


@pytest.mark.parametrize("phase", ["generating_clips", "stitching"])
def test_stale_recap_worker_phase_is_reclaimed(monkeypatch, isolated_video_root, phase):
    from app.services import job_queue

    session_id = uuid.uuid4()
    old = (datetime.now(timezone.utc) - timedelta(hours=1)).isoformat()
    _save_recap_status(
        session_id,
        {
            "status": phase,
            "clip_count": 2,
            "clips_ready": 1,
            "attempt": 1,
            "started_at": old,
            "heartbeat_at": old,
        },
    )
    monkeypatch.setattr("app.services.video_gen.can_request_recap", lambda *_args, **_kwargs: (True, None))
    monkeypatch.setattr(job_queue, "is_queue_enabled", lambda: True)
    monkeypatch.setattr(job_queue, "get_recap_job_status", lambda _candidate: None)
    monkeypatch.setattr(job_queue, "release_recap_dispatch", MagicMock())
    monkeypatch.setattr(job_queue, "claim_recap_dispatch", lambda _candidate: True)

    result = queue_session_recap(session_id, user_id=uuid.uuid4(), scenes=[_scene_turn(1)])

    assert result["status"] == "queued"
    assert result["_should_dispatch"] is True
    assert result["attempt"] == 2
    assert result["clips_ready"] == 1
    assert get_recap_status(session_id)["status"] == "queued"


def test_stale_recap_requeue_returns_reclaimed_claim_token(monkeypatch, isolated_video_root):
    from app.services import job_queue

    session_id = uuid.uuid4()
    old_token = "old-recap-claim"
    new_token = "new-recap-claim"
    recent = datetime.now(timezone.utc).isoformat()
    _save_recap_status(
        session_id,
        {
            "status": "stitching",
            "attempt": 1,
            "started_at": recent,
            "heartbeat_at": recent,
            "_dispatch_claim_token": old_token,
        },
    )
    monkeypatch.setattr("app.services.video_gen.can_request_recap", lambda *_args, **_kwargs: (True, None))
    monkeypatch.setattr(job_queue, "is_queue_enabled", lambda: True)
    monkeypatch.setattr(job_queue, "get_recap_job_status", lambda _candidate: "failed")
    release = MagicMock()
    monkeypatch.setattr(job_queue, "release_recap_dispatch", release)
    monkeypatch.setattr(job_queue, "claim_recap_dispatch", lambda _candidate: new_token)

    result = queue_session_recap(session_id, user_id=uuid.uuid4(), scenes=[_scene_turn(1)])

    assert result["status"] == "queued"
    assert result["_should_dispatch"] is True
    assert result["_dispatch_claim_token"] == new_token
    release.assert_called_once_with(session_id, old_token)


def test_stale_recap_reuses_active_rq_job(monkeypatch, isolated_video_root):
    from app.services import job_queue

    session_id = uuid.uuid4()
    old = (datetime.now(timezone.utc) - timedelta(hours=1)).isoformat()
    _save_recap_status(
        session_id,
        {"status": "stitching", "started_at": old, "heartbeat_at": old},
    )
    monkeypatch.setattr("app.services.video_gen.can_request_recap", lambda *_args, **_kwargs: (True, None))
    monkeypatch.setattr(job_queue, "is_queue_enabled", lambda: True)
    monkeypatch.setattr(job_queue, "get_recap_job_status", lambda _candidate: "started")
    claim = MagicMock(return_value=True)
    monkeypatch.setattr(job_queue, "claim_recap_dispatch", claim)

    result = queue_session_recap(session_id, user_id=uuid.uuid4(), scenes=[_scene_turn(1)])

    assert result["status"] == "stitching"
    assert result["_should_dispatch"] is False
    claim.assert_not_called()


@pytest.mark.parametrize("phase", ["generating_clips", "stitching"])
@pytest.mark.parametrize("job_status", ["failed", "canceled"])
def test_failed_or_canceled_recap_job_is_retried_immediately(
    monkeypatch,
    isolated_video_root,
    phase,
    job_status,
):
    from app.services import job_queue

    session_id = uuid.uuid4()
    recent = datetime.now(timezone.utc).isoformat()
    _save_recap_status(
        session_id,
        {
            "status": phase,
            "clip_count": 2,
            "clips_ready": 1,
            "attempt": 1,
            "started_at": recent,
            "heartbeat_at": recent,
            "_dispatch_claim_token": "old-recap-claim",
        },
    )
    monkeypatch.setattr("app.services.video_gen.can_request_recap", lambda *_args, **_kwargs: (True, None))
    monkeypatch.setattr(job_queue, "is_queue_enabled", lambda: True)
    monkeypatch.setattr(job_queue, "get_recap_job_status", lambda _candidate: job_status)
    release = MagicMock()
    monkeypatch.setattr(job_queue, "release_recap_dispatch", release)
    monkeypatch.setattr(job_queue, "claim_recap_dispatch", lambda _candidate: "new-recap-claim")

    result = queue_session_recap(
        session_id,
        user_id=uuid.uuid4(),
        scenes=[_scene_turn(1)],
    )

    assert result["status"] == "queued"
    assert result["_should_dispatch"] is True
    assert result["attempt"] == 2
    assert result["_dispatch_claim_token"] == "new-recap-claim"
    release.assert_called_once_with(session_id, "old-recap-claim")


def test_failed_recap_worker_can_be_retried(monkeypatch, isolated_video_root):
    session_id = uuid.uuid4()

    class FailingProvider:
        def generate_clip(self, _prompt):
            raise RuntimeError("provider failed")

    monkeypatch.setattr("app.services.video_gen.create_video_adapter", lambda: FailingProvider())
    with pytest.raises(RuntimeError, match="provider failed"):
        generate_session_recap(session_id, [_scene_turn(1)])
    assert get_recap_status(session_id)["status"] == "failed"

    from app.services import job_queue

    monkeypatch.setattr("app.services.video_gen.can_request_recap", lambda *_args, **_kwargs: (True, None))
    monkeypatch.setattr(job_queue, "is_queue_enabled", lambda: False)
    monkeypatch.setattr(job_queue, "claim_recap_dispatch", lambda _candidate: True)

    retry = queue_session_recap(session_id, user_id=uuid.uuid4(), scenes=[_scene_turn(1)])

    assert retry["status"] == "queued"
    assert retry["_should_dispatch"] is True


def test_wargame_recap_endpoints(client: TestClient, auth_user):
    from app.database import SessionLocal
    from app.models.game_session import GameSession, GameTurn

    session_id = uuid.uuid4()
    scene = _scene_turn(1)
    scene_complete = scene.model_copy(update={"outcome": "stalemate"})
    db = SessionLocal()
    try:
        session = GameSession(
            id=session_id,
            user_id=auth_user["user_id"],
            scenario_id=None,
            player_side="IND",
            status="complete",
            current_turn=1,
        )
        db.add(UserDailyUsage(user_id=auth_user["user_id"], usage_date=date.today()))
        db.add(session)
        db.add(
            GameTurn(
                session_id=session_id,
                turn_number=1,
                parent_turn_id=None,
                scene=scene_complete.model_dump(mode="json"),
                player_decision="c1",
                resolved_state={},
            )
        )
        db.commit()
    finally:
        db.close()

    headers = auth_user["headers"]

    estimate = client.get(
        f"/api/wargame/{session_id}/recap/estimate",
        headers=headers,
    )
    assert estimate.status_code == 200
    payload = estimate.json()
    assert payload["clip_count"] == 1
    assert payload["provider"] == "mock"

    with patch(
        "app.routers.wargame.enqueue_session_recap",
        return_value="background_tasks",
    ) as enqueue_recap:
        active = client.post(f"/api/wargame/{session_id}/recap", headers=headers)
        repeated = client.post(f"/api/wargame/{session_id}/recap", headers=headers)

    assert active.status_code == 200
    assert active.json()["recap"]["status"] == "queued"
    assert repeated.status_code == 200
    enqueue_recap.assert_called_once()

    generate_session_recap(session_id, [scene_complete])

    status = client.get(
        f"/api/wargame/{session_id}/recap/status",
        headers=headers,
    )
    assert status.status_code == 200
    assert status.json()["status"] == "ready"

    # Simulate a fresh API instance: local status/media caches are absent, but
    # the ledger/object store still has the authoritative recap.
    recap_status_path(session_id).unlink()
    recap_output_path(session_id).unlink()

    def restore_durable_media(path):
        path.write_bytes(_MINIMAL_MP4)
        return path

    with patch("app.routers.wargame.ensure_local_media", side_effect=restore_durable_media):
        video = client.get(
            f"/api/wargame/{session_id}/recap/video",
            headers=headers,
        )
    assert video.status_code == 200
    assert video.headers["content-type"].startswith("video/mp4")


def test_stale_recap_endpoint_hands_reclaimed_token_to_worker(
    client: TestClient,
    auth_user,
    monkeypatch,
    isolated_video_root,
):
    from app.database import SessionLocal
    from app.models.game_session import GameSession, GameTurn
    from app.services import job_queue

    session_id = uuid.uuid4()
    old_token = "orphaned-recap-claim"
    new_token = "reclaimed-recap-claim"
    scene = _scene_turn(1).model_copy(update={"outcome": "stalemate"})
    db = SessionLocal()
    try:
        db.add(
            GameSession(
                id=session_id,
                user_id=auth_user["user_id"],
                player_side="IND",
                status="complete",
                current_turn=1,
            )
        )
        db.add(UserDailyUsage(user_id=auth_user["user_id"], usage_date=date.today()))
        db.add(
            GameTurn(
                session_id=session_id,
                turn_number=1,
                scene=scene.model_dump(mode="json"),
                player_decision="c1",
                resolved_state={},
            )
        )
        db.commit()
    finally:
        db.close()

    stale = (datetime.now(timezone.utc) - timedelta(hours=1)).isoformat()
    _save_recap_status(
        session_id,
        {
            "status": "stitching",
            "attempt": 1,
            "started_at": stale,
            "heartbeat_at": stale,
            "_dispatch_claim_token": old_token,
        },
    )
    worker = MagicMock()
    monkeypatch.setattr("app.config.settings.redis_url", "")
    monkeypatch.setattr(job_queue, "claim_recap_dispatch", lambda _session_id: new_token)
    monkeypatch.setattr(job_queue, "rq_generate_session_recap", worker)

    response = client.post(
        f"/api/wargame/{session_id}/recap",
        headers=auth_user["headers"],
    )

    assert response.status_code == 200
    worker.assert_called_once()
    worker_session_id, worker_scenes, worker_claim_token = worker.call_args.args
    assert worker_session_id == str(session_id)
    assert worker_scenes[0]["turn"] == 1
    assert worker_claim_token == new_token
    assert worker_claim_token != old_token


def test_fal_video_provider_poll_success():
    video_url = "https://example.com/clip.mp4"
    submit_response = MagicMock()
    submit_response.raise_for_status = MagicMock()
    submit_response.json.return_value = {"request_id": "req-123"}

    status_response = MagicMock()
    status_response.raise_for_status = MagicMock()
    status_response.json.return_value = {"status": "COMPLETED"}

    result_response = MagicMock()
    result_response.raise_for_status = MagicMock()
    result_response.json.return_value = {"video": {"url": video_url}}

    download_response = MagicMock()
    download_response.raise_for_status = MagicMock()
    download_response.content = _MINIMAL_MP4

    with patch("app.services.video_gen.httpx.post", return_value=submit_response):
        with patch(
            "app.services.video_gen.httpx.get",
            side_effect=[status_response, result_response, download_response],
        ):
            with patch(
                "app.services.video_gen.get_resolved_video_config",
                return_value=ResolvedVideoConfig(
                    provider="fal",
                    api_key="fal-key",
                    max_clips=8,
                    max_per_user_per_day=3,
                    base_url=None,
                    source="env",
                ),
            ):
                result = FalVideoProvider().generate_clip("test prompt")

    assert result == _MINIMAL_MP4


def test_recap_requires_complete_session(client_db: TestClient, db, auth_user):
    from app.models.game_session import GameSession

    session_id = uuid.uuid4()
    session = GameSession(
        id=session_id,
        user_id=auth_user["user_id"],
        scenario_id=None,
        player_side="IND",
        status="active",
        current_turn=1,
    )
    db.add(session)
    db.commit()

    headers = auth_user["headers"]
    response = client_db.post(f"/api/wargame/{session_id}/recap", headers=headers)
    assert response.status_code == 400
