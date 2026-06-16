import asyncio
import json
from typing import Set

from fastapi import WebSocket


class AlertBroadcaster:
    def __init__(self):
        self._connections: Set[WebSocket] = set()
        self._lock = asyncio.Lock()

    async def connect(self, ws: WebSocket):
        await ws.accept()
        await self.register(ws)

    async def register(self, ws: WebSocket):
        """Track an already-accepted WebSocket connection."""
        async with self._lock:
            self._connections.add(ws)

    async def disconnect(self, ws: WebSocket):
        async with self._lock:
            self._connections.discard(ws)

    async def broadcast(self, message: dict):
        async with self._lock:
            dead = set()
            for ws in self._connections:
                try:
                    await ws.send_text(json.dumps(message))
                except Exception:
                    dead.add(ws)
            self._connections -= dead


alert_broadcaster = AlertBroadcaster()