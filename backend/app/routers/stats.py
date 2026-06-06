"""Public aggregate stats for marketing/home (no PII)."""

from fastapi import APIRouter, Depends
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.scenario import Scenario
from app.models.simulation import SimulationEvent, SimulationRun
from app.models.user import User

router = APIRouter(tags=["stats"])


@router.get("/stats/public")
def public_stats(db: Session = Depends(get_db)):
    """Unauthenticated counts for landing page (global aggregates only)."""
    total_scenarios = db.query(func.count(Scenario.id)).scalar() or 0
    total_runs = db.query(func.count(SimulationRun.id)).scalar() or 0
    total_events = db.query(func.count(SimulationEvent.id)).scalar() or 0
    completed_runs = (
        db.query(func.count(SimulationRun.id))
        .filter(SimulationRun.completed_at.isnot(None))
        .scalar()
        or 0
    )
    return {
        "total_scenarios": total_scenarios,
        "total_runs": total_runs,
        "total_events": total_events,
        "completed_runs": completed_runs,
        "active_theaters": min(total_scenarios, 99),
    }


@router.get("/analytics/live")
def live_analytics(db: Session = Depends(get_db)):
    """Unauthenticated live counters for dashboard (global aggregates only)."""
    active_simulations = (
        db.query(func.count(SimulationRun.id))
        .filter(SimulationRun.completed_at.is_(None))
        .scalar()
        or 0
    )
    total_simulations = db.query(func.count(SimulationRun.id)).scalar() or 0
    total_scenarios = db.query(func.count(Scenario.id)).scalar() or 0
    registered_users = db.query(func.count(User.id)).scalar() or 0

    return {
        "active_simulations": active_simulations,
        "total_simulations": total_simulations,
        "total_scenarios": total_scenarios,
        "registered_users": registered_users,
    }