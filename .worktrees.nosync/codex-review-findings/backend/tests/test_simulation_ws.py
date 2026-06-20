from uuid import uuid4

from app.database import SessionLocal
from app.models.changelog import ScenarioChangeLog
from app.models.scenario import Scenario
from app.models.simulation import SimulationRun
from app.ws.simulation_ws import _mark_run_failed


def test_mark_run_failed_sets_failed_state_and_records_changelog():
    db = SessionLocal()
    try:
        scenario = Scenario(
            id=uuid4(),
            prompt_text="Failure path test",
            status="running",
        )
        db.add(scenario)
        db.flush()

        run = SimulationRun(
            scenario_id=scenario.id,
            run_number=1,
            llm_provider="test/mock",
        )
        db.add(run)
        db.commit()
        db.refresh(run)

        _mark_run_failed(db, scenario, run, "Client disconnected before simulation completed")

        db.refresh(scenario)
        db.refresh(run)

        assert scenario.status == "failed"
        assert run.completed_at is not None
        assert run.outcome_summary == {
            "error": "Client disconnected before simulation completed",
        }

        changelog = (
            db.query(ScenarioChangeLog)
            .filter(ScenarioChangeLog.scenario_id == scenario.id)
            .order_by(ScenarioChangeLog.created_at.desc())
            .first()
        )
        assert changelog is not None
        assert changelog.change_type == "simulation_failed"
    finally:
        db.close()
