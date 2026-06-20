import uuid
from datetime import datetime, timezone

from sqlalchemy import DateTime, ForeignKey, Integer, String, Text
from sqlalchemy.dialects.postgresql import JSONB, UUID
from sqlalchemy.orm import Mapped, mapped_column

from app.database import Base

try:
    from geoalchemy2 import Geography
except ModuleNotFoundError:
    class Geography(Text):
        def __init__(self, *args, **kwargs):
            super().__init__()


class SimulationRun(Base):
    __tablename__ = "simulation_runs"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    scenario_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("scenarios.id"))
    run_number: Mapped[int] = mapped_column(Integer, default=1)
    total_steps: Mapped[int | None] = mapped_column(Integer, nullable=True)
    outcome_summary: Mapped[dict | None] = mapped_column(JSONB, nullable=True)
    llm_provider: Mapped[str | None] = mapped_column(String(100))
    started_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))
    completed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    share_token: Mapped[str | None] = mapped_column(String(12), nullable=True, unique=True, index=True)


class SimulationEvent(Base):
    __tablename__ = "simulation_events"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    run_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("simulation_runs.id"))
    step_number: Mapped[int] = mapped_column(Integer)
    event_type: Mapped[str] = mapped_column(String(50))  # movement, combat, diplomatic, supply, cyber, escalation
    description: Mapped[str] = mapped_column(Text)
    location: Mapped[str | None] = mapped_column(Geography("POINT", srid=4326), nullable=True)
    data: Mapped[dict | None] = mapped_column(JSONB, nullable=True)
    sim_time: Mapped[str] = mapped_column(String(50))  # "Day 7", "Day 3 14:00"
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))
