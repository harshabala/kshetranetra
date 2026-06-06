"""Public endpoint for receiving frontend log entries."""

import logging

from fastapi import APIRouter, Request

router = APIRouter(prefix="/api/client-logs", tags=["logs"])
logger = logging.getLogger("client")

_VALID_LEVELS = {"debug", "info", "warn", "warning", "error", "critical"}


@router.post("", status_code=204)
async def receive_client_log(request: Request):
    """
    Accept a frontend log entry and write it to the backend log stream.
    Never returns an error — malformed payloads are silently dropped.
    No authentication required.
    """
    try:
        body = await request.json()
        raw_level = str(body.get("level", "info")).lower()
        level = raw_level if raw_level in _VALID_LEVELS else "info"
        module = str(body.get("module", "frontend"))[:64]
        message = str(body.get("message", ""))[:1024]
        data = body.get("data")

        log_fn = getattr(logger, level if level != "warn" else "warning", logger.info)
        log_fn("[client:%s] %s", module, message, extra={"client_data": data})
    except Exception:
        pass  # Never error on log receipt
    return None  # 204