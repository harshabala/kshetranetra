import uuid

from fastapi.testclient import TestClient

from app.database import get_db
from app.main import app
from app.models.drawing import MapDrawing
from app.models.scenario import Scenario
from app.models.simulation import SimulationRun


def _seed_run(db, user_id):
    """Create a scenario + run and return the run id."""
    scenario_id = uuid.uuid4()
    db.add(
        Scenario(
            id=scenario_id,
            prompt_text="test scenario",
            status="complete",
            user_id=user_id,
        )
    )
    db.flush()
    run_id = uuid.uuid4()
    db.add(SimulationRun(id=run_id, scenario_id=scenario_id, run_number=1))
    db.flush()
    return run_id


def test_create_drawing(db, auth_user):
    run_id = _seed_run(db, auth_user["user_id"])

    client = TestClient(app)
    app.dependency_overrides[get_db] = lambda: db

    response = client.post(
        f"/api/runs/{run_id}/drawings",
        json={
            "drawing_type": "polygon",
            "coordinates": [[28.6, 77.2], [28.7, 77.3], [28.5, 77.4]],
            "label": "Test Zone",
            "color": "#ff4d6d",
        },
        headers=auth_user["headers"],
    )
    assert response.status_code == 201
    data = response.json()
    assert data["drawing_type"] == "polygon"
    assert data["label"] == "Test Zone"
    assert data["color"] == "#ff4d6d"
    assert len(data["coordinates"]) == 3

    app.dependency_overrides.clear()


def test_create_drawing_invalid_type(db, auth_user):
    run_id = _seed_run(db, auth_user["user_id"])

    client = TestClient(app)
    app.dependency_overrides[get_db] = lambda: db

    response = client.post(
        f"/api/runs/{run_id}/drawings",
        json={
            "drawing_type": "star",
            "coordinates": [[28.6, 77.2]],
        },
        headers=auth_user["headers"],
    )
    assert response.status_code == 422

    app.dependency_overrides.clear()


def test_list_drawings(db, auth_user):
    run_id = _seed_run(db, auth_user["user_id"])

    db.add(
        MapDrawing(
            run_id=run_id,
            drawing_type="polyline",
            coordinates=[[10.0, 20.0], [11.0, 21.0]],
            label="Route A",
        )
    )
    db.add(
        MapDrawing(
            run_id=run_id,
            drawing_type="circle",
            coordinates={"center": [10.0, 20.0], "radius": 5000},
            label="Zone B",
        )
    )
    db.flush()

    client = TestClient(app)
    app.dependency_overrides[get_db] = lambda: db

    response = client.get(
        f"/api/runs/{run_id}/drawings", headers=auth_user["headers"]
    )
    assert response.status_code == 200
    data = response.json()
    assert len(data) == 2
    labels = {d["label"] for d in data}
    assert labels == {"Route A", "Zone B"}

    app.dependency_overrides.clear()


def test_delete_drawing(db, auth_user):
    run_id = _seed_run(db, auth_user["user_id"])

    drawing = MapDrawing(
        run_id=run_id,
        drawing_type="rectangle",
        coordinates=[[28.5, 77.1], [28.7, 77.3]],
        label="Delete Me",
    )
    db.add(drawing)
    db.flush()
    drawing_id = drawing.id

    client = TestClient(app)
    app.dependency_overrides[get_db] = lambda: db

    response = client.delete(
        f"/api/drawings/{drawing_id}", headers=auth_user["headers"]
    )
    assert response.status_code == 204

    response = client.get(
        f"/api/runs/{run_id}/drawings", headers=auth_user["headers"]
    )
    assert response.status_code == 200
    assert len(response.json()) == 0

    app.dependency_overrides.clear()


def test_delete_drawing_not_found(db, auth_user):
    client = TestClient(app)
    app.dependency_overrides[get_db] = lambda: db

    response = client.delete(
        f"/api/drawings/{uuid.uuid4()}", headers=auth_user["headers"]
    )
    assert response.status_code == 404

    app.dependency_overrides.clear()


def test_create_drawing_run_not_found(db, auth_user):
    client = TestClient(app)
    app.dependency_overrides[get_db] = lambda: db

    response = client.post(
        f"/api/runs/{uuid.uuid4()}/drawings",
        json={
            "drawing_type": "polygon",
            "coordinates": [[28.6, 77.2], [28.7, 77.3], [28.5, 77.4]],
        },
        headers=auth_user["headers"],
    )
    assert response.status_code == 404

    app.dependency_overrides.clear()