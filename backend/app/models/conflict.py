import uuid
from datetime import datetime, timezone
from sqlalchemy import DateTime, Float, Integer, String, Text
from sqlalchemy.dialects.postgresql import UUID, JSONB, ARRAY
from sqlalchemy.orm import Mapped, mapped_column
from app.database import Base


class ActiveConflict(Base):
    """Active armed conflicts and insurgencies worldwide."""
    __tablename__ = "active_conflicts"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    name: Mapped[str] = mapped_column(String(255))
    conflict_type: Mapped[str] = mapped_column(String(100))  # civil_war, interstate, insurgency, territorial
    region: Mapped[str] = mapped_column(String(100))
    start_year: Mapped[int] = mapped_column(Integer)
    parties: Mapped[dict] = mapped_column(JSONB)  # [{name, type, backers}]
    casualties_military: Mapped[int | None] = mapped_column(Integer, nullable=True)
    casualties_civilian: Mapped[int | None] = mapped_column(Integer, nullable=True)
    displaced: Mapped[int | None] = mapped_column(Integer, nullable=True)
    territory_affected_km2: Mapped[float | None] = mapped_column(Float, nullable=True)
    intensity: Mapped[str] = mapped_column(String(20))  # low, medium, high
    lat: Mapped[float | None] = mapped_column(Float, nullable=True)
    lng: Mapped[float | None] = mapped_column(Float, nullable=True)
    international_involvement: Mapped[list | None] = mapped_column(ARRAY(String), nullable=True)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    last_updated: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))
