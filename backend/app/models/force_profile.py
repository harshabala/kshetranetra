import uuid
from datetime import datetime, timezone

from sqlalchemy import DateTime, String, UniqueConstraint
from sqlalchemy.dialects.postgresql import UUID, JSONB
from sqlalchemy.orm import Mapped, mapped_column

from app.database import Base


class CountryForceProfile(Base):
    """Per-country force posture (air / naval / army) from seed or admin edits."""

    __tablename__ = "country_force_profiles"
    __table_args__ = (UniqueConstraint("country_iso", "branch", name="uq_force_profile_country_branch"),)

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    country_iso: Mapped[str] = mapped_column(String(3), index=True)
    branch: Mapped[str] = mapped_column(String(20))  # air, naval, army
    payload: Mapped[dict] = mapped_column(JSONB, default=dict)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(timezone.utc)
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc),
    )