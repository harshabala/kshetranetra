import uuid
from datetime import datetime, timezone
from sqlalchemy import BigInteger, DateTime, Integer, String, Text
from sqlalchemy.dialects.postgresql import UUID, JSONB, ARRAY
from sqlalchemy.orm import Mapped, mapped_column
from app.database import Base


class IntelligenceAgency(Base):
    """Intelligence and espionage agencies."""
    __tablename__ = "intelligence_agencies"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    name: Mapped[str] = mapped_column(String(255))
    acronym: Mapped[str | None] = mapped_column(String(20), nullable=True)
    country_iso: Mapped[str] = mapped_column(String(3), index=True)
    agency_type: Mapped[str] = mapped_column(String(100))  # signals, human, military, domestic, foreign
    focus_areas: Mapped[list | None] = mapped_column(ARRAY(String), nullable=True)
    personnel_est: Mapped[int | None] = mapped_column(Integer, nullable=True)
    # BIGINT in the migrated schema: agency budgets exceed 2^31 USD.
    budget_usd: Mapped[int | None] = mapped_column(BigInteger, nullable=True)
    founded_year: Mapped[int | None] = mapped_column(Integer, nullable=True)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    capabilities: Mapped[dict | None] = mapped_column(JSONB, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), onupdate=lambda: datetime.now(timezone.utc))
