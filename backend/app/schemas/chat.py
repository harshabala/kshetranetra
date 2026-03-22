from datetime import datetime
from uuid import UUID

from pydantic import BaseModel


class ChatMessageCreate(BaseModel):
    message: str


class ChatMessageResponse(BaseModel):
    id: UUID
    role: str
    content: str
    triggered_fork: bool
    fork_run_id: UUID | None
    created_at: datetime

    class Config:
        from_attributes = True


class ChatReply(BaseModel):
    reply: str
    triggered_fork: bool
    fork_run_id: UUID | None = None
