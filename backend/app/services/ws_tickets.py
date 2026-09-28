"""Short-lived, single-use WebSocket tickets.

Browsers cannot attach the HttpOnly auth cookie's value to a WebSocket URL,
so sockets used to authenticate with the long-lived JWT in ``?token=``, which
required keeping the JWT in localStorage and leaked it into URLs and logs.
Instead the client asks ``POST /api/auth/ws-ticket`` (cookie or Bearer auth)
for an opaque ticket that:

* expires after ``TICKET_TTL_SECONDS``,
* is bound to one user and to that user's current token_version (so logout
  or a password change also kills outstanding tickets),
* can be redeemed exactly once.

Tickets live in Redis when REDIS_URL is configured (required in production,
so every worker can redeem them) and in process memory otherwise.
"""

from __future__ import annotations

import asyncio
import hashlib
import logging
import secrets
import threading
import time
from dataclasses import dataclass

from app.config import get_redis_url

logger = logging.getLogger(__name__)

TICKET_TTL_SECONDS = 30
_KEY_PREFIX = "ws_ticket:"
_REDIS_TIMEOUT_SECONDS = 1.0

# Atomic GET + DEL so a ticket can only ever be redeemed once.
_REDEEM_SCRIPT = """
local value = redis.call('GET', KEYS[1])
if value then
    redis.call('DEL', KEYS[1])
end
return value
"""

try:
    import redis.asyncio as aioredis
except ImportError:  # pragma: no cover - redis is a prod extra
    aioredis = None  # type: ignore[assignment]


@dataclass(frozen=True)
class TicketClaims:
    user_id: str
    token_version: int


class TicketStoreUnavailable(RuntimeError):
    pass


_memory: dict[str, tuple[float, str]] = {}
_memory_lock = threading.Lock()
_redis_client = None


def _key(ticket: str) -> str:
    # Store only a digest so a Redis dump never contains redeemable tickets.
    return _KEY_PREFIX + hashlib.sha256(ticket.encode("utf-8")).hexdigest()


def _redis():
    global _redis_client
    url = get_redis_url()
    if not url:
        return None
    if aioredis is None:
        raise TicketStoreUnavailable("REDIS_URL is set but the redis package is missing")
    if _redis_client is None:
        _redis_client = aioredis.from_url(
            url,
            decode_responses=True,
            socket_connect_timeout=_REDIS_TIMEOUT_SECONDS,
            socket_timeout=_REDIS_TIMEOUT_SECONDS,
        )
    return _redis_client


def _reset_redis() -> None:
    global _redis_client
    _redis_client = None


def reset_memory_store() -> None:
    with _memory_lock:
        _memory.clear()


async def issue(user_id: str, token_version: int) -> str:
    ticket = secrets.token_urlsafe(32)
    value = f"{user_id}:{int(token_version or 0)}"
    client = _redis()
    if client is None:
        now = time.monotonic()
        with _memory_lock:
            for key, (expires, _) in list(_memory.items()):
                if expires <= now:
                    _memory.pop(key, None)
            _memory[_key(ticket)] = (now + TICKET_TTL_SECONDS, value)
        return ticket
    try:
        await asyncio.wait_for(
            client.set(_key(ticket), value, ex=TICKET_TTL_SECONDS),
            timeout=_REDIS_TIMEOUT_SECONDS,
        )
    except Exception as exc:
        _reset_redis()
        raise TicketStoreUnavailable("WebSocket ticket store unavailable") from exc
    return ticket


async def redeem(ticket: str | None) -> TicketClaims | None:
    """Consume a ticket; returns its claims, or None if unknown/expired/used."""
    if not ticket or len(ticket) > 128:
        return None
    client = _redis()
    if client is None:
        with _memory_lock:
            entry = _memory.pop(_key(ticket), None)
        if entry is None or entry[0] <= time.monotonic():
            return None
        value = entry[1]
    else:
        try:
            value = await asyncio.wait_for(
                client.eval(_REDEEM_SCRIPT, 1, _key(ticket)),
                timeout=_REDIS_TIMEOUT_SECONDS,
            )
        except Exception:
            _reset_redis()
            logger.warning("WebSocket ticket redeem failed", exc_info=True)
            return None
        if not value:
            return None
    user_id, _, version = str(value).rpartition(":")
    try:
        return TicketClaims(user_id=user_id, token_version=int(version))
    except ValueError:
        return None
