from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field


class ChatMessageCreate(BaseModel):
    message: str = Field(..., min_length=1, max_length=4000)


class ChatMessageResponse(BaseModel):
    id: UUID
    role: str
    content: str
    triggered_fork: bool
    fork_run_id: UUID | None
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class ChatReply(BaseModel):
    reply: str
    triggered_fork: bool
    fork_run_id: UUID | None = None
    fork_scenario_id: UUID | None = None
