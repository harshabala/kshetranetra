import uuid

from app.models.scenario import Scenario
from app.models.simulation import SimulationRun


def _ws_url(run_id: str, auth_user: dict) -> str:
    import asyncio

    from app.services import ws_tickets

    ticket = asyncio.run(ws_tickets.issue(str(auth_user["user_id"]), 0))
    return f"/ws/annotations/{run_id}?ticket={ticket}"


def _seed_run(db, user_id):
    """Create a scenario + run owned by user_id."""
    scenario_id = uuid.uuid4()
    db.add(
        Scenario(
            id=scenario_id,
            prompt_text="ws test scenario",
            status="complete",
            user_id=user_id,
        )
    )
    db.flush()
    run_id = uuid.uuid4()
    db.add(SimulationRun(id=run_id, scenario_id=scenario_id, run_number=1))
    db.flush()
    return run_id


def test_annotation_ws_connect_and_user_joined(db, auth_user, client_db):
    """Connecting with a valid token receives user_joined."""
    run_id = _seed_run(db, auth_user["user_id"])

    with client_db.websocket_connect(_ws_url(str(run_id), auth_user)) as ws:
        msg = ws.receive_json()
        assert msg["type"] == "user_joined"
        assert msg["count"] >= 1


def test_annotation_ws_add_broadcast(db, auth_user, client_db):
    """Adding an annotation via WebSocket broadcasts to connected clients."""
    run_id = _seed_run(db, auth_user["user_id"])

    with client_db.websocket_connect(_ws_url(str(run_id), auth_user)) as ws:
        ws.receive_json()

        ws.send_json({
            "type": "add_annotation",
            "data": {
                "lat": 28.6,
                "lng": 77.2,
                "title": "WS Test Pin",
                "content": "Created via WebSocket",
                "type": "note",
            },
        })

        msg = ws.receive_json()
        assert msg["type"] == "annotation_added"
        assert msg["annotation"]["title"] == "WS Test Pin"
        assert msg["annotation"]["latitude"] == 28.6
        assert msg["annotation"]["longitude"] == 77.2
        assert "id" in msg["annotation"]


def test_annotation_ws_delete_broadcast(db, auth_user, client_db):
    """Deleting an annotation via WebSocket broadcasts annotation_deleted."""
    run_id = _seed_run(db, auth_user["user_id"])

    with client_db.websocket_connect(_ws_url(str(run_id), auth_user)) as ws:
        ws.receive_json()

        ws.send_json({
            "type": "add_annotation",
            "data": {
                "lat": 10.0,
                "lng": 20.0,
                "title": "To Delete",
                "content": "Will be deleted",
                "type": "warning",
            },
        })

        added_msg = ws.receive_json()
        assert added_msg["type"] == "annotation_added"
        annotation_id = added_msg["annotation"]["id"]

        ws.send_json({
            "type": "delete_annotation",
            "annotation_id": annotation_id,
        })

        deleted_msg = ws.receive_json()
        assert deleted_msg["type"] == "annotation_deleted"
        assert deleted_msg["annotation_id"] == annotation_id