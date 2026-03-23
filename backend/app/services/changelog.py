import logging
import uuid

from sqlalchemy.orm import Session

from app.models.changelog import ScenarioChangeLog

logger = logging.getLogger(__name__)


def record_change(
    db: Session,
    scenario_id: uuid.UUID,
    change_type: str,
    description: str,
    metadata: dict | None = None,
) -> ScenarioChangeLog | None:
    """Record a change to a scenario's changelog.

    Wrapped in try/except so a logging failure never crashes the main operation.
    """
    try:
        entry = ScenarioChangeLog(
            scenario_id=scenario_id,
            change_type=change_type,
            description=description,
            metadata_=metadata,
        )
        db.add(entry)
        db.flush()
        return entry
    except Exception:
        logger.exception("Failed to record changelog entry for scenario %s", scenario_id)
        return None


def get_scenario_history(
    db: Session,
    scenario_id: uuid.UUID,
    limit: int = 50,
) -> list[ScenarioChangeLog]:
    """Return changelog entries for a scenario, newest first."""
    return (
        db.query(ScenarioChangeLog)
        .filter(ScenarioChangeLog.scenario_id == scenario_id)
        .order_by(ScenarioChangeLog.created_at.desc())
        .limit(limit)
        .all()
    )
