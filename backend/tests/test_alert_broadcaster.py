"""Cross-process and local-fallback alert broadcaster tests."""

import asyncio
from uuid import uuid4
from unittest.mock import AsyncMock, MagicMock, patch
from pathlib import Path

import pytest

from app.services.alert_broadcaster import AlertBroadcaster


class FakeWebSocket:
    def __init__(self):
        self.send_text = AsyncMock()


@pytest.mark.asyncio
async def test_broadcast_publishes_to_redis_and_sends_local_connections():
    broadcaster = AlertBroadcaster()
    websocket = FakeWebSocket()
    user_id = str(uuid4())
    redis_client = MagicMock()
    redis_client.pubsub.return_value.subscribe = AsyncMock()
    redis_client.pubsub.return_value.unsubscribe = AsyncMock()
    redis_client.pubsub.return_value.get_message = AsyncMock(return_value=None)
    redis_client.publish = AsyncMock()

    with patch("app.services.alert_broadcaster.get_redis_url", return_value="redis://redis:6379/0"):
        with patch("app.services.alert_broadcaster._create_async_redis", return_value=redis_client):
            await broadcaster.register(websocket, user_id)
            await broadcaster.broadcast({"type": "alert", "user_id": user_id})
            await broadcaster.disconnect(websocket)

    websocket.send_text.assert_awaited_once()
    redis_client.publish.assert_awaited_once()
    redis_client.pubsub.return_value.unsubscribe.assert_awaited_once()


@pytest.mark.asyncio
async def test_broadcast_uses_local_fallback_when_redis_is_unavailable():
    broadcaster = AlertBroadcaster()
    websocket = FakeWebSocket()
    user_id = str(uuid4())

    with patch("app.services.alert_broadcaster.get_redis_url", return_value="redis://redis:6379/0"):
        with patch(
            "app.services.alert_broadcaster._create_async_redis",
            side_effect=ConnectionError("redis offline"),
        ):
            await broadcaster.register(websocket, user_id)
            await broadcaster.broadcast({"type": "alert"})
            await broadcaster.disconnect(websocket)

    websocket.send_text.assert_awaited_once()


@pytest.mark.asyncio
async def test_remote_redis_alert_reaches_local_websocket_and_cleanup_unsubscribes():
    broadcaster = AlertBroadcaster()
    websocket = FakeWebSocket()
    user_id = str(uuid4())
    pubsub = MagicMock()
    pubsub.subscribe = AsyncMock()
    pubsub.unsubscribe = AsyncMock()

    delivered = False

    async def get_message(**_kwargs):
        nonlocal delivered
        if not delivered:
            delivered = True
            return {"data": '{"origin":"other-api","message":{"type":"remote"}}'}
        await asyncio.sleep(0.05)
        return None

    pubsub.get_message = AsyncMock(side_effect=get_message)
    redis_client = MagicMock(pubsub=MagicMock(return_value=pubsub))

    with patch("app.services.alert_broadcaster.get_redis_url", return_value="redis://redis:6379/0"):
        with patch("app.services.alert_broadcaster._create_async_redis", return_value=redis_client):
            await broadcaster.register(websocket, user_id)
            await asyncio.sleep(0.1)
            await broadcaster.disconnect(websocket)

    websocket.send_text.assert_awaited_once()
    assert '"remote"' in websocket.send_text.await_args.args[0]
    pubsub.unsubscribe.assert_awaited_once()


@pytest.mark.asyncio
async def test_recap_ready_is_delivered_only_to_authenticated_owner():
    broadcaster = AlertBroadcaster()
    owner = FakeWebSocket()
    other = FakeWebSocket()
    owner_id = str(uuid4())
    other_id = str(uuid4())

    await broadcaster.register(owner, owner_id)
    await broadcaster.register(other, other_id)
    await broadcaster.broadcast({"type": "recap_ready", "user_id": owner_id})
    await broadcaster.disconnect(owner)
    await broadcaster.disconnect(other)

    owner.send_text.assert_awaited_once()
    other.send_text.assert_not_awaited()


@pytest.mark.asyncio
async def test_recap_ready_without_identity_is_dropped():
    broadcaster = AlertBroadcaster()
    websocket = FakeWebSocket()
    await broadcaster.register(websocket, str(uuid4()))
    await broadcaster.broadcast({"type": "recap_ready"})
    await broadcaster.disconnect(websocket)
    websocket.send_text.assert_not_awaited()


@pytest.mark.asyncio
@pytest.mark.parametrize("event_type", ["wargame_complete", "simulation_complete"])
async def test_completion_events_are_delivered_only_to_owner(event_type):
    broadcaster = AlertBroadcaster()
    owner = FakeWebSocket()
    other = FakeWebSocket()
    owner_id = str(uuid4())
    other_id = str(uuid4())

    await broadcaster.register(owner, owner_id)
    await broadcaster.register(other, other_id)
    await broadcaster.broadcast({"type": event_type, "user_id": owner_id})
    await broadcaster.disconnect(owner)
    await broadcaster.disconnect(other)

    owner.send_text.assert_awaited_once()
    other.send_text.assert_not_awaited()


@pytest.mark.asyncio
@pytest.mark.parametrize("event_type", ["wargame_complete", "simulation_complete"])
async def test_completion_events_without_owner_are_dropped(event_type):
    broadcaster = AlertBroadcaster()
    websocket = FakeWebSocket()
    await broadcaster.register(websocket, str(uuid4()))
    await broadcaster.broadcast({"type": event_type})
    await broadcaster.disconnect(websocket)

    websocket.send_text.assert_not_awaited()


def test_completion_websocket_producers_forward_authenticated_identity():
    root = Path(__file__).resolve().parents[1] / "app" / "ws"
    wargame = (root / "wargame_ws.py").read_text()
    simulation = (root / "simulation_ws.py").read_text()

    assert '"type": "wargame_complete"' in wargame
    assert '"user_id": connected_user_id' in wargame
    assert simulation.count('"type": "simulation_complete"') == 2
    assert simulation.count('"user_id": connected_user_id') >= 2
