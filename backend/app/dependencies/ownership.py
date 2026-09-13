from uuid import UUID

from fastapi import HTTPException
from sqlalchemy.orm import Session

from app.models.batch_run import BatchRun
from app.models.game_session import GameSession
from app.models.scenario import Scenario
from app.models.simulation import SimulationRun
from app.models.user import User


def check_scenario_ownership(scenario: Scenario, user: User) -> None:
    """Ensure the user may access this scenario (admins bypass)."""
    if user.role == "admin":
        return
    if scenario.user_id is None:
        raise HTTPException(
            status_code=403,
            detail="Scenario has no owner; access denied",
        )
    if str(scenario.user_id) != str(user.id):
        raise HTTPException(
            status_code=403,
            detail="Not authorized to access this scenario",
        )


def check_run_ownership(run: SimulationRun, user: User, db: Session) -> None:
    """Ensure the user may access this run via its parent scenario."""
    scenario = db.get(Scenario, run.scenario_id)
    if not scenario:
        raise HTTPException(status_code=404, detail="Scenario not found")
    check_scenario_ownership(scenario, user)


def get_owned_scenario(scenario_id: UUID, user: User, db: Session) -> Scenario:
    scenario = db.get(Scenario, scenario_id)
    if not scenario:
        raise HTTPException(status_code=404, detail="Scenario not found")
    check_scenario_ownership(scenario, user)
    return scenario


def get_owned_run(run_id: UUID, user: User, db: Session) -> SimulationRun:
    run = db.get(SimulationRun, run_id)
    if not run:
        raise HTTPException(status_code=404, detail="Run not found")
    check_run_ownership(run, user, db)
    return run


def check_batch_run_ownership(batch_run: BatchRun, user: User) -> None:
    """Ensure the user may access this batch run (admins bypass)."""
    if user.role == "admin":
        return
    if str(batch_run.user_id) != str(user.id):
        raise HTTPException(
            status_code=403,
            detail="Not authorized to access this batch run",
        )


def get_owned_batch_run(batch_run_id: UUID, user: User, db: Session) -> BatchRun:
    batch_run = db.get(BatchRun, batch_run_id)
    if not batch_run:
        raise HTTPException(status_code=404, detail="Batch run not found")
    check_batch_run_ownership(batch_run, user)
    return batch_run


def check_game_session_ownership(session: GameSession, user: User) -> None:
    """Ensure the user may access this wargame session (admins bypass)."""
    if user.role == "admin":
        return
    if str(session.user_id) != str(user.id):
        raise HTTPException(
            status_code=403,
            detail="Not authorized to access this game session",
        )


def get_owned_game_session(session_id: UUID, user: User, db: Session) -> GameSession:
    session = db.get(GameSession, session_id)
    if not session:
        raise HTTPException(status_code=404, detail="Game session not found")
    check_game_session_ownership(session, user)
    return session


def get_owner_only_game_session(session_id: UUID, user: User, db: Session) -> GameSession:
    """Return a wargame session only to its participant, without an admin bypass."""
    session = get_owned_game_session(session_id, user, db)
    if str(session.user_id) != str(user.id):
        raise HTTPException(
            status_code=403,
            detail="Not authorized to access this game session",
        )
    return session
