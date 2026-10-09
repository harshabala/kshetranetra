import uuid
from datetime import datetime, timezone

from sqlalchemy import DateTime, Float, ForeignKey, Index, Integer, String
from sqlalchemy.dialects.postgresql import JSONB, UUID
from sqlalchemy.orm import Mapped, mapped_column

from app.database import Base


class ForcePosition(Base):
    __tablename__ = "force_positions"
    __table_args__ = (Index("ix_force_positions_run_step", "run_id", "step_number"),)

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    run_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("simulation_runs.id"))
    step_number: Mapped[int] = mapped_column(Integer)
    country_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("countries.id"))
    unit_type: Mapped[str] = mapped_column(String(50))  # army, navy, air_force, missile
    label: Mapped[str] = mapped_column(String(200))  # e.g. "5th Fleet", "Eastern Command"
    latitude: Mapped[float] = mapped_column(Float)
    longitude: Mapped[float] = mapped_column(Float)
    strength: Mapped[float] = mapped_column(Float)  # 0.0 to 1.0, relative combat power
    status: Mapped[str] = mapped_column(String(50))  # deployed, moving, engaged, destroyed
    data: Mapped[dict | None] = mapped_column(JSONB, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))


class SupplyLine(Base):
    __tablename__ = "supply_lines"
    __table_args__ = (Index("ix_supply_lines_run_step", "run_id", "step_number"),)

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    run_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("simulation_runs.id"))
    step_number: Mapped[int] = mapped_column(Integer)
    country_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("countries.id"))
    from_lat: Mapped[float] = mapped_column(Float)
    from_lng: Mapped[float] = mapped_column(Float)
    to_lat: Mapped[float] = mapped_column(Float)
    to_lng: Mapped[float] = mapped_column(Float)
    label: Mapped[str] = mapped_column(String(200))
    route_type: Mapped[str] = mapped_column(String(50))  # land, sea, air
    status: Mapped[str] = mapped_column(String(50))  # active, disrupted, destroyed
    data: Mapped[dict | None] = mapped_column(JSONB, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))


class AirDefenseZone(Base):
    __tablename__ = "air_defense_zones"
    __table_args__ = (Index("ix_air_defense_zones_run_step", "run_id", "step_number"),)

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    run_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("simulation_runs.id"))
    step_number: Mapped[int] = mapped_column(Integer)
    country_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("countries.id"))
    center_lat: Mapped[float] = mapped_column(Float)
    center_lng: Mapped[float] = mapped_column(Float)
    radius_km: Mapped[float] = mapped_column(Float)
    system_name: Mapped[str] = mapped_column(String(200))  # e.g. "S-400", "THAAD"
    status: Mapped[str] = mapped_column(String(50))  # active, degraded, destroyed
    data: Mapped[dict | None] = mapped_column(JSONB, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))
