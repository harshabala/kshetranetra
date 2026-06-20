import uuid

from app.models.changelog import ScenarioChangeLog
from app.models.scenario import Scenario
from app.services.changelog import get_scenario_history, record_change


def _create_scenario(db) -> Scenario:
    scenario = Scenario(prompt_text="Test scenario", status="draft")
    db.add(scenario)
    db.flush()
    return scenario


def test_record_change(db):
    scenario = _create_scenario(db)
    entry = record_change(db, scenario.id, "created", "Scenario created")
    assert entry is not None
    assert entry.change_type == "created"
    assert entry.description == "Scenario created"
    assert entry.scenario_id == scenario.id


def test_record_change_with_metadata(db):
    scenario = _create_scenario(db)
    entry = record_change(db, scenario.id, "cloned", "Cloned from X", {"source": "abc"})
    assert entry is not None
    assert entry.metadata_ == {"source": "abc"}


def test_get_scenario_history_ordered_newest_first(db):
    scenario = _create_scenario(db)
    record_change(db, scenario.id, "created", "First")
    db.flush()
    record_change(db, scenario.id, "simulation_started", "Second")
    db.flush()
    record_change(db, scenario.id, "simulation_completed", "Third")
    db.flush()

    history = get_scenario_history(db, scenario.id)
    assert len(history) == 3
    assert history[0].change_type == "simulation_completed"
    assert history[1].change_type == "simulation_started"
    assert history[2].change_type == "created"


def test_get_scenario_history_respects_limit(db):
    scenario = _create_scenario(db)
    for i in range(5):
        record_change(db, scenario.id, "created", f"Entry {i}")
        db.flush()

    history = get_scenario_history(db, scenario.id, limit=3)
    assert len(history) == 3


def test_history_endpoint(db):
    """Test the changelog model can be queried directly."""
    scenario = _create_scenario(db)
    entry = ScenarioChangeLog(
        scenario_id=scenario.id,
        change_type="created",
        description="Scenario created via endpoint test",
    )
    db.add(entry)
    db.flush()

    result = db.query(ScenarioChangeLog).filter(
        ScenarioChangeLog.scenario_id == scenario.id
    ).all()
    assert len(result) == 1
    assert result[0].description == "Scenario created via endpoint test"
