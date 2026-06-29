import uuid
from datetime import date, datetime, timezone

from sqlalchemy import Date, DateTime, Float, String, Text
from sqlalchemy.dialects.postgresql import JSONB, UUID
from sqlalchemy.orm import Mapped, mapped_column

from app.database import Base


class OSINTEvent(Base):
    __tablename__ = "osint_events"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    event_id_external: Mapped[str | None] = mapped_column(String(200), nullable=True)
    event_date: Mapped[date] = mapped_column(Date, nullable=False)
    
    # "flight", "vessel", "thermal", "weather", "humanitarian"
    event_type: Mapped[str] = mapped_column(String(50), nullable=False)
    
    # "opensky", "aishub", "firms", "openmeteo", "reliefweb"
    source_dataset: Mapped[str] = mapped_column(String(50), nullable=False)
    
    country: Mapped[str | None] = mapped_column(String(3), nullable=True)  # ISO3 if applicable
    location_name: Mapped[str | None] = mapped_column(String(300), nullable=True)
    latitude: Mapped[float | None] = mapped_column(Float, nullable=True)
    longitude: Mapped[float | None] = mapped_column(Float, nullable=True)
    
    # Text summary suitable for LLM injection
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    
    source_url: Mapped[str | None] = mapped_column(Text, nullable=True)
    
    # Full original record with specific attributes (e.g. altitude, brightness, wind_speed)
    raw_data: Mapped[dict | None] = mapped_column(JSONB, default=dict)
    
    fetched_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))
