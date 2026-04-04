import uuid
from datetime import datetime, timezone
from sqlalchemy import DateTime, Float, String, Text
from sqlalchemy.dialects.postgresql import UUID, JSONB, ARRAY
from sqlalchemy.orm import Mapped, mapped_column
from app.database import Base


class SupplyChainNode(Base):
    """Strategic supply chain nodes — ports, logistics hubs, chokepoints."""
    __tablename__ = "supply_chain_nodes"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    name: Mapped[str] = mapped_column(String(255))
    node_type: Mapped[str] = mapped_column(String(100), index=True)  # port, hub, chokepoint, refinery, pipeline
    country_iso: Mapped[str | None] = mapped_column(String(3), nullable=True, index=True)
    lat: Mapped[float] = mapped_column(Float)
    lng: Mapped[float] = mapped_column(Float)
    strategic_value: Mapped[str] = mapped_column(String(20), default="medium")  # low, medium, high, critical
    throughput: Mapped[str | None] = mapped_column(String(255), nullable=True)
    connected_routes: Mapped[list | None] = mapped_column(ARRAY(String), nullable=True)
    vulnerabilities: Mapped[dict | None] = mapped_column(JSONB, nullable=True)
    status: Mapped[str] = mapped_column(String(50), default="operational")
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), onupdate=lambda: datetime.now(timezone.utc))
