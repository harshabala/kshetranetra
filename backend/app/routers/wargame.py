import logging
import asyncio
import secrets
from queue import SimpleQueue
from uuid import NAMESPACE_URL, UUID, uuid5

from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException
from fastapi.responses import FileResponse, StreamingResponse
from sqlalchemy.orm import Session

from app.database import SessionLocal, get_db
from app.config import settings as app_settings
from app.dependencies.auth import get_current_user
from app.dependencies.ownership import get_owned_game_session, get_owned_scenario
from app.models.game_session import GameSession, GameTurn
from app.models.user import User
from app.services.causal_record import build_report_from_record
from app.schemas.wargame import (
    GameSessionResponse,
    GameStateSnapshot,
    Scene,
    WargameBranchRequest,
    WargameBranchResponse,
    WargameDecideRequest,
    WargameDetailResponse,
    WargameHubTelemetrySummary,
    WargameImageStatusResponse,
    WargameRecapCostEstimate,
    WargameRecapRequestResponse,
    WargameRecapStatusResponse,
    WargameSessionSummary,
    WargameSessionsListResponse,
    WargameShareResponse,
    WargameStartRequest,
    WargameStartResponse,
    WargameTurnsResponse,
)
from app.services.wargame_decide_flow import DecideFlowError, execute_decide
from app.services.wargame_progress import phase_payload, sse_event
from app.services.wargame_branch import branch_wargame_session
from app.services.wargame_presets import (
    build_preset_world_state,
    get_wargame_preset,
    load_scenario_context,
)
from app.services.wargame_serializers import (
    scenario_title_from_turn,
    session_to_summary,
    turn_to_record,
)
from app.services.job_queue import (
    JobQueueUnavailable,
    cancel_job,
    ensure_queue_available,
    enqueue_scene_images,
    enqueue_session_recap,
)
from app.services.image_gen import (
    get_turn_image_status,
    resolve_image_path,
)
from app.services.object_storage import ensure_local_media
from app.services.llm_health import public_llm_error
from app.services.deploy_smoke import SMOKE_PLAYER_SIDE, SMOKE_ROLE
from app.services.recap_dispatch_ledger import (
    claim_recap_dispatch_lease,
    mark_recap_dispatch_enqueued,
    mark_recap_dispatch_retryable,
    persist_recap_status,
    release_recap_dispatch_quota,
    reserve_recap_dispatch,
)
from app.services.video_gen import (
    estimate_recap_cost,
    get_recap_status,
    mark_recap_dispatch_failed,
    queue_session_recap,
    recap_output_path,
)
from app.services.scenario_parser import ScenarioParser
from app.metrics import record_wargame_turn
from app.services.wargame_master import WargameMaster
from app.services.usage_limits import (
    UsageKind,
    UsageLimitExceeded,
    check_can_consume,
    consume,
    raise_usage_limit_http,
)
from app.services.wargame_telemetry import get_hub_telemetry_summary
from app.services.world_state_builder import WorldStateBuilder
from app.services.scenario_pack_runtime import ScenarioPackError, resolve_scenario_config

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/wargame", tags=["wargame"])


def _strip_snapshot_metadata(snapshot: dict) -> dict:
    return {key: value for key, value in snapshot.items() if not key.startswith("_")}


def _recap_status_response(session_id: UUID) -> WargameRecapStatusResponse:
    raw = get_recap_status(session_id)
    return WargameRecapStatusResponse(
        session_id=session_id,
        status=raw.get("status", "idle"),
        clip_count=raw.get("clip_count", 0),
        clips_ready=raw.get("clips_ready", 0),
        turn_count=raw.get("turn_count", 0),
        estimated_usd=raw.get("estimated_usd", 0.0),
        estimated_seconds=raw.get("estimated_seconds", 0),
        provider=raw.get("provider", "mock"),
        error=raw.get("error"),
        retry=raw.get("retry"),
        requested_at=raw.get("requested_at"),
        started_at=raw.get("started_at"),
        completed_at=raw.get("completed_at"),
        duration_target_seconds=raw.get("duration_target_seconds"),
    )


def _load_session_scenes(db: Session, session: GameSession) -> list[Scene]:
    turns = (
        db.query(GameTurn)
        .filter(GameTurn.session_id == session.id)
        .order_by(GameTurn.turn_number.asc())
        .all()
    )
    return [Scene.model_validate(turn.scene) for turn in turns]


def _dispatch_background_job(dispatcher, *args, **kwargs):
    try:
        return dispatcher(*args, **kwargs)
    except JobQueueUnavailable as exc:
        raise HTTPException(
            status_code=503,
            detail="Background job queue unavailable; job was not scheduled",
            headers={"Retry-After": "5"},
        ) from exc


def _ensure_background_queue_available() -> None:
    try:
        ensure_queue_available()
    except JobQueueUnavailable as exc:
        raise HTTPException(
            status_code=503,
            detail="Background job queue unavailable; job was not scheduled",
            headers={"Retry-After": "5"},
        ) from exc


def _smoke_scene() -> Scene:
    """Deterministic no-LLM scene used only by the authenticated deploy smoke."""
    return Scene.model_validate(
        {
            "turn": 1,
            "sim_time": "Smoke fixture",
            "situation": "Deterministic deployment smoke fixture",
            "map": {
                "focus_region": "Smoke Theater",
                "highlights": [
                    {
                        "region": "Smoke sector",
                        "coords": [0, 0],
                        "intensity": "low",
                        "label": "Smoke",
                        "why": "Deployment validation",
                    }
                ],
            },
            "active_domains": ["land"],
            "escalation_level": 1,
            "forces_status": {
                "SMK": {"readiness": 1.0, "losses": [], "notable": "Ready"}
            },
            "choices": [],
            "allow_freetext": False,
            "outcome": "stalemate",
            "score_delta": 0,
            "visuals": {
                "loading_brief": {
                    "text": "Smoke fixture",
                    "image_prompt_hint": "No image generation",
                },
                "image_requests": [],
                "image_status": {},
            },
            "video_prompt": "Deterministic deployment smoke recap",
        }
    )


@router.post("/smoke/recap-dispatch", response_model=WargameRecapRequestResponse)
def smoke_recap_dispatch(
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Exercise the real recap route with a deterministic persisted fixture.

    Restricted to the dedicated smoke-role account. No LLM is called (the
    fixture scene is static) and the recap is rendered by the mock video
    provider, so a deploy smoke never spends provider budget. The session id
    is derived from the user id, so repeated deploys reuse one fixture.
    """
    if not app_settings.deploy_smoke_enabled:
        raise HTTPException(status_code=404, detail="Not found")
    if current_user.role != SMOKE_ROLE:
        raise HTTPException(status_code=403, detail="Deploy smoke account required")

    session_id = uuid5(NAMESPACE_URL, f"kshetranetra-deploy-smoke:{current_user.id}")
    session = db.get(GameSession, session_id)
    if session is None:
        session = GameSession(
            id=session_id,
            user_id=current_user.id,
            player_side=SMOKE_PLAYER_SIDE,
            status="complete",
            current_turn=1,
            title="Deployment smoke fixture",
            outcome="stalemate",
        )
        db.add(session)
        db.add(
            GameTurn(
                session_id=session_id,
                turn_number=1,
                scene=_smoke_scene().model_dump(mode="json"),
                resolved_state={},
            )
        )
        db.commit()
    elif session.user_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized")

    return request_wargame_recap(session_id, background_tasks, db, current_user)


@router.post("/start", response_model=WargameStartResponse)
def start_wargame(
    body: WargameStartRequest,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    sources = [bool(body.scenario_id), bool(body.preset_id), bool(body.prompt)]
    if sum(sources) != 1:
        raise HTTPException(
            status_code=400,
            detail="Provide exactly one of: scenario_id, preset_id, or prompt",
        )
    # A free-form prompt costs an extra LLM call (scenario parsing) before the
    # opening turn; check the whole budget before spending any of it.
    llm_calls = 2 if body.prompt else 1
    try:
        check_can_consume(db, current_user.id, UsageKind.LLM_TURN, amount=llm_calls)
    except UsageLimitExceeded as exc:
        raise_usage_limit_http(exc)

    scenario_id: UUID | None = None
    scenario_config: dict
    world_state: dict
    scenario_context = ""
    session_title: str | None = None
    hidden_objective: dict | None = None

    if body.preset_id:
        preset = get_wargame_preset(body.preset_id, db)
        if not preset:
            raise HTTPException(status_code=404, detail="Wargame preset not found")
        scenario_config = dict(preset.get("scenario_config") or {})
        world_state = build_preset_world_state(db, preset)
        scenario_context = load_scenario_context(preset.get("context_file"))
        session_title = preset.get("title")
        hidden_objective = preset.get("hidden_objective")
    elif body.scenario_id:
        scenario = get_owned_scenario(body.scenario_id, current_user, db)
        scenario_id = scenario.id
        snapshot = dict(scenario.world_state_snapshot or {})
        scenario_config = snapshot.get("_scenario_config")
        if not scenario_config:
            raise HTTPException(
                status_code=400,
                detail="Scenario is not enriched; world_state_snapshot missing _scenario_config",
            )
        world_state = _strip_snapshot_metadata(snapshot)
    else:
        parser = ScenarioParser()
        try:
            scenario_config = parser.parse(body.prompt)
        except Exception as exc:
            logger.exception("Scenario prompt parsing failed")
            raise HTTPException(status_code=502, detail=public_llm_error(exc)) from exc

        if not scenario_config.get("valid", True):
            raise HTTPException(
                status_code=400,
                detail=scenario_config.get("reason", "Invalid scenario prompt"),
            )

        builder = WorldStateBuilder(db, enable_external_enrichment=False)
        world_state = builder.build(scenario_config)

    if body.trigger_id is not None:
        scenario_config["selected_trigger_id"] = body.trigger_id
    try:
        # Validate before quota consumption or session creation.
        scenario_config, _ = resolve_scenario_config(db, scenario_config)
    except ScenarioPackError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    if body.requested_capability and "scenario_pack_constraints" in scenario_config:
        permitted = scenario_config["scenario_pack_constraints"].get("permitted_domains", [])
        if body.requested_capability not in permitted:
            raise HTTPException(
                status_code=400,
                detail="Requested capability is not supported by this curated scenario pack",
            )

    player_side = body.player_side.upper()
    iso_codes = [
        str(c.get("iso_code", "")).upper()
        for c in scenario_config.get("countries", [])
        if c.get("iso_code")
    ]
    if player_side not in iso_codes:
        raise HTTPException(
            status_code=400,
            detail=f"player_side must be one of: {', '.join(iso_codes)}",
        )
    if "scenario_pack" in scenario_config:
        launch_sides = scenario_config.get("_scenario_pack_launch_sides")
        if isinstance(launch_sides, list) and launch_sides and player_side not in launch_sides:
            raise HTTPException(status_code=400, detail="player_side is not authorized by this curated scenario pack")

    session = GameSession(
        user_id=current_user.id,
        scenario_id=scenario_id,
        player_side=player_side,
        status="active",
        current_turn=0,
        title=session_title,
    )
    db.add(session)
    db.flush()

    master = WargameMaster()
    try:
        scene = master.start_game(
            db,
            scenario_config=scenario_config,
            world_state=world_state,
            player_side=player_side,
            session=session,
            scenario_context=scenario_context,
            hidden_objective=hidden_objective,
            commit=False,
        )
    except ValueError as exc:
        db.rollback()
        raise HTTPException(status_code=502, detail=str(exc)) from exc
    except Exception as exc:
        db.rollback()
        logger.exception("Wargame start failed")
        is_429 = getattr(exc, "status_code", None) == 429 or (exc.__cause__ and getattr(exc.__cause__, "status_code", None) == 429)
        if is_429:
            raise HTTPException(status_code=503, detail=public_llm_error(exc), headers={"Retry-After": "3600"}) from exc
        raise HTTPException(status_code=502, detail=public_llm_error(exc)) from exc

    dispatch_mode = None
    try:
        dispatch_mode = _dispatch_background_job(
            enqueue_scene_images,
            session.id,
            scene,
            current_user.id,
            background_tasks=background_tasks,
        )
    except HTTPException:
        db.rollback()
        raise

    try:
        consume(db, current_user.id, UsageKind.LLM_TURN, amount=llm_calls)
        db.commit()
    except UsageLimitExceeded as exc:
        db.rollback()
        cancel_job(dispatch_mode)
        raise_usage_limit_http(exc)
    except Exception:
        db.rollback()
        cancel_job(dispatch_mode)
        raise
    db.refresh(session)
    record_wargame_turn("start")
    return WargameStartResponse(
        session_id=session.id,
        session=GameSessionResponse.model_validate(session),
        turn=scene,
    )


@router.post("/{session_id}/decide", response_model=Scene)
def decide_wargame(
    session_id: UUID,
    body: WargameDecideRequest,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    session = get_owned_game_session(session_id, current_user, db)
    try:
        scene = execute_decide(
            db,
            session=session,
            body=body,
            current_user=current_user,
            commit=False,
        )
    except DecideFlowError as exc:
        if exc.status_code == 429:
            raise HTTPException(
                status_code=429,
                detail=exc.detail,
                headers={"Retry-After": "3600"},
            ) from exc
        if exc.status_code == 503:
            raise HTTPException(
                status_code=503,
                detail=exc.detail,
                headers={"Retry-After": "3600"},
            ) from exc
        raise HTTPException(status_code=exc.status_code, detail=exc.detail) from exc

    dispatch_mode = None
    try:
        dispatch_mode = _dispatch_background_job(
            enqueue_scene_images,
            session.id,
            scene,
            current_user.id,
            background_tasks=background_tasks,
        )
    except HTTPException:
        db.rollback()
        raise

    try:
        db.commit()
    except Exception:
        db.rollback()
        cancel_job(dispatch_mode)
        raise
    record_wargame_turn("decide")
    return scene


@router.post("/{session_id}/decide/stream")
def decide_wargame_stream(
    session_id: UUID,
    body: WargameDecideRequest,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """SSE stream of turn-resolution phases, then the resolved scene."""
    session = get_owned_game_session(session_id, current_user, db)
    _ensure_background_queue_available()
    progress_queue: SimpleQueue[tuple[str, object]] = SimpleQueue()
    seen_phases: set[str] = set()

    def on_progress(phase: str) -> None:
        if phase in seen_phases:
            return
        seen_phases.add(phase)
        progress_queue.put(("phase", phase))

    def run_decide() -> None:
        worker_db = SessionLocal()
        dispatch_mode = None
        try:
            worker_session = worker_db.get(GameSession, session.id)
            if worker_session is None:
                progress_queue.put(("error", DecideFlowError(404, "Game session not found")))
                return
            scene = execute_decide(
                worker_db,
                session=worker_session,
                body=body,
                current_user=current_user,
                on_progress=on_progress,
                commit=False,
            )
            dispatch_mode = _dispatch_background_job(
                enqueue_scene_images,
                session.id,
                scene,
                current_user.id,
                background_tasks=background_tasks,
            )
            try:
                worker_db.commit()
            except Exception:
                worker_db.rollback()
                cancel_job(dispatch_mode)
                raise
            record_wargame_turn("decide")
            progress_queue.put(("complete", scene))
        except HTTPException as exc:
            worker_db.rollback()
            progress_queue.put(("queue_error", exc.detail))
        except DecideFlowError as exc:
            worker_db.rollback()
            progress_queue.put(("error", exc))
        except Exception as exc:
            worker_db.rollback()
            logger.exception("Wargame decide stream failed session=%s", session.id)
            progress_queue.put(("error", DecideFlowError(502, public_llm_error(exc))))
        finally:
            worker_db.close()

    async def event_generator():
        loop = asyncio.get_event_loop()
        task = loop.run_in_executor(None, run_decide)
        try:
            while True:
                await asyncio.sleep(0.05)
                while not progress_queue.empty():
                    kind, payload = progress_queue.get()
                    if kind == "phase":
                        yield sse_event("phase", phase_payload(str(payload)))
                    elif kind == "complete":
                        scene = payload
                        yield sse_event(
                            "complete",
                            {"scene": scene.model_dump(mode="json")},
                        )
                        return
                    elif kind == "queue_error":
                        yield sse_event(
                            "error", {"detail": str(payload), "status_code": 503}
                        )
                        return
                    elif kind == "error":
                        err = payload
                        assert isinstance(err, DecideFlowError)
                        yield sse_event(
                            "error",
                            {"detail": err.detail, "status_code": err.status_code},
                        )
                        return
                if task.done() and progress_queue.empty():
                    return
        finally:
            await task

    return StreamingResponse(
        event_generator(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
            "X-Accel-Buffering": "no",
        },
    )


@router.get("/telemetry/summary", response_model=WargameHubTelemetrySummary)
def get_wargame_telemetry_summary(
    _current_user: User = Depends(get_current_user),
):
    summary = get_hub_telemetry_summary()
    return WargameHubTelemetrySummary(**summary)


@router.get("/sessions", response_model=WargameSessionsListResponse)
def list_wargame_sessions(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    sessions = (
        db.query(GameSession)
        .filter(GameSession.user_id == current_user.id)
        .order_by(GameSession.updated_at.desc())
        .all()
    )
    if not sessions:
        return WargameSessionsListResponse(sessions=[])

    session_ids = [s.id for s in sessions]
    from sqlalchemy import func

    # Subquery for the max turn number per session
    subq = (
        db.query(
            GameTurn.session_id,
            func.max(GameTurn.turn_number).label("max_turn")
        )
        .filter(GameTurn.session_id.in_(session_ids))
        .group_by(GameTurn.session_id)
        .subquery()
    )

    # Fetch all latest turns in one query
    latest_turns = (
        db.query(GameTurn)
        .join(subq, (GameTurn.session_id == subq.c.session_id) & (GameTurn.turn_number == subq.c.max_turn))
        .all()
    )
    turns_by_session = {turn.session_id: turn for turn in latest_turns}

    summaries: list[WargameSessionSummary] = []
    for session in sessions:
        summaries.append(session_to_summary(session, turns_by_session.get(session.id)))
    return WargameSessionsListResponse(sessions=summaries)


@router.post("/{session_id}/branch", response_model=WargameBranchResponse)
def branch_wargame(
    session_id: UUID,
    body: WargameBranchRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    source = get_owned_game_session(session_id, current_user, db)
    try:
        new_session = branch_wargame_session(
            db,
            source_session=source,
            turn_id=body.turn_id,
            user=current_user,
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    return WargameBranchResponse(
        session_id=new_session.id,
        session=GameSessionResponse.model_validate(new_session),
    )


@router.post("/{session_id}/share", response_model=WargameShareResponse)
def share_wargame(
    session_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    session = get_owned_game_session(session_id, current_user, db)
    if session.share_token:
        return WargameShareResponse(share_url=f"/shared/wargame/{session.share_token}")

    token = secrets.token_urlsafe(9)[:12]
    session.share_token = token
    db.commit()
    return WargameShareResponse(share_url=f"/shared/wargame/{token}")


@router.delete("/{session_id}/share", status_code=204)
def revoke_wargame_share(
    session_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Revoke the public read-only link; a later share issues a fresh token."""
    session = get_owned_game_session(session_id, current_user, db)
    if session.share_token is not None:
        session.share_token = None
        db.commit()


@router.get("/{session_id}/image/{turn}/{slot}")
def get_wargame_image(
    session_id: UUID,
    turn: int,
    slot: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    get_owned_game_session(session_id, current_user, db)
    try:
        image_path = resolve_image_path(session_id, turn, slot)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    image_status = get_turn_image_status(session_id, turn).get(slot)
    if image_status in {"pending", "failed"}:
        raise HTTPException(status_code=409, detail="Image not ready")
    image_path = ensure_local_media(image_path)
    if not image_path.is_file():
        raise HTTPException(status_code=404, detail="Image not ready")
    return FileResponse(image_path, media_type="image/png")


@router.get("/{session_id}/images/status", response_model=WargameImageStatusResponse)
def get_wargame_image_status(
    session_id: UUID,
    turn: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    get_owned_game_session(session_id, current_user, db)
    return WargameImageStatusResponse(
        session_id=session_id,
        turn=turn,
        image_status=get_turn_image_status(session_id, turn),
    )


@router.get("/{session_id}/recap/estimate", response_model=WargameRecapCostEstimate)
def get_wargame_recap_estimate(
    session_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    session = get_owned_game_session(session_id, current_user, db)
    if session.status != "complete":
        raise HTTPException(
            status_code=400,
            detail="Recap is available only after the war is complete",
        )
    scenes = _load_session_scenes(db, session)
    estimate = estimate_recap_cost(len(scenes))
    return WargameRecapCostEstimate(
        clip_count=estimate.clip_count,
        turn_count=estimate.turn_count,
        estimated_usd=estimate.estimated_usd,
        estimated_seconds=estimate.estimated_seconds,
        provider=estimate.provider,
    )


@router.get("/{session_id}/recap/status", response_model=WargameRecapStatusResponse)
def get_wargame_recap_status(
    session_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    get_owned_game_session(session_id, current_user, db)
    return _recap_status_response(session_id)


@router.post("/{session_id}/recap", response_model=WargameRecapRequestResponse)
def request_wargame_recap(
    session_id: UUID,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    session = get_owned_game_session(session_id, current_user, db)
    if session.status != "complete":
        raise HTTPException(
            status_code=400,
            detail="Recap is available only after the war is complete",
        )

    scenes = _load_session_scenes(db, session)
    if not scenes:
        raise HTTPException(status_code=400, detail="No turns found for recap")

    latest_turn = (
        db.query(GameTurn)
        .filter(GameTurn.session_id == session.id)
        .order_by(GameTurn.turn_number.desc())
        .first()
    )
    scenario_title = scenario_title_from_turn(latest_turn) if latest_turn else None
    recap_title = session.title or scenario_title

    status = queue_session_recap(
        session_id,
        user_id=current_user.id,
        title=recap_title,
        scenes=scenes,
        db=db,
    )
    if status.get("status") == "rate_limited":
        raise HTTPException(
            status_code=429,
            detail=status.get("error", "Rate limited"),
            headers={"Retry-After": str(status.get("retry_after", 3600))},
        )

    if status.get("_should_dispatch") is True:
        dispatch_mode = None
        reservation_committed = False
        dispatch_succeeded = False
        dispatch_owner_token = None
        try:
            reserve_recap_dispatch(db, session_id, current_user.id)
            persist_recap_status(db, session_id, status)
            db.commit()
            reservation_committed = True
            dispatch_owner_token = claim_recap_dispatch_lease(db, session_id)
            db.commit()
            if dispatch_owner_token:
                dispatch_mode = _dispatch_background_job(
                    enqueue_session_recap,
                    session_id,
                    scenes,
                    claim_token=status.get("_dispatch_claim_token"),
                    background_tasks=background_tasks,
                )
                dispatch_succeeded = True
                mark_recap_dispatch_enqueued(
                    db,
                    session_id,
                    dispatch_mode,
                    owner_token=dispatch_owner_token,
                )
                db.commit()
            else:
                dispatch_succeeded = True
        except UsageLimitExceeded as exc:
            db.rollback()
            mark_recap_dispatch_failed(session_id)
            raise_usage_limit_http(exc)
        except HTTPException:
            db.rollback()
            if reservation_committed and not dispatch_succeeded:
                release_recap_dispatch_quota(
                    db,
                    session_id,
                    error_code="queue_unavailable",
                    owner_token=dispatch_owner_token,
                )
            if not dispatch_succeeded:
                mark_recap_dispatch_failed(session_id)
            raise
        except Exception:
            db.rollback()
            if reservation_committed and dispatch_succeeded and dispatch_owner_token:
                mark_recap_dispatch_retryable(
                    db,
                    session_id,
                    error_code="enqueue_record_failed",
                    owner_token=dispatch_owner_token,
                )
            if reservation_committed and not dispatch_succeeded:
                release_recap_dispatch_quota(
                    db,
                    session_id,
                    error_code="dispatch_failed",
                    owner_token=dispatch_owner_token,
                )
            if not dispatch_succeeded:
                mark_recap_dispatch_failed(session_id)
            raise

    return WargameRecapRequestResponse(
        session_id=session_id,
        recap=_recap_status_response(session_id),
    )


@router.get("/{session_id}/recap/video")
def get_wargame_recap_video(
    session_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    get_owned_game_session(session_id, current_user, db)
    recap_path = recap_output_path(session_id)
    status = get_recap_status(session_id)
    recap_path = ensure_local_media(recap_path)
    if status.get("status") != "ready" or not recap_path.is_file():
        raise HTTPException(status_code=404, detail="Recap video not ready")
    return FileResponse(recap_path, media_type="video/mp4", filename="recap.mp4")


@router.get("/{session_id}/report")
def get_wargame_report(
    session_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """After-action report built from the per-turn causal record."""
    session = get_owned_game_session(session_id, current_user, db)
    latest = (
        db.query(GameTurn)
        .filter(GameTurn.session_id == session.id)
        .order_by(GameTurn.turn_number.desc())
        .first()
    )
    if latest is None:
        raise HTTPException(status_code=404, detail="No turns found")
    state = GameStateSnapshot.model_validate(latest.resolved_state or {})
    return build_report_from_record(
        state, outcome=session.outcome or "stalemate", turn_count=latest.turn_number
    )


@router.get("/{session_id}", response_model=WargameDetailResponse)
def get_wargame(
    session_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    session = get_owned_game_session(session_id, current_user, db)
    latest_turn = (
        db.query(GameTurn)
        .filter(GameTurn.session_id == session.id)
        .order_by(GameTurn.turn_number.desc())
        .first()
    )

    current_scene = None
    resolved_state = None
    if latest_turn:
        current_scene = Scene.model_validate(latest_turn.scene)
        if latest_turn.resolved_state:
            resolved_state = GameStateSnapshot.model_validate(latest_turn.resolved_state)

    return WargameDetailResponse(
        session=GameSessionResponse.model_validate(session),
        current_turn=current_scene,
        resolved_state=resolved_state,
    )


@router.get("/{session_id}/turns", response_model=WargameTurnsResponse)
def get_wargame_turns(
    session_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    session = get_owned_game_session(session_id, current_user, db)
    turns = (
        db.query(GameTurn)
        .filter(GameTurn.session_id == session.id)
        .order_by(GameTurn.turn_number.asc())
        .all()
    )

    records = [turn_to_record(turn) for turn in turns]
    return WargameTurnsResponse(session_id=session.id, turns=records)
