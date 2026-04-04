import uuid
from datetime import datetime, timezone
from sqlalchemy import DateTime, String
from sqlalchemy.dialects.postgresql import UUID, JSONB
from sqlalchemy.orm import Mapped, mapped_column
from app.database import Base


class MilitaryBase(Base):
    """Military installations — air bases, naval bases, army posts, etc."""
    __tablename__ = "military_bases"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    name: Mapped[str] = mapped_column(String(255))
    country_iso: Mapped[str] = mapped_column(String(3), index=True)
    base_type: Mapped[str] = mapped_column(String(50))  # air_base, naval_base, army_post, joint
    branch: Mapped[str] = mapped_column(String(50))  # army, navy, air_force, marines, joint
    lat: Mapped[float] = mapped_column()
    lng: Mapped[float] = mapped_column()
    status: Mapped[str] = mapped_column(String(50), default="active")  # active, under_construction, decommissioned
    capacity: Mapped[int | None] = mapped_column(nullable=True)
    description: Mapped[str | None] = mapped_column(String(1000), nullable=True)
    metadata_json: Mapped[dict | None] = mapped_column(JSONB, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), onupdate=lambda: datetime.now(timezone.utc))
