"""Process-local alerts with Redis Pub/Sub fan-out when configured."""

from __future__ import annotations

import asyncio
import inspect
import json
import logging
from contextlib import suppress
from uuid import uuid4

from fastapi import WebSocket

from app.config import get_redis_url

logger = logging.getLogger(__name__)
ALERT_CHANNEL = "kshetranetra:alerts"
OWNER_SCOPED_EVENT_TYPES = frozenset(
    {"recap_ready", "wargame_complete", "simulation_complete"}
)


def _create_async_redis(url: str):
    from redis import asyncio as redis_asyncio

    return redis_asyncio.from_url(url, decode_responses=True)


async def _close_resource(resource, method: str) -> None:
    if resource is None:
        return
    result = getattr(resource, method, None)
    if result is None:
        return
    value = result()
    if inspect.isawaitable(value):
        await value


class AlertBroadcaster:
    def __init__(self):
        self._connections: dict[WebSocket, str] = {}
        self._lock = asyncio.Lock()
        self._instance_id = str(uuid4())
        self._redis_client = None
        self._redis_pubsub = None
        self._redis_task: asyncio.Task | None = None

    async def connect(self, ws: WebSocket, user_id: str):
        await ws.accept()
        await self.register(ws, user_id)

    async def register(self, ws: WebSocket, user_id: str):
        """Track an already-authenticated WebSocket connection."""
        if not user_id:
            raise ValueError("Authenticated user identity is required")
        async with self._lock:
            self._connections[ws] = str(user_id)
            should_start = len(self._connections) == 1
        if should_start:
            await self._start_redis_listener()

    async def disconnect(self, ws: WebSocket):
        async with self._lock:
            self._connections.pop(ws, None)
            should_stop = not self._connections
        if should_stop:
            await self._stop_redis_listener()

    async def _start_redis_listener(self) -> None:
        if self._redis_task is not None or not get_redis_url():
            return
        client = None
        pubsub = None
        try:
            client = _create_async_redis(get_redis_url())
            pubsub = client.pubsub()
            await pubsub.subscribe(ALERT_CHANNEL)
            self._redis_client = client
            self._redis_pubsub = pubsub
            self._redis_task = asyncio.create_task(self._listen_for_alerts(pubsub))
        except Exception:
            logger.warning("Redis alert Pub/Sub unavailable; using local broadcast", exc_info=True)
            await _close_resource(pubsub, "close")
            await _close_resource(client, "aclose")
            self._redis_client = None
            self._redis_pubsub = None

    async def _stop_redis_listener(self) -> None:
        task, pubsub, client = self._redis_task, self._redis_pubsub, self._redis_client
        self._redis_task = None
        self._redis_pubsub = None
        self._redis_client = None
        if task is not None:
            task.cancel()
            with suppress(asyncio.CancelledError):
                await task
        await _close_resource(pubsub, "unsubscribe")
        await _close_resource(pubsub, "close")
        await _close_resource(client, "aclose")

    async def _listen_for_alerts(self, pubsub) -> None:
        while True:
            message = await pubsub.get_message(
                ignore_subscribe_messages=True,
                timeout=1.0,
            )
            if not message:
                await asyncio.sleep(0.05)
                continue
            try:
                payload = message.get("data")
                if isinstance(payload, bytes):
                    payload = payload.decode("utf-8")
                envelope = json.loads(payload)
                if envelope.get("origin") != self._instance_id:
                    await self._send_local(envelope["message"])
            except (TypeError, KeyError, json.JSONDecodeError):
                logger.warning("Ignoring malformed Redis alert message")

    async def _send_local(self, message: dict) -> None:
        target_user_id = message.get("user_id")
        if message.get("type") in OWNER_SCOPED_EVENT_TYPES and not target_user_id:
            logger.warning(
                "Dropping owner-scoped event without user_id type=%s",
                message.get("type"),
            )
            return
        async with self._lock:
            dead = set()
            for ws, user_id in self._connections.items():
                if target_user_id is not None and user_id != str(target_user_id):
                    continue
                try:
                    await ws.send_text(json.dumps(message))
                except Exception:
                    dead.add(ws)
            for ws in dead:
                self._connections.pop(ws, None)

    async def broadcast(self, message: dict):
        # Local delivery is immediate and remains the safe fallback when Redis
        # is absent or temporarily unavailable.
        await self._send_local(message)
        client = self._redis_client
        if client is None:
            return
        try:
            await client.publish(
                ALERT_CHANNEL,
                json.dumps({"origin": self._instance_id, "message": message}),
            )
        except Exception:
            logger.warning("Redis alert publish failed; local delivery completed", exc_info=True)


alert_broadcaster = AlertBroadcaster()
