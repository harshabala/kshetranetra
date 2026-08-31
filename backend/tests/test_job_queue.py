"""Tests for config-gated RQ / BackgroundTasks job dispatch."""

import multiprocessing
import os
import sys
from datetime import datetime, timedelta, timezone
from types import ModuleType, SimpleNamespace
from unittest.mock import MagicMock, patch
from uuid import UUID, uuid4

import pytest
from fastapi import BackgroundTasks

from app.schemas.wargame import Scene
from app.services.job_queue import (
    RECAP_CLAIM_TTL_SECONDS,
    claim_recap_dispatch,
    cancel_job,
    enqueue_job,
    enqueue_scene_images,
    enqueue_session_recap,
    JobSourceNotPersisted,
    is_queue_enabled,
    recap_result_is_valid,
    renew_recap_dispatch,
    rq_generate_scene_images,
    rq_generate_session_recap,
    start_recap_dispatch_heartbeat,
)


def _minimal_scene_dict() -> dict:
    return {
        "turn": 1,
        "sim_time": "2026-06-16T12:00:00Z",
        "situation": "Test situation",
        "map": {
            "focus_region": "Test Theater",
            "highlights": [
                {
                    "region": "Alpha",
                    "coords": [10.0, 20.0],
                    "intensity": "medium",
                    "label": "Hotspot",
                    "why": "Test",
                }
            ],
        },
        "active_domains": ["land"],
        "escalation_level": 3,
        "forces_status": {
            "IND": {"readiness": 0.8, "losses": [], "notable": "Ready"},
        },
        "choices": [],
        "allow_freetext": True,
        "outcome": None,
        "score_delta": 0,
        "visuals": {
            "loading_brief": {
                "text": "Brief",
                "image_prompt_hint": "hint",
            },
            "image_requests": [],
            "image_status": {},
        },
        "video_prompt": "test",
    }


def _claim_recap_in_process(generated_root: str, session_id: str, result_queue) -> None:
    from pathlib import Path

    from app.config import settings
    from app.services import job_queue, video_gen

    settings.redis_url = ""
    video_gen.GENERATED_ROOT = Path(generated_root)
    result_queue.put(job_queue.claim_recap_dispatch(UUID(session_id)))


def test_is_queue_enabled_false_without_redis(monkeypatch):
    monkeypatch.setattr("app.config.settings.redis_url", "")
    assert is_queue_enabled() is False


def test_is_queue_enabled_true_with_redis(monkeypatch):
    monkeypatch.setattr("app.config.settings.redis_url", "redis://localhost:6379/0")
    assert is_queue_enabled() is True


def test_enqueue_job_uses_background_tasks_when_no_redis(monkeypatch):
    monkeypatch.setattr("app.config.settings.redis_url", "")
    tasks = BackgroundTasks()
    sentinel = object()

    with patch.object(tasks, "add_task") as add_task:
        mode = enqueue_job(lambda x: x, sentinel, background_tasks=tasks)

    assert mode == "background_tasks"
    add_task.assert_called_once()


def test_enqueue_job_uses_rq_when_redis_configured(monkeypatch):
    monkeypatch.setattr("app.config.settings.redis_url", "redis://localhost:6379/0")
    mock_job = MagicMock()
    mock_job.id = "abc123"
    mock_queue = MagicMock()
    mock_queue.enqueue.return_value = mock_job

    with patch("app.services.job_queue._get_queue", return_value=mock_queue):
        mode = enqueue_job(rq_generate_scene_images, "sess", {}, None)

    assert mode == "rq:abc123"
    mock_queue.enqueue.assert_called_once()


def test_media_jobs_use_rq_retry_policy(monkeypatch):
    monkeypatch.setattr("app.config.settings.redis_url", "redis://localhost:6379/0")
    mock_job = MagicMock(id="retryable")
    mock_queue = MagicMock()
    mock_queue.enqueue.return_value = mock_job
    retry_policy = object()

    with (
        patch("app.services.job_queue._get_queue", return_value=mock_queue),
        patch("app.services.job_queue._rq_retry_policy", return_value=retry_policy),
    ):
        enqueue_job(rq_generate_scene_images, "sess", {}, None)

    assert mock_queue.enqueue.call_args.kwargs["retry"] is retry_policy


@pytest.mark.parametrize(
    ("retries_left", "retry_count", "scheduled_retries_left", "retry_delay"),
    [
        (3, 1, 2, 30),
        (2, 2, 1, 120),
    ],
)
def test_retry_metadata_uses_rq_interval_before_decrementing_retries_left(
    monkeypatch,
    retries_left,
    retry_count,
    scheduled_retries_left,
    retry_delay,
):
    from app.services import job_queue

    now = datetime(2030, 1, 1, tzinfo=timezone.utc)
    fake_rq = ModuleType("rq")
    fake_rq.get_current_job = lambda: SimpleNamespace(
        retries_left=retries_left,
        retry=SimpleNamespace(max=3),
        next_run_at=None,
        scheduled_at=None,
    )
    monkeypatch.setitem(sys.modules, "rq", fake_rq)
    monkeypatch.setattr(job_queue, "datetime", SimpleNamespace(now=lambda _timezone: now))

    metadata = job_queue.current_rq_retry_metadata()

    assert metadata["retry_pending"] is True
    assert metadata["retry_count"] == retry_count
    assert metadata["retry_max"] == 3
    assert metadata["retries_left"] == scheduled_retries_left
    assert metadata["next_retry_at"] == (now + timedelta(seconds=retry_delay)).isoformat()


def test_configured_queue_initialization_failure_is_observable(monkeypatch):
    """Configured Redis must not silently switch an expensive job to local work."""
    monkeypatch.setattr("app.config.settings.redis_url", "redis://localhost:6379/0")
    tasks = BackgroundTasks()

    with patch("app.services.job_queue._get_queue", return_value=None), patch.object(
        tasks, "add_task"
    ) as add_task:
        with pytest.raises(RuntimeError, match="RQ queue unavailable"):
            enqueue_job(lambda: None, background_tasks=tasks)

    add_task.assert_not_called()


def test_configured_queue_enqueue_failure_is_observable(monkeypatch):
    """An RQ enqueue outage must not run the job in the API process."""
    monkeypatch.setattr("app.config.settings.redis_url", "redis://localhost:6379/0")
    mock_queue = MagicMock()
    mock_queue.enqueue.side_effect = ConnectionError("redis unavailable")
    tasks = BackgroundTasks()

    with patch("app.services.job_queue._get_queue", return_value=mock_queue), patch.object(
        tasks, "add_task"
    ) as add_task:
        with pytest.raises(RuntimeError, match="RQ enqueue failed"):
            enqueue_job(lambda: None, background_tasks=tasks)

    add_task.assert_not_called()


def test_enqueue_scene_images_dispatches_via_helper(monkeypatch):
    monkeypatch.setattr("app.config.settings.redis_url", "")
    tasks = BackgroundTasks()
    scene = Scene.model_validate(_minimal_scene_dict())
    session_id = uuid4()
    user_id = uuid4()

    with patch("app.services.job_queue.enqueue_job", return_value="background_tasks") as enqueue:
        mode = enqueue_scene_images(
            session_id,
            scene,
            user_id,
            background_tasks=tasks,
        )

    assert mode == "background_tasks"
    enqueue.assert_called_once()
    args = enqueue.call_args[0]
    assert args[1] == str(session_id)
    assert args[2] == scene.model_dump(mode="json")
    assert args[3] == str(user_id)
    assert enqueue.call_args.kwargs["job_id"] == f"wargame-scene-images:{session_id}:1"


def test_enqueue_job_reuses_deterministic_rq_job(monkeypatch):
    monkeypatch.setattr("app.config.settings.redis_url", "redis://localhost:6379/0")
    existing_job = MagicMock(id="stable-job")
    existing_job.get_status.return_value = "queued"
    mock_queue = MagicMock()
    mock_queue.fetch_job.return_value = existing_job

    with patch("app.services.job_queue._get_queue", return_value=mock_queue):
        mode = enqueue_job(
            rq_generate_scene_images,
            "sess",
            {},
            None,
            job_id="wargame-scene-images:sess:1",
        )

    assert mode == "rq-existing:stable-job"
    mock_queue.enqueue.assert_not_called()


@pytest.mark.parametrize("status", ["failed", "canceled"])
def test_enqueue_job_requeues_failed_or_canceled_rq_job(monkeypatch, status):
    monkeypatch.setattr("app.config.settings.redis_url", "redis://localhost:6379/0")
    stale_job = MagicMock(id="stale-job")
    stale_job.get_status.return_value = status
    new_job = MagicMock(id="new-job")
    mock_queue = MagicMock()
    mock_queue.fetch_job.return_value = stale_job
    mock_queue.enqueue.return_value = new_job

    with patch("app.services.job_queue._get_queue", return_value=mock_queue):
        mode = enqueue_job(
            rq_generate_scene_images,
            "sess",
            {},
            None,
            job_id="wargame-scene-images:sess:1",
        )

    assert mode == "rq:new-job"
    stale_job.delete.assert_called_once_with()
    mock_queue.enqueue.assert_called_once()


def test_enqueue_session_recap_has_deterministic_job_id(monkeypatch):
    monkeypatch.setattr("app.config.settings.redis_url", "")
    session_id = uuid4()
    scenes = [Scene.model_validate(_minimal_scene_dict())]

    with patch("app.services.job_queue.enqueue_job", return_value="background_tasks") as enqueue:
        enqueue_session_recap(session_id, scenes)

    assert enqueue.call_args.kwargs["job_id"] == f"wargame-session-recap:{session_id}"


@pytest.mark.parametrize("status", ["failed", "canceled"])
def test_enqueue_session_recap_requeues_failed_or_canceled_job(monkeypatch, status):
    monkeypatch.setattr("app.config.settings.redis_url", "redis://localhost:6379/0")
    stale_job = MagicMock(id="stale-recap")
    stale_job.get_status.return_value = status
    new_job = MagicMock(id="new-recap")
    mock_queue = MagicMock()
    mock_queue.fetch_job.return_value = stale_job
    mock_queue.enqueue.return_value = new_job
    session_id = uuid4()
    scenes = [Scene.model_validate(_minimal_scene_dict())]

    with patch("app.services.job_queue._get_queue", return_value=mock_queue):
        mode = enqueue_session_recap(session_id, scenes)

    assert mode == "rq:new-recap"
    stale_job.delete.assert_called_once_with()
    mock_queue.enqueue.assert_called_once()


def test_enqueue_session_recap_requeues_finished_job_without_artifact(monkeypatch):
    monkeypatch.setattr("app.config.settings.redis_url", "redis://localhost:6379/0")
    stale_job = MagicMock(id="finished-recap")
    stale_job.get_status.return_value = "finished"
    new_job = MagicMock(id="retry-recap")
    mock_queue = MagicMock()
    mock_queue.fetch_job.return_value = stale_job
    mock_queue.enqueue.return_value = new_job
    session_id = uuid4()
    scenes = [Scene.model_validate(_minimal_scene_dict())]

    with (
        patch("app.services.job_queue._get_queue", return_value=mock_queue),
        patch("app.services.job_queue.recap_result_is_valid", return_value=False),
    ):
        mode = enqueue_session_recap(session_id, scenes)

    assert mode == "rq:retry-recap"
    stale_job.delete.assert_called_once_with()
    mock_queue.enqueue.assert_called_once()


def test_enqueue_session_recap_reuses_finished_job_with_valid_artifact(monkeypatch):
    monkeypatch.setattr("app.config.settings.redis_url", "redis://localhost:6379/0")
    existing_job = MagicMock(id="finished-recap")
    existing_job.get_status.return_value = "finished"
    mock_queue = MagicMock()
    mock_queue.fetch_job.return_value = existing_job
    session_id = uuid4()
    scenes = [Scene.model_validate(_minimal_scene_dict())]

    with (
        patch("app.services.job_queue._get_queue", return_value=mock_queue),
        patch("app.services.job_queue.recap_result_is_valid", return_value=True),
    ):
        mode = enqueue_session_recap(session_id, scenes)

    assert mode == "rq-existing:finished-recap"
    existing_job.delete.assert_not_called()
    mock_queue.enqueue.assert_not_called()


def test_recap_result_requires_ready_status_and_artifact(monkeypatch, tmp_path):
    from app.services import video_gen

    session_id = uuid4()
    artifact = tmp_path / "recap.mp4"
    monkeypatch.setattr(video_gen, "get_recap_status", lambda _candidate: {"status": "ready"})
    monkeypatch.setattr(video_gen, "recap_output_path", lambda _candidate: artifact)

    assert recap_result_is_valid(session_id) is False
    artifact.write_bytes(b"mp4")
    assert recap_result_is_valid(session_id) is True


def test_recap_dispatch_claim_uses_bounded_recovery_lease(monkeypatch):
    monkeypatch.setattr("app.config.settings.redis_url", "redis://localhost:6379/0")
    connection = MagicMock()
    connection.set.return_value = True
    queue = MagicMock(connection=connection)
    session_id = uuid4()

    with patch("app.services.job_queue._get_queue", return_value=queue):
        assert isinstance(claim_recap_dispatch(session_id), str)

    kwargs = connection.set.call_args.kwargs
    assert kwargs["nx"] is True
    assert kwargs["ex"] == RECAP_CLAIM_TTL_SECONDS
    assert RECAP_CLAIM_TTL_SECONDS < 3600


def test_no_redis_recap_claim_is_shared_across_processes_and_recovers_stale_claim(
    monkeypatch, tmp_path
):
    from app.config import settings
    from app.services import job_queue, video_gen

    monkeypatch.setattr(settings, "redis_url", "")
    generated_root = tmp_path / "generated"
    monkeypatch.setattr(video_gen, "GENERATED_ROOT", generated_root)
    session_id = uuid4()
    context = multiprocessing.get_context("fork")
    result_queue = context.Queue()
    processes = [
        context.Process(
            target=_claim_recap_in_process,
            args=(str(generated_root), str(session_id), result_queue),
        )
        for _ in range(2)
    ]

    for process in processes:
        process.start()
    for process in processes:
        process.join(timeout=5)
        assert process.exitcode == 0

    claims = [result_queue.get() for _ in processes]
    assert sum(claim is not None for claim in claims) == 1
    claim_token = next(claim for claim in claims if claim is not None)
    job_queue.release_recap_dispatch(session_id, claim_token)
    claim_path = generated_root / str(session_id) / ".recap-dispatch-claim"
    claim_path.parent.mkdir(parents=True, exist_ok=True)
    claim_path.touch()
    old = claim_path.stat().st_mtime - RECAP_CLAIM_TTL_SECONDS - 1
    os.utime(claim_path, (old, old))
    reclaimed_token = job_queue.claim_recap_dispatch(session_id)
    assert isinstance(reclaimed_token, str)
    job_queue.release_recap_dispatch(session_id, reclaimed_token)


def test_scene_worker_skips_side_effect_when_source_was_not_committed(monkeypatch):
    from app.services import job_queue

    fake_db = MagicMock()
    fake_db.get.return_value = None
    monkeypatch.setattr(job_queue, "SessionLocal", lambda: fake_db)
    monkeypatch.setattr(job_queue, "PERSISTENCE_CHECK_ATTEMPTS", 1)

    with patch("app.services.image_gen.generate_scene_images") as generate:
        with pytest.raises(JobSourceNotPersisted, match="scene source was not persisted"):
            job_queue.rq_generate_scene_images(
                str(uuid4()),
                _minimal_scene_dict(),
                None,
            )

    generate.assert_not_called()
    fake_db.close.assert_called_once_with()


def test_recap_worker_raises_when_source_was_not_committed(monkeypatch):
    from app.services import job_queue

    fake_db = MagicMock()
    fake_db.get.return_value = None
    monkeypatch.setattr(job_queue, "SessionLocal", lambda: fake_db)
    monkeypatch.setattr(job_queue, "PERSISTENCE_CHECK_ATTEMPTS", 1)

    with pytest.raises(JobSourceNotPersisted, match="recap source was not persisted"):
        job_queue.rq_generate_session_recap(str(uuid4()), [_minimal_scene_dict()])


def test_worker_entrypoints_reraise_media_failures(monkeypatch):
    from app.services import job_queue
    session_id = str(uuid4())

    monkeypatch.setattr(job_queue, "_wait_for_persisted_scene", lambda *_args: True)
    with patch(
        "app.services.image_gen.generate_scene_images",
        side_effect=RuntimeError("image provider failed"),
    ):
        with pytest.raises(RuntimeError, match="image provider failed"):
            job_queue.rq_generate_scene_images(session_id, _minimal_scene_dict(), None)

    monkeypatch.setattr(job_queue, "_wait_for_persisted_recap", lambda *_args: True)
    with (
        patch(
            "app.services.video_gen.generate_session_recap",
            side_effect=RuntimeError("video provider failed"),
        ),
        patch.object(job_queue, "release_recap_dispatch") as release,
    ):
        with pytest.raises(RuntimeError, match="video provider failed"):
            rq_generate_session_recap(session_id, [_minimal_scene_dict()])
    release.assert_called_once()


def test_recap_worker_records_retry_pending_before_reraising(monkeypatch):
    from app.services import job_queue

    session_id = str(uuid4())
    retry = {
        "retry_pending": True,
        "retry_count": 1,
        "retry_max": 3,
        "retries_left": 2,
        "next_retry_at": "2030-01-01T00:00:00+00:00",
    }
    monkeypatch.setattr(job_queue, "_wait_for_persisted_recap", lambda *_args: True)
    monkeypatch.setattr(job_queue, "current_rq_retry_metadata", lambda: retry)

    with (
        patch(
            "app.services.video_gen.generate_session_recap",
            side_effect=RuntimeError("video provider failed"),
        ),
        patch("app.services.video_gen.get_recap_status", return_value={"status": "stitching"}),
        patch("app.services.video_gen._save_recap_status") as save_status,
        patch.object(job_queue, "release_recap_dispatch"),
    ):
        with pytest.raises(RuntimeError, match="video provider failed"):
            rq_generate_session_recap(session_id, [_minimal_scene_dict()])

    saved_status = save_status.call_args.args[1]
    assert saved_status["status"] == "retry_pending"
    assert saved_status["retry"] == retry


def test_no_redis_recap_lease_can_be_renewed_and_stopped(monkeypatch, tmp_path):
    from app.services import video_gen

    session_id = uuid4()
    monkeypatch.setattr("app.config.settings.redis_url", "")
    monkeypatch.setattr(video_gen, "GENERATED_ROOT", tmp_path / "generated")
    claim_token = claim_recap_dispatch(session_id)
    assert isinstance(claim_token, str)
    claim_path = tmp_path / "generated" / str(session_id) / ".recap-dispatch-claim"
    old = claim_path.stat().st_mtime - 5
    os.utime(claim_path, (old, old))
    assert renew_recap_dispatch(session_id, claim_token) is True
    assert claim_path.stat().st_mtime > old

    monkeypatch.setattr("app.services.job_queue.RECAP_CLAIM_HEARTBEAT_SECONDS", 0.01)
    renew = MagicMock(return_value=True)
    monkeypatch.setattr("app.services.job_queue.renew_recap_dispatch", renew)
    stop = start_recap_dispatch_heartbeat(session_id, claim_token)
    import time

    time.sleep(0.03)
    stop()
    renew.assert_called_with(session_id, claim_token)
    from app.services.job_queue import release_recap_dispatch

    release_recap_dispatch(session_id, claim_token)


def test_no_redis_recap_lease_renewal_rejects_and_cleans_expired_owner(
    monkeypatch, tmp_path
):
    from app.services import video_gen

    session_id = uuid4()
    monkeypatch.setattr("app.config.settings.redis_url", "")
    monkeypatch.setattr(video_gen, "GENERATED_ROOT", tmp_path / "generated")
    claim_token = claim_recap_dispatch(session_id)
    assert isinstance(claim_token, str)
    claim_path = tmp_path / "generated" / str(session_id) / ".recap-dispatch-claim"
    expired = claim_path.stat().st_mtime - RECAP_CLAIM_TTL_SECONDS - 1
    os.utime(claim_path, (expired, expired))

    assert renew_recap_dispatch(session_id, claim_token) is False
    assert not claim_path.exists()


def test_cancel_job_deletes_precommit_rq_job(monkeypatch):
    monkeypatch.setattr("app.config.settings.redis_url", "redis://localhost:6379/0")
    job = MagicMock()
    mock_queue = MagicMock()
    mock_queue.fetch_job.return_value = job

    with patch("app.services.job_queue._get_queue", return_value=mock_queue):
        cancel_job("rq:stable-job")

    mock_queue.fetch_job.assert_called_once_with("stable-job")
    job.delete.assert_called_once_with()


def test_wargame_router_imports_job_queue_helpers():
    """Wargame router should depend on job queue helpers (not raw BackgroundTasks)."""
    from app.routers import wargame as wargame_router

    assert hasattr(wargame_router, "enqueue_scene_images")
    assert hasattr(wargame_router, "enqueue_session_recap")


def test_redis_consumers_share_the_settings_value(monkeypatch):
    """Queue, limiter, and readiness must use the same settings-backed URL."""
    from app.config import settings
    from app.middleware import rate_limit
    from app.routers import health
    from app.services import job_queue

    redis_url = "redis://:from-settings@redis:6379/0"
    monkeypatch.setattr(settings, "redis_url", redis_url)
    monkeypatch.delenv("REDIS_URL", raising=False)

    assert job_queue._redis_url() == redis_url
    assert rate_limit._redis_url() == redis_url
    assert health._configured_redis_url() == redis_url
