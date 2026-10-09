"""Single-use, short-lived WebSocket tickets replace JWTs in socket URLs."""

import uuid

from app.services import ws_tickets
from tests.conftest import _register_test_user, ws_ticket_for


def test_ticket_endpoint_requires_auth(client):
    client.cookies.clear()
    assert client.post("/api/auth/ws-ticket").status_code == 401


def test_ticket_is_single_use(client):
    user = _register_test_user(client)
    client.cookies.clear()
    ticket = ws_ticket_for(client, user)
    url = f"/ws/simulation/{uuid.uuid4()}?ticket={ticket}"

    with client.websocket_connect(url) as ws:
        first = ws.receive_json()
    assert first["message"] != "Authentication required"  # authenticated (scenario lookup ran)

    with client.websocket_connect(url) as ws:
        second = ws.receive_json()
    assert second["message"] == "Authentication required"


def test_expired_ticket_is_rejected(client, monkeypatch):
    user = _register_test_user(client)
    client.cookies.clear()
    ticket = ws_ticket_for(client, user)
    real_monotonic = ws_tickets.time.monotonic
    monkeypatch.setattr(
        ws_tickets.time, "monotonic", lambda: real_monotonic() + ws_tickets.TICKET_TTL_SECONDS + 1
    )

    with client.websocket_connect(f"/ws/simulation/{uuid.uuid4()}?ticket={ticket}") as ws:
        message = ws.receive_json()
    assert message["message"] == "Authentication required"


def test_jwt_in_socket_url_is_no_longer_accepted(client):
    user = _register_test_user(client)
    client.cookies.clear()
    with client.websocket_connect(f"/ws/alerts?token={user['token']}") as ws:
        message = ws.receive_json()
    assert message["message"] == "Authentication required"


def test_ticket_is_bound_to_its_user(client, db):
    alice = _register_test_user(client)
    client.cookies.clear()
    ticket = ws_ticket_for(client, alice)
    claims = __import__("asyncio").run(ws_tickets.redeem(ticket))
    assert claims is not None and claims.user_id == str(alice["user_id"])
    assert __import__("asyncio").run(ws_tickets.redeem(ticket)) is None
