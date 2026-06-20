from __future__ import annotations

from collections.abc import Sequence
from uuid import UUID

from sqlalchemy.orm import Session

from app.models.annotation import MapAnnotation
from app.models.changelog import ScenarioChangeLog
from app.models.chat import ChatMessage, UserNote
from app.models.drawing import MapDrawing
from app.models.map_layer import AirDefenseZone, ForcePosition, SupplyLine
from app.models.scenario import Scenario
from app.models.simulation import SimulationEvent, SimulationRun


def delete_scenarios_with_dependencies(db: Session, scenario_ids: Sequence[UUID]) -> None:
    """Delete scenarios and every dependent row that is not DB-cascaded."""
    ids = list(dict.fromkeys(scenario_ids))
    if not ids:
        return

    run_ids = [
        run.id
        for run in db.query(SimulationRun.id)
        .filter(SimulationRun.scenario_id.in_(ids))
        .all()
    ]

    if run_ids:
        db.query(MapAnnotation).filter(MapAnnotation.run_id.in_(run_ids)).delete(synchronize_session=False)
        db.query(MapDrawing).filter(MapDrawing.run_id.in_(run_ids)).delete(synchronize_session=False)
        db.query(ForcePosition).filter(ForcePosition.run_id.in_(run_ids)).delete(synchronize_session=False)
        db.query(SupplyLine).filter(SupplyLine.run_id.in_(run_ids)).delete(synchronize_session=False)
        db.query(AirDefenseZone).filter(AirDefenseZone.run_id.in_(run_ids)).delete(synchronize_session=False)
        db.query(SimulationEvent).filter(SimulationEvent.run_id.in_(run_ids)).delete(synchronize_session=False)
        db.query(ChatMessage).filter(ChatMessage.run_id.in_(run_ids)).delete(synchronize_session=False)
        db.query(UserNote).filter(UserNote.run_id.in_(run_ids)).delete(synchronize_session=False)
        db.query(SimulationRun).filter(SimulationRun.id.in_(run_ids)).delete(synchronize_session=False)

    db.query(ScenarioChangeLog).filter(ScenarioChangeLog.scenario_id.in_(ids)).delete(synchronize_session=False)
    db.query(UserNote).filter(UserNote.scenario_id.in_(ids)).delete(synchronize_session=False)
    db.query(Scenario).filter(Scenario.id.in_(ids)).delete(synchronize_session=False)
