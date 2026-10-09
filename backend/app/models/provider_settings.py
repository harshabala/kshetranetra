"""Admin-set provider configuration shared by every worker process."""

from __future__ import annotations

from datetime import datetime, timezone

from sqlalchemy import JSON, DateTime, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column

from app.database import Base


class ProviderSettings(Base):
    """One row per settings kind ("llm", "media").

    ``payload`` holds non-secret fields. Provider API keys live only in
    ``encrypted_secrets`` (Fernet, key from SETTINGS_ENCRYPTION_KEY).
    ``version`` increments on every write so worker caches can detect changes
    with a single cheap query.
    """

    __tablename__ = "provider_settings"

    kind: Mapped[str] = mapped_column(String(16), primary_key=True)
    version: Mapped[int] = mapped_column(Integer, nullable=False, default=1)
    payload: Mapped[dict] = mapped_column(JSON, nullable=False, default=dict)
    encrypted_secrets: Mapped[str | None] = mapped_column(Text, nullable=True)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc),
    )
