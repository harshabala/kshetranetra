import uuid
from datetime import datetime, timezone

from app.models.scenario import Scenario
from app.models.simulation import SimulationEvent, SimulationRun
from app.routers.analytics import analytics_overview


def test_overview_empty_db(db):
    result = analytics_overview(db=db)
    assert result["total_scenarios"] == 0
    assert result["total_runs"] == 0
    assert result["total_events"] == 0
    assert result["completed_runs"] == 0
    assert result["avg_events_per_run"] == 0.0
    assert result["event_type_breakdown"] == {}
    assert result["country_involvement"] == []
    assert result["runs_by_status"] == {"completed": 0, "running": 0, "failed": 0}
    assert result["recent_scenarios"] == []


def test_overview_returns_expected_shape(db):
    # Create scenarios
    s1 = Scenario(
        id=uuid.uuid4(),
        prompt_text="India vs China border clash",
        status="complete",
        world_state_snapshot={
            "actors": [
                {"country": {"iso_code": "IND", "name": "India", "gdp_usd": 0, "defense_budget_usd": 0, "population": 0}, "role": "attacker"},
                {"country": {"iso_code": "CHN", "name": "China", "gdp_usd": 0, "defense_budget_usd": 0, "population": 0}, "role": "defender"},
            ]
        },
    )
    s2 = Scenario(
        id=uuid.uuid4(),
        prompt_text="NATO Russia escalation",
        status="draft",
    )
    db.add_all([s1, s2])
    db.flush()

    # Create runs
    run1 = SimulationRun(
        id=uuid.uuid4(),
        scenario_id=s1.id,
        run_number=1,
        completed_at=datetime.now(timezone.utc),
    )
    run2 = SimulationRun(
        id=uuid.uuid4(),
        scenario_id=s1.id,
        run_number=2,
    )
    db.add_all([run1, run2])
    db.flush()

    # Create events
    events = [
        SimulationEvent(
            id=uuid.uuid4(),
            run_id=run1.id,
            step_number=1,
            event_type="military",
            description="Strike launched",
            sim_time="Day 1",
        ),
        SimulationEvent(
            id=uuid.uuid4(),
            run_id=run1.id,
            step_number=2,
            event_type="diplomatic",
            description="Ceasefire talks",
            sim_time="Day 2",
        ),
        SimulationEvent(
            id=uuid.uuid4(),
            run_id=run2.id,
            step_number=1,
            event_type="military",
            description="Troops mobilized",
            sim_time="Day 1",
        ),
    ]
    db.add_all(events)
    db.flush()

    result = analytics_overview(db=db)

    assert result["total_scenarios"] == 2
    assert result["total_runs"] == 2
    assert result["total_events"] == 3
    assert result["completed_runs"] == 1
    assert result["avg_events_per_run"] == 1.5
    assert result["event_type_breakdown"]["military"] == 2
    assert result["event_type_breakdown"]["diplomatic"] == 1
    assert result["runs_by_status"]["completed"] == 1
    assert result["runs_by_status"]["running"] == 1

    # Country involvement from world_state_snapshot
    countries = {c["country"]: c["count"] for c in result["country_involvement"]}
    assert countries.get("IND") == 1
    assert countries.get("CHN") == 1

    # Recent scenarios
    assert len(result["recent_scenarios"]) == 2
    assert all("id" in s for s in result["recent_scenarios"])
    assert all("prompt_text" in s for s in result["recent_scenarios"])
    assert all("status" in s for s in result["recent_scenarios"])
