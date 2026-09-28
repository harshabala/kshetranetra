"""Shared WebSocket authentication: single-use tickets only."""

from __future__ import annotations

from fastapi import WebSocket
from sqlalchemy.orm import Session

from app.models.user import User
from app.services import ws_tickets


async def authenticate_websocket(websocket: WebSocket, db: Session) -> User | None:
    """Redeem ``?ticket=`` and return the user, or close the socket (4001).

    Long-lived JWTs are no longer accepted in the URL.
    """
    claims = await ws_tickets.redeem(websocket.query_params.get("ticket"))
    if claims is None:
        await websocket.send_json(
            {"type": "error", "message": "Authentication required", "error_kind": "auth"}
        )
        await websocket.close(code=4001)
        return None

    user = db.query(User).filter(User.id == claims.user_id).first()
    if (
        user is None
        or not user.is_active
        or int(user.token_version or 0) != claims.token_version
    ):
        await websocket.send_json(
            {"type": "error", "message": "User not found or inactive", "error_kind": "auth"}
        )
        await websocket.close(code=4001)
        return None
    return user
