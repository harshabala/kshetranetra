from fastapi import APIRouter, Depends
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.scenario import Scenario
from app.models.simulation import SimulationEvent, SimulationRun

router = APIRouter(tags=["analytics"])


@router.get("/analytics/overview")
def analytics_overview(db: Session = Depends(get_db)):
    total_scenarios = db.query(func.count(Scenario.id)).scalar() or 0
    total_runs = db.query(func.count(SimulationRun.id)).scalar() or 0
    total_events = db.query(func.count(SimulationEvent.id)).scalar() or 0

    # Runs grouped by status (derive status from completed_at)
    completed_runs = (
        db.query(func.count(SimulationRun.id))
        .filter(SimulationRun.completed_at.isnot(None))
        .scalar()
        or 0
    )
    failed_runs = 0  # no explicit status column; treat incomplete as running
    running_runs = total_runs - completed_runs

    runs_by_status = {
        "completed": completed_runs,
        "running": running_runs,
        "failed": failed_runs,
    }

    avg_events_per_run = round(total_events / total_runs, 1) if total_runs > 0 else 0.0

    # Event type breakdown
    event_type_rows = (
        db.query(SimulationEvent.event_type, func.count(SimulationEvent.id))
        .group_by(SimulationEvent.event_type)
        .all()
    )
    event_type_breakdown = {row[0]: row[1] for row in event_type_rows}

    # Country involvement — extract from scenario world_state_snapshot
    country_counts: dict[str, int] = {}
    scenarios_with_state = (
        db.query(Scenario.world_state_snapshot)
        .filter(Scenario.world_state_snapshot.isnot(None))
        .all()
    )
    for (snapshot,) in scenarios_with_state:
        if not isinstance(snapshot, dict):
            continue
        actors = snapshot.get("actors", [])
        for actor in actors:
            country = actor.get("country", {})
            iso = country.get("iso_code")
            if iso:
                country_counts[iso] = country_counts.get(iso, 0) + 1

    country_involvement = sorted(
        [{"country": k, "count": v} for k, v in country_counts.items()],
        key=lambda x: x["count"],
        reverse=True,
    )

    # Recent scenarios
    recent = (
        db.query(Scenario)
        .order_by(Scenario.created_at.desc())
        .limit(5)
        .all()
    )
    recent_scenarios = [
        {
            "id": str(s.id),
            "prompt_text": s.prompt_text,
            "created_at": s.created_at.isoformat() if s.created_at else None,
            "status": s.status,
        }
        for s in recent
    ]

    return {
        "total_scenarios": total_scenarios,
        "total_runs": total_runs,
        "total_events": total_events,
        "completed_runs": completed_runs,
        "avg_events_per_run": avg_events_per_run,
        "event_type_breakdown": event_type_breakdown,
        "country_involvement": country_involvement,
        "runs_by_status": runs_by_status,
        "recent_scenarios": recent_scenarios,
    }
