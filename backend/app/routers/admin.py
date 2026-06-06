"""Admin endpoints for enrichment refresh and ingestion status."""

from __future__ import annotations

import logging
from datetime import UTC, datetime

from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException
from pydantic import BaseModel, ConfigDict, Field
from sqlalchemy import desc
from sqlalchemy.orm import Session

from app.database import SessionLocal, get_db
from app.dependencies.auth import get_admin_user
from app.logging_setup import get_recent_logs
from app.models.annotation import MapAnnotation
from app.models.chat import ChatMessage, UserNote
from app.models.ingestion import DataIngestionLog
from app.models.map_layer import AirDefenseZone, ForcePosition, SupplyLine
from app.models.scenario import Scenario
from app.models.simulation import SimulationEvent, SimulationRun
from app.models.user import User
from app.services.enrichment_scheduler import VALID_SOURCES, run_refresh
from fastapi import Response
from uuid import UUID

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/admin", tags=["admin"])


class RefreshResponse(BaseModel):
    status: str
    source: str
    queued_at: str


class IngestionLogEntry(BaseModel):
    source: str
    entity_type: str
    entity_key: str | None
    last_pulled_at: str
    records_updated: int
    status: str

    model_config = ConfigDict(from_attributes=True)


class BulkDeleteScenarios(BaseModel):
    scenario_ids: list[UUID] = Field(..., min_length=1, max_length=100)


class RecentLogsResponse(BaseModel):
    lines: list[str]


def _run_refresh_in_background(source: str | None) -> None:
    """Run refresh with its own DB session (for background tasks)."""
    db = SessionLocal()
    try:
        run_refresh(source=source, db=db)
    finally:
        db.close()


@router.post("/refresh", response_model=RefreshResponse)
def trigger_full_refresh(
    background_tasks: BackgroundTasks,
    current_user: User = Depends(get_admin_user),
):
    """Queue a full enrichment refresh (World Bank + news + conflict)."""
    now = datetime.now(UTC).isoformat()
    background_tasks.add_task(_run_refresh_in_background, None)
    return RefreshResponse(status="refresh_queued", source="all", queued_at=now)


@router.post("/refresh/{source}", response_model=RefreshResponse)
def trigger_source_refresh(
    source: str,
    background_tasks: BackgroundTasks,
    current_user: User = Depends(get_admin_user),
):
    """Queue an enrichment refresh for a specific source."""
    if source not in VALID_SOURCES:
        raise HTTPException(
            status_code=400,
            detail=f"Unknown source: {source!r}. Valid sources: {list(VALID_SOURCES)}",
        )
    now = datetime.now(UTC).isoformat()
    background_tasks.add_task(_run_refresh_in_background, source)
    return RefreshResponse(status="refresh_queued", source=source, queued_at=now)


@router.get("/logs/recent", response_model=RecentLogsResponse)
def get_recent_admin_logs(
    current_user: User = Depends(get_admin_user),
):
    """Return recent application log lines from the in-memory ring buffer."""
    return RecentLogsResponse(lines=get_recent_logs())


@router.get("/ingestion-status", response_model=list[IngestionLogEntry])
def get_ingestion_status(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_admin_user),
):
    """Return the latest ingestion log entry per source."""
    logs = (
        db.query(DataIngestionLog)
        .order_by(desc(DataIngestionLog.last_pulled_at))
        .limit(50)
        .all()
    )

    seen: dict[str, DataIngestionLog] = {}
    for log in logs:
        if log.source not in seen:
            seen[log.source] = log

    return [
        IngestionLogEntry(
            source=log.source,
            entity_type=log.entity_type,
            entity_key=log.entity_key,
            last_pulled_at=log.last_pulled_at.isoformat() if log.last_pulled_at else "",
            records_updated=log.records_updated,
            status=log.status,
        )
        for log in seen.values()
    ]


@router.post("/scenarios/bulk-delete", status_code=204)
def bulk_delete_scenarios(
    body: BulkDeleteScenarios,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_admin_user),
):
    """Bulk delete scenarios and their cascaded dependencies.

    Cascade order (children first):
      MapAnnotation -> ForcePosition -> SupplyLine -> AirDefenseZone
      -> SimulationEvent -> ChatMessage -> UserNote (by run_id)
      -> SimulationRun -> UserNote (by scenario_id) -> Scenario
    """
    try:
        run_ids = [
            r.id
            for r in db.query(SimulationRun.id)
            .filter(SimulationRun.scenario_id.in_(body.scenario_ids))
            .all()
        ]

        if run_ids:
            # Delete all tables with FK to simulation_runs.id
            db.query(MapAnnotation).filter(MapAnnotation.run_id.in_(run_ids)).delete(
                synchronize_session=False
            )
            db.query(ForcePosition).filter(ForcePosition.run_id.in_(run_ids)).delete(
                synchronize_session=False
            )
            db.query(SupplyLine).filter(SupplyLine.run_id.in_(run_ids)).delete(
                synchronize_session=False
            )
            db.query(AirDefenseZone).filter(AirDefenseZone.run_id.in_(run_ids)).delete(
                synchronize_session=False
            )
            db.query(SimulationEvent).filter(
                SimulationEvent.run_id.in_(run_ids)
            ).delete(synchronize_session=False)
            db.query(ChatMessage).filter(ChatMessage.run_id.in_(run_ids)).delete(
                synchronize_session=False
            )
            # UserNote has nullable run_id FK — clean those up before deleting runs
            db.query(UserNote).filter(UserNote.run_id.in_(run_ids)).delete(
                synchronize_session=False
            )
            db.query(SimulationRun).filter(
                SimulationRun.scenario_id.in_(body.scenario_ids)
            ).delete(synchronize_session=False)

        # Delete remaining scenario-level children
        db.query(UserNote).filter(UserNote.scenario_id.in_(body.scenario_ids)).delete(
            synchronize_session=False
        )
        db.query(Scenario).filter(Scenario.id.in_(body.scenario_ids)).delete(
            synchronize_session=False
        )
        db.commit()
    except Exception:
        db.rollback()
        logger.exception("bulk-delete failed")
        raise HTTPException(
            status_code=500, detail="Bulk delete failed due to an internal error."
        )

    return Response(status_code=204)


@router.post("/reseed-domains", dependencies=[Depends(get_admin_user)])
async def reseed_domains(db: Session = Depends(get_db)):
    from app.seed.seed_loader import (
        seed_nuclear,
        seed_sanctions,
        seed_military_bases,
        seed_exercises,
        seed_treaties,
        seed_force_profiles,
    )

    results = {}
    for name, fn in [
        ("nuclear", seed_nuclear),
        ("sanctions", seed_sanctions),
        ("global_bases", seed_military_bases),
        ("exercises", seed_exercises),
        ("treaties", seed_treaties),
        ("force_profiles", seed_force_profiles),
    ]:
        try:
            fn(db)
            results[name] = "ok"
        except Exception as e:
            results[name] = str(e)
    return {"reseeded": results}
