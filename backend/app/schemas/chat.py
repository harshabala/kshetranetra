from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, ConfigDict


class ChatMessageCreate(BaseModel):
    message: str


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
