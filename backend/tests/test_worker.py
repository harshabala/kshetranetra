"""RQ worker lifecycle checks."""

from types import SimpleNamespace
from unittest.mock import MagicMock


def test_worker_startup_schedules_telemetry_outbox_recovery(monkeypatch):
    """A restarted worker resumes its own recap telemetry outbox non-blockingly."""
    from app import worker
    from app.services import object_storage, wargame_telemetry

    queue = MagicMock()
    rq_worker = MagicMock()
    redis_connection = object()
    monkeypatch.setattr(worker, "get_redis_url", lambda: "redis://configured")
    synchronous_retry = MagicMock()
    monkeypatch.setattr(object_storage, "retry_pending_uploads", synchronous_retry)
    media_recovery = MagicMock()
    monkeypatch.setattr(
        object_storage, "start_pending_upload_recovery", media_recovery, raising=False
    )
    recovery = MagicMock()
    monkeypatch.setattr(wargame_telemetry, "start_telemetry_outbox_recovery", recovery)
    monkeypatch.setattr(worker, "start_recap_recovery_supervisor", MagicMock())
    monkeypatch.setattr(worker, "stop_recap_recovery_supervisor", MagicMock())
    monkeypatch.setitem(
        __import__("sys").modules,
        "redis",
        SimpleNamespace(Redis=SimpleNamespace(from_url=lambda _url: redis_connection)),
    )
    monkeypatch.setitem(
        __import__("sys").modules,
        "rq",
        SimpleNamespace(Queue=lambda *_args, **_kwargs: queue, Worker=lambda *_args, **_kwargs: rq_worker),
    )

    worker.main()

    media_recovery.assert_called_once_with()
    recovery.assert_called_once_with()
    synchronous_retry.assert_not_called()
    rq_worker.work.assert_called_once_with(with_scheduler=True)
