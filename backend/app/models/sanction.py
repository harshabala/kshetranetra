import uuid
from datetime import datetime, timezone
from sqlalchemy import DateTime, String, Text
from sqlalchemy.dialects.postgresql import UUID, JSONB, ARRAY
from sqlalchemy.orm import Mapped, mapped_column
from app.database import Base


class Sanction(Base):
    """International sanctions and embargoes."""
    __tablename__ = "sanctions"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    name: Mapped[str] = mapped_column(String(255))
    sanction_type: Mapped[str] = mapped_column(String(100))  # economic, trade, arms_embargo, travel_ban, financial
    imposing_entity: Mapped[str] = mapped_column(String(255))  # UN, EU, US, etc.
    target_countries: Mapped[list] = mapped_column(ARRAY(String), default=list)
    target_entities: Mapped[list | None] = mapped_column(ARRAY(String), nullable=True)
    start_date: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    end_date: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    status: Mapped[str] = mapped_column(String(50), default="active")  # active, lifted, modified, expired
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    impact_assessment: Mapped[dict | None] = mapped_column(JSONB, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), onupdate=lambda: datetime.now(timezone.utc))
