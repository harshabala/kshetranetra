"""Cross-user access (IDOR) regression tests for run/scenario-scoped resources."""

import uuid

import pytest

from app.models.annotation import MapAnnotation
from app.models.drawing import MapDrawing
from app.models.scenario import Scenario
from app.models.simulation import SimulationRun
from app.models.template import ScenarioTemplate
from tests.conftest import _register_test_user


@pytest.fixture
def owner_and_intruder(client_db, db, auth_user):
    intruder = _register_test_user(client_db)
    scenario = Scenario(
        prompt_text="Owner's private scenario",
        status="ready",
        user_id=auth_user["user_id"],
    )
    db.add(scenario)
    db.flush()
    run = SimulationRun(scenario_id=scenario.id, run_number=1)
    db.add(run)
    db.flush()
    annotation = MapAnnotation(
        run_id=run.id, latitude=1.0, longitude=2.0, title="secret", content="plan"
    )
    drawing = MapDrawing(
        run_id=run.id, drawing_type="polygon", coordinates=[[0, 0], [1, 1], [1, 0]]
    )
    db.add_all([annotation, drawing])
    db.commit()
    return {
        "owner": auth_user,
        "intruder": intruder,
        "scenario": scenario,
        "run": run,
        "annotation": annotation,
        "drawing": drawing,
    }


def test_run_scoped_resources_reject_other_users(client_db, owner_and_intruder):
    ctx = owner_and_intruder
    headers = ctx["intruder"]["headers"]
    run_id = ctx["run"].id

    denied = [
        client_db.get(f"/api/runs/{run_id}/annotations", headers=headers),
        client_db.post(
            f"/api/runs/{run_id}/annotations",
            json={"lat": 0, "lng": 0, "title": "x", "content": "y"},
            headers=headers,
        ),
        client_db.delete(f"/api/annotations/{ctx['annotation'].id}", headers=headers),
        client_db.get(f"/api/runs/{run_id}/drawings", headers=headers),
        client_db.post(
            f"/api/runs/{run_id}/drawings",
            json={"drawing_type": "polygon", "coordinates": [[0, 0], [1, 1], [1, 0]]},
            headers=headers,
        ),
        client_db.delete(f"/api/drawings/{ctx['drawing'].id}", headers=headers),
        client_db.get(f"/api/runs/{run_id}/layers", headers=headers),
        client_db.get(f"/api/runs/{run_id}/layers/1", headers=headers),
        client_db.get(f"/api/scenarios/{ctx['scenario'].id}/history", headers=headers),
    ]
    assert [r.status_code for r in denied] == [403] * len(denied)


def test_run_scoped_resources_still_work_for_owner(client_db, owner_and_intruder):
    ctx = owner_and_intruder
    headers = ctx["owner"]["headers"]
    run_id = ctx["run"].id

    assert client_db.get(f"/api/runs/{run_id}/annotations", headers=headers).status_code == 200
    assert client_db.get(f"/api/runs/{run_id}/drawings", headers=headers).status_code == 200
    assert client_db.get(f"/api/runs/{run_id}/layers", headers=headers).status_code == 200
    assert (
        client_db.get(f"/api/scenarios/{ctx['scenario'].id}/history", headers=headers).status_code
        == 200
    )
    assert (
        client_db.delete(f"/api/annotations/{ctx['annotation'].id}", headers=headers).status_code
        == 204
    )


def test_templates_are_private_to_their_author(client_db, db, owner_and_intruder):
    owner_headers = owner_and_intruder["owner"]["headers"]
    intruder_headers = owner_and_intruder["intruder"]["headers"]

    created = client_db.post(
        "/api/templates",
        json={"name": "Private", "prompt_text": "Owner-only scenario prompt"},
        headers=owner_headers,
    )
    assert created.status_code == 201, created.text
    template_id = created.json()["id"]

    listed = client_db.get("/api/templates", headers=intruder_headers).json()
    assert all(item["id"] != template_id for item in listed)
    assert client_db.get(f"/api/templates/{template_id}", headers=intruder_headers).status_code == 404
    assert (
        client_db.post(f"/api/templates/{template_id}/use", headers=intruder_headers).status_code
        == 404
    )
    assert client_db.delete(f"/api/templates/{template_id}", headers=intruder_headers).status_code == 404
    assert db.get(ScenarioTemplate, uuid.UUID(template_id)) is not None


def test_using_a_template_creates_a_scenario_owned_by_the_caller(client_db, db, owner_and_intruder):
    owner = owner_and_intruder["owner"]
    created = client_db.post(
        "/api/templates",
        json={"name": "Mine", "prompt_text": "Border crisis"},
        headers=owner["headers"],
    )
    used = client_db.post(f"/api/templates/{created.json()['id']}/use", headers=owner["headers"])
    assert used.status_code == 200
    scenario = db.get(Scenario, uuid.UUID(used.json()["id"]))
    assert scenario.user_id == owner["user_id"]
    assert (
        client_db.get(f"/api/scenarios/{scenario.id}", headers=owner["headers"]).status_code == 200
    )


def test_legacy_shared_template_cannot_be_deleted_by_non_admin(client_db, db, owner_and_intruder):
    legacy = ScenarioTemplate(name="Legacy", prompt_text="shared", tags=[])
    db.add(legacy)
    db.commit()
    resp = client_db.delete(
        f"/api/templates/{legacy.id}", headers=owner_and_intruder["intruder"]["headers"]
    )
    assert resp.status_code == 403


def test_template_input_is_bounded(client_db, owner_and_intruder):
    resp = client_db.post(
        "/api/templates",
        json={"name": "x" * 201, "prompt_text": "p"},
        headers=owner_and_intruder["owner"]["headers"],
    )
    assert resp.status_code == 422


def test_simulation_socket_rejects_ownerless_scenario(client_db, db, owner_and_intruder):
    orphan = Scenario(prompt_text="ownerless", status="ready", user_id=None)
    db.add(orphan)
    db.commit()
    from tests.conftest import ws_ticket_for

    ticket = ws_ticket_for(client_db, owner_and_intruder["intruder"])

    with client_db.websocket_connect(f"/ws/simulation/{orphan.id}?ticket={ticket}") as ws:
        message = ws.receive_json()

    assert message == {"type": "error", "message": "Not authorized"}
