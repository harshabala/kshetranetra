from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.chat import ChatMessage
from app.models.scenario import Scenario
from app.models.simulation import SimulationEvent, SimulationRun
from app.schemas.chat import ChatMessageCreate, ChatMessageResponse, ChatReply
from app.services.research_agent import ResearchAgent

router = APIRouter(tags=["chat"])


@router.post("/runs/{run_id}/chat", response_model=ChatReply)
def chat_with_simulation(run_id: UUID, body: ChatMessageCreate, db: Session = Depends(get_db)):
    run = db.get(SimulationRun, run_id)
    if not run:
        raise HTTPException(status_code=404, detail="Run not found")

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
    )


@router.get("/runs/{run_id}/chat", response_model=list[ChatMessageResponse])
def get_chat_history(run_id: UUID, db: Session = Depends(get_db)):
    messages = (
        db.query(ChatMessage)
        .filter(ChatMessage.run_id == run_id)
        .order_by(ChatMessage.created_at)
        .all()
    )
    return messages
