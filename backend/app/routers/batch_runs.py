from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies.auth import get_current_user
from app.dependencies.ownership import get_owned_batch_run, get_owned_scenario
from app.models.batch_run import BatchRun
from app.models.user import User
from app.schemas.batch_run import BatchRunCreate, BatchRunResponse, BatchRunSummary
from app.services.batch_runner import execute_batch_run, planned_llm_calls
from app.services.usage_limits import (
    UsageKind,
    UsageLimitExceeded,
    consume,
    raise_usage_limit_http,
)

router = APIRouter(tags=["batch-runs"])


def _serialize_batch_run(batch_run: BatchRun) -> BatchRunResponse:
    child_ids = batch_run.child_run_ids or []
    return BatchRunResponse(
        id=batch_run.id,
        scenario_id=batch_run.scenario_id,
        user_id=batch_run.user_id,
        run_count=batch_run.run_count,
        status=batch_run.status,
        child_run_ids=[str(run_id) for run_id in child_ids],
        summary=batch_run.summary,
        created_at=batch_run.created_at,
        completed_at=batch_run.completed_at,
    )


@router.post("/batch-runs", response_model=BatchRunResponse)
def create_batch_run(
    body: BatchRunCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    scenario = get_owned_scenario(body.scenario_id, current_user, db)
    if not scenario.world_state_snapshot:
        raise HTTPException(
            status_code=400,
            detail="Scenario must have a prepared world state before batch simulation",
        )

    # Every simulation step is an LLM call; charge the whole batch up front so
    # a batch can never run past the caller's daily (or the global) budget.
    try:
        consume(
            db,
            current_user.id,
            UsageKind.LLM_TURN,
            amount=planned_llm_calls(body.run_count, scenario),
        )
    except UsageLimitExceeded as exc:
        db.rollback()
        raise_usage_limit_http(exc)

    batch_run = BatchRun(
        scenario_id=scenario.id,
        user_id=current_user.id,
        run_count=body.run_count,
        status="pending",
        child_run_ids=[],
    )
    db.add(batch_run)
    db.commit()
    db.refresh(batch_run)

    execute_batch_run(batch_run, scenario, db)
    db.refresh(batch_run)
    return _serialize_batch_run(batch_run)


@router.get("/batch-runs/{batch_run_id}", response_model=BatchRunResponse)
def get_batch_run(
    batch_run_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    batch_run = get_owned_batch_run(batch_run_id, current_user, db)
    return _serialize_batch_run(batch_run)


@router.get("/batch-runs", response_model=list[BatchRunSummary])
def list_batch_runs(
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=100),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    query = db.query(BatchRun)
    if current_user.role != "admin":
        query = query.filter(BatchRun.user_id == current_user.id)
    rows = (
        query.order_by(BatchRun.created_at.desc()).offset(skip).limit(limit).all()
    )
    return rows