import uuid

from fastapi.testclient import TestClient

from app.database import get_db
from app.main import app
from app.models.scenario import Scenario
from app.models.simulation import SimulationRun


def _seed_run(db):
    """Create a scenario + run and return the run id."""
    scenario_id = uuid.uuid4()
    db.add(Scenario(id=scenario_id, prompt_text="ws test scenario", status="complete"))
    db.flush()
    run_id = uuid.uuid4()
    db.add(SimulationRun(id=run_id, scenario_id=scenario_id, run_number=1))
    db.flush()
    return run_id


def test_annotation_ws_connect_and_user_joined(db):
    """Test that connecting to the annotation WebSocket returns a user_joined message."""
    run_id = _seed_run(db)
    app.dependency_overrides[get_db] = lambda: db

    client = TestClient(app)
    with client.websocket_connect(f"/ws/annotations/{run_id}") as ws:
        msg = ws.receive_json()
        assert msg["type"] == "user_joined"
        assert msg["count"] >= 1

    app.dependency_overrides.clear()


def test_annotation_ws_add_broadcast(db):
    """Test that adding an annotation via WebSocket broadcasts to connected clients."""
    run_id = _seed_run(db)
    app.dependency_overrides[get_db] = lambda: db

    client = TestClient(app)
    with client.websocket_connect(f"/ws/annotations/{run_id}") as ws:
        # Consume the user_joined message
        ws.receive_json()

        # Send add_annotation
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

        # Should receive annotation_added broadcast
        msg = ws.receive_json()
        assert msg["type"] == "annotation_added"
        assert msg["annotation"]["title"] == "WS Test Pin"
        assert msg["annotation"]["latitude"] == 28.6
        assert msg["annotation"]["longitude"] == 77.2
        assert "id" in msg["annotation"]

    app.dependency_overrides.clear()


def test_annotation_ws_delete_broadcast(db):
    """Test that deleting an annotation via WebSocket broadcasts to connected clients."""
    run_id = _seed_run(db)
    app.dependency_overrides[get_db] = lambda: db

    client = TestClient(app)
    with client.websocket_connect(f"/ws/annotations/{run_id}") as ws:
        # Consume user_joined
        ws.receive_json()

        # First create an annotation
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

        # Now delete it
        ws.send_json({
            "type": "delete_annotation",
            "annotation_id": annotation_id,
        })

        deleted_msg = ws.receive_json()
        assert deleted_msg["type"] == "annotation_deleted"
        assert deleted_msg["annotation_id"] == annotation_id

    app.dependency_overrides.clear()
