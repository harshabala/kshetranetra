"""Least-privilege deploy smoke account support.

The deploy workflow logs in as a dedicated account with role ``smoke`` and
exercises only ``/api/auth/me`` plus the deterministic recap-dispatch flow.
That role is refused everywhere else, never touches an LLM, and its recap
always uses the zero-cost mock video provider.
"""

from __future__ import annotations

import re
from uuid import UUID

SMOKE_ROLE = "smoke"
SMOKE_PLAYER_SIDE = "SMK"

# (method, path regex) pairs a smoke-role token may call.
_SMOKE_ALLOWED: tuple[tuple[str, re.Pattern[str]], ...] = (
    ("GET", re.compile(r"^/api/auth/me$")),
    ("POST", re.compile(r"^/api/wargame/smoke/recap-dispatch$")),
    ("GET", re.compile(r"^/api/wargame/[0-9a-fA-F-]{36}/recap/status$")),
    ("GET", re.compile(r"^/api/wargame/[0-9a-fA-F-]{36}/recap/video$")),
)


def smoke_role_may_call(method: str, path: str) -> bool:
    method = method.upper()
    return any(method == m and pattern.match(path) for m, pattern in _SMOKE_ALLOWED)


def is_deploy_smoke_session(session_id: UUID) -> bool:
    """True for the fixture session owned by a smoke-role account."""
    from app.database import SessionLocal
    from app.models.game_session import GameSession
    from app.models.user import User

    db = SessionLocal()
    try:
        row = (
            db.query(GameSession.player_side, User.role)
            .join(User, User.id == GameSession.user_id)
            .filter(GameSession.id == session_id)
            .first()
        )
        return bool(row and row[0] == SMOKE_PLAYER_SIDE and row[1] == SMOKE_ROLE)
    except Exception:
        return False
    finally:
        db.close()
