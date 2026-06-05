import uuid

from fastapi.testclient import TestClient

from app.database import get_db
from app.main import app
from app.models.annotation import MapAnnotation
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


def test_create_annotation(db, auth_user):
    run_id = _seed_run(db, auth_user["user_id"])

    client = TestClient(app)
    app.dependency_overrides[get_db] = lambda: db

    response = client.post(
        f"/api/runs/{run_id}/annotations",
        json={
            "lat": 28.6,
            "lng": 77.2,
            "title": "Test Pin",
            "content": "Something notable here",
            "type": "warning",
        },
        headers=auth_user["headers"],
    )
    assert response.status_code == 201
    data = response.json()
    assert data["title"] == "Test Pin"
    assert data["annotation_type"] == "warning"
    assert data["latitude"] == 28.6
    assert data["longitude"] == 77.2

    app.dependency_overrides.clear()


def test_list_annotations(db, auth_user):
    run_id = _seed_run(db, auth_user["user_id"])

    db.add(
        MapAnnotation(
            run_id=run_id, latitude=10.0, longitude=20.0, title="A", content="first"
        )
    )
    db.add(
        MapAnnotation(
            run_id=run_id, latitude=11.0, longitude=21.0, title="B", content="second"
        )
    )
    db.flush()

    client = TestClient(app)
    app.dependency_overrides[get_db] = lambda: db

    response = client.get(
        f"/api/runs/{run_id}/annotations", headers=auth_user["headers"]
    )
    assert response.status_code == 200
    data = response.json()
    assert len(data) == 2
    titles = {a["title"] for a in data}
    assert titles == {"A", "B"}

    app.dependency_overrides.clear()


def test_delete_annotation(db, auth_user):
    run_id = _seed_run(db, auth_user["user_id"])

    annotation = MapAnnotation(
        run_id=run_id, latitude=10.0, longitude=20.0, title="Del", content="to delete"
    )
    db.add(annotation)
    db.flush()
    annotation_id = annotation.id

    client = TestClient(app)
    app.dependency_overrides[get_db] = lambda: db

    response = client.delete(
        f"/api/annotations/{annotation_id}", headers=auth_user["headers"]
    )
    assert response.status_code == 204

    response = client.get(
        f"/api/runs/{run_id}/annotations", headers=auth_user["headers"]
    )
    assert response.status_code == 200
    assert len(response.json()) == 0

    app.dependency_overrides.clear()