import uuid
from datetime import datetime, timezone
from sqlalchemy import DateTime, Float, Integer, String, Text
from sqlalchemy.dialects.postgresql import UUID, JSONB
from sqlalchemy.orm import Mapped, mapped_column
from app.database import Base


class Weapon(Base):
    """Weapons systems — missiles, UAVs, hypersonic platforms, etc."""
    __tablename__ = "weapons"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    name: Mapped[str] = mapped_column(String(255))
    weapon_type: Mapped[str] = mapped_column(String(100), index=True)  # missile, uav, hypersonic, artillery, etc.
    category: Mapped[str] = mapped_column(String(100))  # ballistic, cruise, anti-ship, SAM, etc.
    country_iso: Mapped[str] = mapped_column(String(3), index=True)
    range_km: Mapped[float | None] = mapped_column(Float, nullable=True)
    payload_kg: Mapped[float | None] = mapped_column(Float, nullable=True)
    speed_mach: Mapped[float | None] = mapped_column(Float, nullable=True)
    guidance: Mapped[str | None] = mapped_column(String(100), nullable=True)
    warhead_type: Mapped[str | None] = mapped_column(String(100), nullable=True)  # conventional, nuclear, thermobaric
    status: Mapped[str] = mapped_column(String(50), default="operational")
    quantity: Mapped[int | None] = mapped_column(Integer, nullable=True)
    year_inducted: Mapped[int | None] = mapped_column(Integer, nullable=True)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    specs: Mapped[dict | None] = mapped_column(JSONB, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), onupdate=lambda: datetime.now(timezone.utc))
