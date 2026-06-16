import uuid
from datetime import datetime, timezone

from app.models.scenario import Scenario
from app.models.simulation import SimulationEvent, SimulationRun


def test_replay_export_returns_html(db, auth_user, client_db):
    scenario_id = uuid.uuid4()
    run_id = uuid.uuid4()

    scenario = Scenario(
        id=scenario_id,
        prompt_text="India-China border standoff 2026",
        status="complete",
        user_id=auth_user["user_id"],
        time_resolution="day",
        world_state_snapshot={
            "actors": [
                {"country": {"iso_code": "IND", "name": "India"}, "role": "defender"},
                {"country": {"iso_code": "CHN", "name": "China"}, "role": "aggressor"},
            ],
            "relationships": [],
            "geography": {},
        },
    )
    db.add(scenario)

    run = SimulationRun(
        id=run_id,
        scenario_id=scenario_id,
        run_number=1,
        total_steps=2,
        started_at=datetime.now(timezone.utc),
    )
    db.add(run)
    db.flush()

    ev1 = SimulationEvent(
        id=uuid.uuid4(),
        run_id=run_id,
        step_number=1,
        event_type="movement",
        description="PLA mobilizes forces near LAC",
        sim_time="Day 1",
        data={"actors": ["CHN"]},
        created_at=datetime.now(timezone.utc),
    )
    ev2 = SimulationEvent(
        id=uuid.uuid4(),
        run_id=run_id,
        step_number=2,
        event_type="diplomatic",
        description="India issues formal protest",
        sim_time="Day 2",
        data={"actors": ["IND"]},
        created_at=datetime.now(timezone.utc),
    )
    db.add_all([ev1, ev2])
    db.flush()

    response = client_db.get(
        f"/api/runs/{run_id}/replay", headers=auth_user["headers"]
    )

    assert response.status_code == 200
    assert response.headers["content-type"].startswith("text/html")
    body = response.text
    assert "<!DOCTYPE html>" in body
    assert "KSHETRANETRA" in body
    assert "India-China border standoff 2026" in body


def test_replay_html_contains_embedded_events(db, auth_user, client_db):
    scenario_id = uuid.uuid4()
    run_id = uuid.uuid4()

    scenario = Scenario(
        id=scenario_id,
        prompt_text="Test scenario",
        status="complete",
        user_id=auth_user["user_id"],
        time_resolution="hour",
        world_state_snapshot={},
    )
    db.add(scenario)

    run = SimulationRun(
        id=run_id,
        scenario_id=scenario_id,
        run_number=1,
        total_steps=1,
        started_at=datetime.now(timezone.utc),
    )
    db.add(run)
    db.flush()

    ev = SimulationEvent(
        id=uuid.uuid4(),
        run_id=run_id,
        step_number=1,
        event_type="combat",
        description="Artillery exchange at border",
        sim_time="Hour 6",
        data={"actors": ["IND", "CHN"]},
        created_at=datetime.now(timezone.utc),
    )
    db.add(ev)
    db.flush()

    response = client_db.get(
        f"/api/runs/{run_id}/replay", headers=auth_user["headers"]
    )
    body = response.text

    assert "Artillery exchange at border" in body
    assert '"event_type": "combat"' in body
    assert "var EVENTS =" in body


def test_replay_empty_run_returns_valid_html(db, auth_user, client_db):
    scenario_id = uuid.uuid4()
    run_id = uuid.uuid4()

    scenario = Scenario(
        id=scenario_id,
        prompt_text="Empty simulation",
        status="complete",
        user_id=auth_user["user_id"],
        time_resolution="day",
        world_state_snapshot={},
    )
    db.add(scenario)

    run = SimulationRun(
        id=run_id,
        scenario_id=scenario_id,
        run_number=1,
        total_steps=0,
        started_at=datetime.now(timezone.utc),
    )
    db.add(run)
    db.flush()

    response = client_db.get(
        f"/api/runs/{run_id}/replay", headers=auth_user["headers"]
    )
    body = response.text

    assert response.headers["content-type"].startswith("text/html")
    assert "<!DOCTYPE html>" in body
    assert "var EVENTS = []" in body
    assert "NO EVENTS RECORDED" in body