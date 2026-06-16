"""Security audit log helper.

Usage::

    from app.services.audit import record_audit

    record_audit(db, action="auth.login", user_id=str(user.id),
                 detail={"email": user.email}, request=request)

Guarantees:
- Never raises into the caller — a DB failure is logged but swallowed.
- Never stores secrets (the caller is responsible for passing safe metadata).
"""
from __future__ import annotations

import logging
import uuid
from typing import Any

logger = logging.getLogger(__name__)


def _get_ip(request: Any) -> str | None:
    """Extract the real client IP from a FastAPI Request, honouring X-Forwarded-For."""
    if request is None:
        return None
    try:
        xff = request.headers.get("X-Forwarded-For")
        if xff:
            return xff.split(",")[0].strip()
        client = getattr(request, "client", None)
        if client:
            return client.host
    except Exception:
        pass
    return None


def _get_user_agent(request: Any) -> str | None:
    if request is None:
        return None
    try:
        return request.headers.get("User-Agent")
    except Exception:
        return None


def record_audit(
    db: Any,
    *,
    action: str,
    user_id: str | uuid.UUID | None = None,
    detail: dict | None = None,
    request: Any = None,
) -> None:
    """Write a single audit log row.

    This function MUST NOT raise — auditing failures must never disrupt
    the primary request flow.
    """
    try:
        if db is None:
            raise ValueError("db session is None")

        from app.models.audit_log import AuditLog

        uid: uuid.UUID | None = None
        if user_id is not None:
            uid = uuid.UUID(str(user_id)) if not isinstance(user_id, uuid.UUID) else user_id

        row = AuditLog(
            user_id=uid,
            action=action,
            detail=detail,
            ip=_get_ip(request),
            user_agent=_get_user_agent(request),
        )
        db.add(row)
        db.commit()
    except Exception:
        logger.exception(
            "audit: failed to write row for action=%r user_id=%r — ignoring",
            action,
            user_id,
        )
