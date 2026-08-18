"""Tests for config-gated RQ / BackgroundTasks job dispatch."""

from unittest.mock import MagicMock, patch
from uuid import uuid4

import pytest
from fastapi import BackgroundTasks

from app.schemas.wargame import Scene
from app.services.job_queue import (
    enqueue_job,
    enqueue_scene_images,
    is_queue_enabled,
    rq_generate_scene_images,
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
