import copy
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies.auth import get_current_user
from app.models.chat import ChatMessage
from app.models.scenario import Scenario
from app.models.simulation import SimulationEvent, SimulationRun
from app.models.user import User
from app.schemas.chat import ChatMessageCreate, ChatMessageResponse, ChatReply
from app.services.playback import build_step_payloads
from app.services.research_agent import ResearchAgent

router = APIRouter(tags=["chat"])


def _check_run_ownership(run: SimulationRun, user: User, db: Session) -> None:
    scenario = db.get(Scenario, run.scenario_id)
    if not scenario:
        raise HTTPException(status_code=404, detail="Scenario not found")
    if (
        scenario.user_id
        and str(scenario.user_id) != str(user.id)
        and user.role != "admin"
    ):
        raise HTTPException(status_code=403, detail="Not authorized to access this run")


@router.post("/runs/{run_id}/chat", response_model=ChatReply)
def chat_with_simulation(
    run_id: UUID,
    body: ChatMessageCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    run = db.get(SimulationRun, run_id)
    if not run:
        raise HTTPException(status_code=404, detail="Run not found")
    _check_run_ownership(run, current_user, db)

    scenario = db.get(Scenario, run.scenario_id)
    world_state = scenario.world_state_snapshot or {}

    events = (
        db.query(SimulationEvent)
        .filter(SimulationEvent.run_id == run_id)
        .order_by(SimulationEvent.step_number)
        .all()
    )
    recent_events = [e.data for e in events[-5:] if e.data]

    user_msg = ChatMessage(run_id=run_id, role="user", content=body.message)
    db.add(user_msg)

    agent = ResearchAgent()
    result = agent.answer(body.message, world_state, recent_events)
    fork_scenario_id = None

    if result.get("fork_scenario"):
        base_snapshot = copy.deepcopy(scenario.world_state_snapshot or {})
        scenario_config = base_snapshot.get("_scenario_config")
        if not scenario_config:
            scenario_config = _fallback_config_from_world_state(
                base_snapshot, scenario.time_resolution
            )

        previous_steps = build_step_payloads(events)
        branch_from_step = previous_steps[-1]["step_number"] if previous_steps else 0
        modification = result.get("modification") or body.message

        base_snapshot["recent_context"] = (
            f"{base_snapshot.get('recent_context', '')}\nBranch directive: {modification}".strip()
        )
        base_snapshot["_scenario_config"] = scenario_config
        base_snapshot["_branch"] = {
            "parent_run_id": str(run.id),
            "parent_scenario_id": str(scenario.id),
            "branch_from_step": branch_from_step,
            "previous_steps": previous_steps,
            "modification": modification,
        }

        fork_scenario = Scenario(
            prompt_text=_build_fork_prompt(scenario.prompt_text, modification),
            world_state_snapshot=base_snapshot,
            time_resolution=scenario.time_resolution,
            status="ready",
            user_id=current_user.id,
        )
        db.add(fork_scenario)
        db.flush()
        fork_scenario_id = fork_scenario.id

    assistant_msg = ChatMessage(
        run_id=run_id,
        role="assistant",
        content=result.get("reply", ""),
        triggered_fork=result.get("fork_scenario", False),
    )
    db.add(assistant_msg)
    db.commit()

    return ChatReply(
        reply=result.get("reply", ""),
        triggered_fork=result.get("fork_scenario", False),
        fork_scenario_id=fork_scenario_id,
    )


@router.get("/runs/{run_id}/chat", response_model=list[ChatMessageResponse])
def get_chat_history(
    run_id: UUID,
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=500),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    run = db.get(SimulationRun, run_id)
    if not run:
        raise HTTPException(status_code=404, detail="Run not found")
    _check_run_ownership(run, current_user, db)

    messages = (
        db.query(ChatMessage)
        .filter(ChatMessage.run_id == run_id)
        .order_by(ChatMessage.created_at)
        .offset(skip)
        .limit(limit)
        .all()
    )
    return messages


def _build_fork_prompt(original_prompt: str, modification: str) -> str:
    return (
        f"{original_prompt}\n\n"
        f"Forked simulation directive: {modification}\n"
        "Treat this change as a new branch of the original scenario."
    )


def _fallback_config_from_world_state(world_state: dict, time_resolution: str) -> dict:
    actors = world_state.get("actors", [])
    countries = [
        {
            "iso_code": actor.get("country", {}).get("iso_code", "UNK"),
            "name": actor.get("country", {}).get("name", "Unknown"),
            "role": actor.get("role", "neutral"),
        }
        for actor in actors
    ]
    return {
        "valid": True,
        "countries": countries,
        "trigger_event": "Forked branch derived from prior simulation state",
        "conflict_type": "conventional_war",
        "geographic_scope": world_state.get(
            "geography", {"primary_theaters": ["Unknown"], "region": "Unknown"}
        ),
        "implied_alliances": [],
        "time_horizon_days": max(5, len(countries) * 4 or 5),
        "time_resolution": time_resolution or "day",
    }
