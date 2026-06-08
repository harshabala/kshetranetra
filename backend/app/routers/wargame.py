from uuid import UUID

from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies.auth import get_current_user
from app.dependencies.ownership import get_owned_game_session, get_owned_scenario
from app.models.game_session import GameSession, GameTurn
from app.models.user import User
from app.schemas.wargame import (
    GameSessionResponse,
    GameStateSnapshot,
    GameTurnRecord,
    Scene,
    WargameDecideRequest,
    WargameDetailResponse,
    WargameImageStatusResponse,
    WargameStartRequest,
    WargameStartResponse,
    WargameTurnsResponse,
)
from app.services.image_gen import (
    generate_scene_images,
    get_turn_image_status,
    image_output_path,
)
from app.services.scenario_parser import ScenarioParser
from app.services.wargame_master import WargameMaster
from app.services.world_state_builder import WorldStateBuilder

router = APIRouter(prefix="/wargame", tags=["wargame"])


def _strip_snapshot_metadata(snapshot: dict) -> dict:
    return {key: value for key, value in snapshot.items() if not key.startswith("_")}


@router.post("/start", response_model=WargameStartResponse)
def start_wargame(
    body: WargameStartRequest,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if not body.scenario_id and not body.prompt:
        raise HTTPException(status_code=400, detail="scenario_id or prompt is required")
    if body.scenario_id and body.prompt:
        raise HTTPException(
            status_code=400,
            detail="Provide scenario_id or prompt, not both",
        )

    scenario_id: UUID | None = None
    scenario_config: dict
    world_state: dict

    if body.scenario_id:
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
            raise HTTPException(status_code=502, detail=str(exc)) from exc

        if not scenario_config.get("valid", True):
            raise HTTPException(
                status_code=400,
                detail=scenario_config.get("reason", "Invalid scenario prompt"),
            )

        builder = WorldStateBuilder(db, enable_external_enrichment=False)
        world_state = builder.build(scenario_config)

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

    session = GameSession(
        user_id=current_user.id,
        scenario_id=scenario_id,
        player_side=player_side,
        status="active",
        current_turn=0,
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
        )
    except ValueError as exc:
        db.rollback()
        raise HTTPException(status_code=502, detail=str(exc)) from exc
    except Exception as exc:
        db.rollback()
        raise HTTPException(status_code=502, detail=str(exc)) from exc

    db.refresh(session)
    background_tasks.add_task(generate_scene_images, session.id, scene)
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
    if not body.choice_id and not body.freetext:
        raise HTTPException(
            status_code=400,
            detail="choice_id or freetext is required",
        )
    if body.choice_id and body.freetext:
        raise HTTPException(
            status_code=400,
            detail="Provide choice_id or freetext, not both",
        )

    session = get_owned_game_session(session_id, current_user, db)
    if session.status == "complete":
        raise HTTPException(status_code=400, detail="Game session is already complete")

    master = WargameMaster()
    try:
        scene = master.resolve_turn(
            db,
            session=session,
            choice_id=body.choice_id,
            freetext=body.freetext,
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(status_code=502, detail=str(exc)) from exc

    background_tasks.add_task(generate_scene_images, session.id, scene)
    return scene


@router.get("/{session_id}/image/{turn}/{slot}")
def get_wargame_image(
    session_id: UUID,
    turn: int,
    slot: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    get_owned_game_session(session_id, current_user, db)
    image_path = image_output_path(session_id, turn, slot)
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

    records = []
    for turn in turns:
        resolved = None
        if turn.resolved_state:
            resolved = GameStateSnapshot.model_validate(turn.resolved_state)
        records.append(
            GameTurnRecord(
                id=turn.id,
                session_id=turn.session_id,
                turn_number=turn.turn_number,
                parent_turn_id=turn.parent_turn_id,
                scene=Scene.model_validate(turn.scene),
                player_decision=turn.player_decision,
                resolved_state=resolved,
                created_at=turn.created_at,
            )
        )

    return WargameTurnsResponse(session_id=session.id, turns=records)