import uuid
from datetime import datetime, timezone

from app.models.scenario import Scenario
from app.models.simulation import SimulationEvent, SimulationRun


def test_replay_export_returns_html(db):
    scenario_id = uuid.uuid4()
    run_id = uuid.uuid4()

    scenario = Scenario(
        id=scenario_id,
        prompt_text="India-China border standoff 2026",
        status="complete",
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

    from app.routers.runs import export_run_replay

    response = export_run_replay(run_id, db)

    assert response.media_type == "text/html"
    body = response.body.decode("utf-8")
    assert "<!DOCTYPE html>" in body
    assert "KSHETRANETRA" in body
    assert "India-China border standoff 2026" in body


def test_replay_html_contains_embedded_events(db):
    scenario_id = uuid.uuid4()
    run_id = uuid.uuid4()

    scenario = Scenario(
        id=scenario_id,
        prompt_text="Test scenario",
        status="complete",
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

    from app.routers.runs import export_run_replay

    response = export_run_replay(run_id, db)
    body = response.body.decode("utf-8")

    # The embedded JSON should contain the event data
    assert "Artillery exchange at border" in body
    assert '"event_type": "combat"' in body
    assert "var EVENTS =" in body


def test_replay_empty_run_returns_valid_html(db):
    scenario_id = uuid.uuid4()
    run_id = uuid.uuid4()

    scenario = Scenario(
        id=scenario_id,
        prompt_text="Empty simulation",
        status="complete",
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

    from app.routers.runs import export_run_replay

    response = export_run_replay(run_id, db)
    body = response.body.decode("utf-8")

    assert response.media_type == "text/html"
    assert "<!DOCTYPE html>" in body
    assert "var EVENTS = []" in body
    assert "NO EVENTS RECORDED" in body
