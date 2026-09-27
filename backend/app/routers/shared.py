import secrets
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies.auth import get_current_user
from app.dependencies.ownership import get_owned_run
from app.models.game_session import GameSession, GameTurn
from app.models.scenario import Scenario
from app.models.user import User
from app.models.simulation import SimulationEvent, SimulationRun
from app.schemas.simulation import ShareResponse, SharedBriefingResponse
from app.schemas.wargame import SharedWargameResponse
from app.services.image_gen import get_turn_image_status, resolve_image_path
from app.services.object_storage import ensure_local_media
from app.services.playback import serialize_simulation_event
from app.services.wargame_serializers import scenario_title_from_turn, turn_to_record

router = APIRouter(tags=["shared"])


@router.post("/runs/{run_id}/share", response_model=ShareResponse)
def share_run(
    run_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    run = get_owned_run(run_id, current_user, db)

    if run.share_token:
        return ShareResponse(share_url=f"/shared/{run.share_token}")

    token = secrets.token_urlsafe(9)[:12]  # 12 URL-safe alphanumeric chars
    run.share_token = token
    db.commit()

    return ShareResponse(share_url=f"/shared/{token}")


@router.get("/shared/wargame/{token}", response_model=SharedWargameResponse)
def get_shared_wargame(token: str, db: Session = Depends(get_db)):
    session = (
        db.query(GameSession)
        .filter(GameSession.share_token == token)
        .first()
    )
    if not session:
        raise HTTPException(status_code=404, detail="Shared wargame not found")

    turns = (
        db.query(GameTurn)
        .filter(GameTurn.session_id == session.id)
        .order_by(GameTurn.turn_number.asc())
        .all()
    )
    latest_turn = turns[-1] if turns else None
    scenario_title = scenario_title_from_turn(latest_turn)
    title = session.title or scenario_title
    outcome = None
    final_score = session.final_score
    decisive_factors = None
    if latest_turn:
        scene = latest_turn.scene if isinstance(latest_turn.scene, dict) else {}
        outcome = scene.get("outcome") or session.outcome
        resolved_state = (
            latest_turn.resolved_state if isinstance(latest_turn.resolved_state, dict) else {}
        )
        if final_score is None:
            final_score = resolved_state.get("cumulative_score")
        factors = resolved_state.get("decisive_factors")
        if isinstance(factors, list):
            decisive_factors = [str(item) for item in factors]

    return SharedWargameResponse(
        title=title,
        scenario_title=scenario_title,
        player_side=session.player_side,
        status=session.status,
        current_turn=session.current_turn,
        outcome=outcome,
        final_score=final_score,
        decisive_factors=decisive_factors,
        turns=[turn_to_record(turn) for turn in turns],
    )


@router.get("/shared/wargame/{token}/image/{turn}/{slot}")
def get_shared_wargame_image(token: str, turn: int, slot: str, db: Session = Depends(get_db)):
    session = (
        db.query(GameSession)
        .filter(GameSession.share_token == token)
        .first()
    )
    if not session:
        raise HTTPException(status_code=404, detail="Shared wargame not found")

    try:
        image_path = resolve_image_path(session.id, turn, slot)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    # Same readiness rules as the owner endpoint: never serve an artifact whose
    # durable upload is pending/failed, and fetch it from object storage when
    # this instance has no local copy.
    image_status = get_turn_image_status(session.id, turn).get(slot)
    if image_status in {"pending", "failed"}:
        raise HTTPException(status_code=409, detail="Image not ready")
    image_path = ensure_local_media(image_path)
    if not image_path.is_file():
        raise HTTPException(status_code=404, detail="Image not ready")
    return FileResponse(image_path, media_type="image/png")


@router.get("/shared/{token}", response_model=SharedBriefingResponse)
def get_shared_briefing(token: str, db: Session = Depends(get_db)):
    run = db.query(SimulationRun).filter(SimulationRun.share_token == token).first()
    if not run:
        raise HTTPException(status_code=404, detail="Shared briefing not found")

    scenario = db.get(Scenario, run.scenario_id)
    if not scenario:
        raise HTTPException(status_code=404, detail="Scenario not found")

    events = (
        db.query(SimulationEvent)
        .filter(SimulationEvent.run_id == run.id)
        .order_by(SimulationEvent.step_number, SimulationEvent.created_at)
        .all()
    )

    return SharedBriefingResponse(
        scenario_prompt=scenario.prompt_text,
        scenario_status=scenario.status,
        time_resolution=scenario.time_resolution,
        run_number=run.run_number,
        started_at=run.started_at,
        completed_at=run.completed_at,
        outcome_summary=run.outcome_summary,
        events=[serialize_simulation_event(e) for e in events],
    )
