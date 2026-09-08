"""Admin endpoints for enrichment refresh and ingestion status."""

from __future__ import annotations

import logging
from datetime import UTC, datetime

from typing import Optional

from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, Query, Request, Response
from pydantic import BaseModel, ConfigDict, Field
from sqlalchemy import desc
from sqlalchemy.orm import Session
from app.database import SessionLocal, get_db
from app.dependencies.auth import get_admin_user
from app.logging_setup import get_recent_logs
from app.models.annotation import MapAnnotation
from app.models.audit_log import AuditLog
from app.models.chat import ChatMessage, UserNote
from app.models.ingestion import DataIngestionLog
from app.models.map_layer import AirDefenseZone, ForcePosition, SupplyLine
from app.models.game_session import GameSession
from app.models.scenario import Scenario
from app.models.simulation import SimulationEvent, SimulationRun
from app.models.user import User
from app.models.knowledge import ScenarioPack
from app.schemas.wargame import WargameLearningAggregate
from app.services.enrichment_scheduler import VALID_SOURCES, run_refresh
from app.services.audit import record_audit
from app.services.wargame_telemetry import list_recent_session_telemetry
from app.services.wargame_presets import preview_scenario_pack, validate_pack_launch
from app.services.wargame_learning import get_learning_aggregate
from uuid import UUID

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/admin", tags=["admin"])


def _scenario_pack_or_404(db: Session, slug: str, version: int) -> ScenarioPack:
    pack = db.query(ScenarioPack).filter_by(slug=slug, version=version).one_or_none()
    if pack is None:
        raise HTTPException(status_code=404, detail="Scenario pack not found")
    return pack


@router.get("/scenario-packs/{slug}/{version}/validate")
def validate_scenario_pack(
    slug: str, version: int, db: Session = Depends(get_db),
    _current_user: User = Depends(get_admin_user),
):
    """Validate published or draft packs without changing their publication state."""
    errors = validate_pack_launch(_scenario_pack_or_404(db, slug, version))
    return {"valid": not errors, "errors": errors}


@router.get("/scenario-packs/{slug}/{version}/preview")
def preview_pack(
    slug: str, version: int, db: Session = Depends(get_db),
    _current_user: User = Depends(get_admin_user),
):
    """Admin-only draft preview; public discovery remains published-only."""
    return preview_scenario_pack(_scenario_pack_or_404(db, slug, version))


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


class WargameTelemetryEntry(BaseModel):
    session_id: str
    event: str | None = None
    turn: int | None = None
    timestamp: str
    llm_calls: int = 0
    estimated_llm_tokens: int = 0
    actual_llm_tokens: int | None = None
    images_generated: int = 0
    videos_generated: int = 0
    llm_usd: float = 0.0
    image_usd: float = 0.0
    video_usd: float = 0.0
    estimated_usd: float = 0.0
    last_event: str | None = None
    last_turn: int | None = None
    player_side: str | None = None
    status: str | None = None
    title: str | None = None
    user_email: str | None = None


class WargameTelemetryResponse(BaseModel):
    sessions: list[WargameTelemetryEntry]
    total_estimated_usd: float


def _run_refresh_in_background(source: str | None) -> None:
    """Run refresh with its own DB session (for background tasks)."""
    db = SessionLocal()
    try:
        run_refresh(source=source, db=db)
    finally:
        db.close()


@router.post("/refresh", response_model=RefreshResponse)
def trigger_full_refresh(
    request: Request,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_admin_user),
):
    """Queue a full enrichment refresh (World Bank + news + conflict)."""
    now = datetime.now(UTC).isoformat()
    background_tasks.add_task(_run_refresh_in_background, None)
    record_audit(
        db,
        action="admin.refresh",
        user_id=str(current_user.id),
        detail={"source": "all"},
        request=request,
    )
    return RefreshResponse(status="refresh_queued", source="all", queued_at=now)


@router.post("/refresh/{source}", response_model=RefreshResponse)
def trigger_source_refresh(
    source: str,
    request: Request,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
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
    record_audit(
        db,
        action="admin.refresh",
        user_id=str(current_user.id),
        detail={"source": source},
        request=request,
    )
    return RefreshResponse(status="refresh_queued", source=source, queued_at=now)


@router.get("/logs/recent", response_model=RecentLogsResponse)
def get_recent_admin_logs(
    current_user: User = Depends(get_admin_user),
):
    """Return recent application log lines from the in-memory ring buffer."""
    return RecentLogsResponse(lines=get_recent_logs())


@router.get("/wargame-telemetry", response_model=WargameTelemetryResponse)
def get_wargame_telemetry(
    limit: int = 50,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_admin_user),
):
    """Return recent per-session LLM/image/video cost telemetry."""
    records = list_recent_session_telemetry(limit=max(1, min(limit, 200)))
    session_ids: list[UUID] = []
    for record in records:
        try:
            session_ids.append(UUID(str(record["session_id"])))
        except (TypeError, ValueError):
            continue

    sessions_by_id: dict[UUID, GameSession] = {}
    users_by_id: dict[UUID, User] = {}
    if session_ids:
        rows = db.query(GameSession).filter(GameSession.id.in_(session_ids)).all()
        sessions_by_id = {row.id: row for row in rows}
        user_ids = {row.user_id for row in rows}
        if user_ids:
            users = db.query(User).filter(User.id.in_(user_ids)).all()
            users_by_id = {row.id: row for row in users}

    entries: list[WargameTelemetryEntry] = []
    for record in records:
        session_id_raw = record.get("session_id")
        try:
            session_uuid = UUID(str(session_id_raw))
        except (TypeError, ValueError):
            session_uuid = None

        session = sessions_by_id.get(session_uuid) if session_uuid else None
        user = users_by_id.get(session.user_id) if session else None
        entries.append(
            WargameTelemetryEntry(
                session_id=str(session_id_raw),
                event=record.get("event"),
                turn=record.get("turn"),
                timestamp=record.get("timestamp", ""),
                llm_calls=int(record.get("llm_calls", 0)),
                estimated_llm_tokens=int(record.get("estimated_llm_tokens", 0)),
                actual_llm_tokens=record.get("actual_llm_tokens"),
                images_generated=int(record.get("images_generated", 0)),
                videos_generated=int(record.get("videos_generated", 0)),
                llm_usd=float(record.get("llm_usd", 0.0)),
                image_usd=float(record.get("image_usd", 0.0)),
                video_usd=float(record.get("video_usd", 0.0)),
                estimated_usd=float(record.get("estimated_usd", 0.0)),
                last_event=record.get("last_event"),
                last_turn=record.get("last_turn"),
                player_side=session.player_side if session else None,
                status=session.status if session else None,
                title=session.title if session else None,
                user_email=user.email if user else None,
            )
        )

    total_usd = round(sum(entry.estimated_usd for entry in entries), 4)
    return WargameTelemetryResponse(sessions=entries, total_estimated_usd=total_usd)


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
    request: Request,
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

    record_audit(
        db,
        action="admin.bulk_delete_scenarios",
        user_id=str(current_user.id),
        detail={"count": len(body.scenario_ids)},
        request=request,
    )
    return Response(status_code=204)


@router.post("/reseed-domains")
async def reseed_domains(
    request: Request,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_admin_user),
):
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

    record_audit(
        db,
        action="admin.reseed_domains",
        user_id=str(current_user.id),
        detail={"results": results},
        request=request,
    )
    return {"reseeded": results}


class AuditLogEntry(BaseModel):
    id: str
    created_at: str
    user_id: Optional[str]
    action: str
    detail: Optional[dict]
    ip: Optional[str]
    user_agent: Optional[str]


class AuditLogPage(BaseModel):
    items: list[AuditLogEntry]
    total: int
    limit: int
    offset: int


@router.get("/audit", response_model=AuditLogPage)
def list_audit_logs(
    action: Optional[str] = Query(None, description="Filter by action prefix or exact match"),
    user_id: Optional[str] = Query(None, description="Filter by user UUID"),
    limit: int = Query(50, ge=1, le=500),
    offset: int = Query(0, ge=0),
    db: Session = Depends(get_db),
    _current_user: User = Depends(get_admin_user),
):
    """Return paginated audit log rows (admin only), newest first."""
    q = db.query(AuditLog)
    if action:
        q = q.filter(AuditLog.action.like(f"{action}%"))
    if user_id:
        try:
            uid = UUID(user_id)
        except ValueError:
            raise HTTPException(status_code=400, detail="Invalid user_id UUID")
        q = q.filter(AuditLog.user_id == uid)

    total = q.count()
    rows = q.order_by(desc(AuditLog.created_at)).offset(offset).limit(limit).all()

    return AuditLogPage(
        items=[
            AuditLogEntry(
                id=str(row.id),
                created_at=row.created_at.isoformat() if row.created_at else "",
                user_id=str(row.user_id) if row.user_id else None,
                action=row.action,
                detail=row.detail,
                ip=row.ip,
                user_agent=row.user_agent,
            )
            for row in rows
        ],
        total=total,
        limit=limit,
        offset=offset,
    )


@router.get("/wargame-learning", response_model=list[WargameLearningAggregate])
def get_wargame_learning_metrics(
    db: Session = Depends(get_db),
    _current_user: User = Depends(get_admin_user),
):
    return get_learning_aggregate(db)

