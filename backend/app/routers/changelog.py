from datetime import datetime
from uuid import UUID

from fastapi import APIRouter, Depends, Query
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies.auth import get_current_user
from app.dependencies.ownership import get_owned_scenario
from app.models.user import User
from app.services.changelog import get_scenario_history

router = APIRouter(tags=["changelog"])


class ChangeLogEntryResponse(BaseModel):
    id: UUID
    scenario_id: UUID
    change_type: str
    description: str
    metadata: dict | None = None
    created_at: datetime

    model_config = {"from_attributes": True}

    @classmethod
    def from_orm_entry(cls, entry):
        return cls(
            id=entry.id,
            scenario_id=entry.scenario_id,
            change_type=entry.change_type,
            description=entry.description,
            metadata=entry.metadata_,
            created_at=entry.created_at,
        )


@router.get(
    "/scenarios/{scenario_id}/history",
    response_model=list[ChangeLogEntryResponse],
)
def get_history(
    scenario_id: UUID,
    limit: int = Query(50, ge=1, le=500),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Return the change history for a scenario, newest first."""
    get_owned_scenario(scenario_id, current_user, db)

    entries = get_scenario_history(db, scenario_id, limit=limit)
    return [ChangeLogEntryResponse.from_orm_entry(e) for e in entries]
