"""Security audit log model.

Records sensitive actions for post-hoc review. NEVER stores secrets
(passwords, raw API keys, JWTs). Detail is safe metadata only.
"""
from __future__ import annotations

import uuid
from datetime import datetime, timezone

from sqlalchemy import DateTime, ForeignKey, Index, String
from sqlalchemy.dialects.postgresql import JSONB, UUID
from sqlalchemy.orm import Mapped, mapped_column

from app.database import Base


class AuditLog(Base):
    __tablename__ = "audit_logs"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, default=uuid.uuid4
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        nullable=False,
    )
    # Nullable: failed logins, anonymous actions, or post-deletion SET NULL.
    user_id: Mapped[uuid.UUID | None] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("users.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )
    # Dot-namespaced action string, e.g. "auth.login", "admin.bulk_delete".
    action: Mapped[str] = mapped_column(String(128), nullable=False, index=True)
    # Safe metadata. NEVER store passwords / raw keys / tokens here.
    detail: Mapped[dict | None] = mapped_column(JSONB, nullable=True)
    # Network context
    ip: Mapped[str | None] = mapped_column(String(64), nullable=True)
    user_agent: Mapped[str | None] = mapped_column(String(512), nullable=True)

    __table_args__ = (
        # Composite index for the most common admin query: "show me recent rows".
        Index("ix_audit_logs_created_at_action", "created_at", "action"),
    )

    def __repr__(self) -> str:
        return (
            f"<AuditLog id={self.id} action={self.action!r} user_id={self.user_id}>"
        )
