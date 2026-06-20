import uuid
from datetime import datetime, timezone

from sqlalchemy import DateTime, String, Text
from sqlalchemy.dialects.postgresql import JSONB, UUID
from sqlalchemy.orm import Mapped, mapped_column

from app.database import Base


class Scenario(Base):
    __tablename__ = "scenarios"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id: Mapped[uuid.UUID | None] = mapped_column(UUID(as_uuid=True), nullable=True)
    prompt_text: Mapped[str] = mapped_column(Text)
    world_state_snapshot: Mapped[dict | None] = mapped_column(JSONB, nullable=True)
    time_resolution: Mapped[str] = mapped_column(String(10), default="day")  # hour, day
    status: Mapped[str] = mapped_column(String(20), default="draft")  # draft, enriching, ready, running, complete
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))
