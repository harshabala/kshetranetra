import uuid
from datetime import datetime, timezone

from sqlalchemy import CheckConstraint, DateTime, ForeignKey, ForeignKeyConstraint, Index, Integer, String, Text, UniqueConstraint
from sqlalchemy.dialects.postgresql import JSONB, UUID
from sqlalchemy.orm import Mapped, mapped_column

from app.database import Base


class GameSession(Base):
    __tablename__ = "game_sessions"
    __table_args__ = (
        ForeignKeyConstraint(
            ["scenario_pack_slug", "scenario_pack_version"],
            ["scenario_packs.slug", "scenario_packs.version"],
            name="fk_game_sessions_scenario_pack_ref",
        ),
        CheckConstraint(
            "(scenario_pack_slug IS NULL AND scenario_pack_version IS NULL) OR "
            "(scenario_pack_slug IS NOT NULL AND scenario_pack_version IS NOT NULL)",
            name="ck_game_sessions_scenario_pack_ref_complete",
        ),
        Index("ix_game_sessions_scenario_pack", "scenario_pack_slug", "scenario_pack_version"),
    )

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, default=uuid.uuid4
    )
    user_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("users.id"), index=True
    )
    scenario_id: Mapped[uuid.UUID | None] = mapped_column(
        UUID(as_uuid=True), ForeignKey("scenarios.id"), nullable=True
    )
    # Nullable during migration so legacy preset sessions remain replayable.
    scenario_pack_slug: Mapped[str | None] = mapped_column(String(128), nullable=True)
    scenario_pack_version: Mapped[int | None] = mapped_column(Integer, nullable=True)
    player_side: Mapped[str] = mapped_column(String(3))
    status: Mapped[str] = mapped_column(String(20), default="active")
    current_turn: Mapped[int] = mapped_column(Integer, default=0)
    parent_session_id: Mapped[uuid.UUID | None] = mapped_column(
        UUID(as_uuid=True), ForeignKey("game_sessions.id"), nullable=True, index=True
    )
    branch_from_turn_id: Mapped[uuid.UUID | None] = mapped_column(
        UUID(as_uuid=True), ForeignKey("game_turns.id"), nullable=True
    )
    share_token: Mapped[str | None] = mapped_column(String(12), nullable=True, unique=True, index=True)
    title: Mapped[str | None] = mapped_column(String(256), nullable=True)
    outcome: Mapped[str | None] = mapped_column(String(20), nullable=True)
    final_score: Mapped[int | None] = mapped_column(Integer, nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(timezone.utc)
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc),
    )


class GameTurn(Base):
    __tablename__ = "game_turns"
    __table_args__ = (
        UniqueConstraint("session_id", "turn_number", name="uq_game_turns_session_turn"),
    )

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, default=uuid.uuid4
    )
    session_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("game_sessions.id"), index=True
    )
    turn_number: Mapped[int] = mapped_column(Integer)
    parent_turn_id: Mapped[uuid.UUID | None] = mapped_column(
        UUID(as_uuid=True), ForeignKey("game_turns.id"), nullable=True, index=True
    )
    scene: Mapped[dict] = mapped_column(JSONB)
    player_decision: Mapped[str | None] = mapped_column(Text, nullable=True)
    resolved_state: Mapped[dict | None] = mapped_column(JSONB, nullable=True)
    llm_model: Mapped[str | None] = mapped_column(String(128), nullable=True)
    prompt_hash: Mapped[str | None] = mapped_column(String(64), nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(timezone.utc)
    )
