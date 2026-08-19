"""Supervised durable recap outbox recovery shared by API and worker runtimes."""

from __future__ import annotations

import logging
import threading

logger = logging.getLogger(__name__)
RECAP_RECOVERY_INTERVAL_SECONDS = 15
_supervisor_lock = threading.Lock()
_supervisor: tuple[threading.Event, threading.Thread] | None = None


def _recap_recovery_loop(stop_event: threading.Event) -> None:
    from app.services.recap_dispatch_ledger import recover_recap_dispatch_reservations

    while not stop_event.is_set():
        try:
            recover_recap_dispatch_reservations()
        except Exception:
            logger.exception("Autonomous recap outbox recovery failed")
        stop_event.wait(RECAP_RECOVERY_INTERVAL_SECONDS)


def start_recap_recovery_supervisor() -> tuple[threading.Event, threading.Thread]:
    """Start at most one recovery supervisor per Python runtime."""
    global _supervisor
    with _supervisor_lock:
        if _supervisor is not None and _supervisor[1].is_alive():
            return _supervisor
        stop_event = threading.Event()
        thread = threading.Thread(
            target=_recap_recovery_loop,
            args=(stop_event,),
            name="recap-outbox-recovery",
            daemon=True,
        )
        _supervisor = (stop_event, thread)
        thread.start()
        return _supervisor


def stop_recap_recovery_supervisor(
    handle: tuple[threading.Event, threading.Thread] | None = None,
) -> None:
    global _supervisor
    with _supervisor_lock:
        active = handle or _supervisor
        if active is None:
            return
        stop_event, thread = active
        stop_event.set()
    thread.join(timeout=2)
    with _supervisor_lock:
        if _supervisor == active:
            _supervisor = None
