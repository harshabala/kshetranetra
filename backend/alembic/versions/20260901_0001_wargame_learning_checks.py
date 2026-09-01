"""Persist server-scored learning checks for completed tutorial sessions.

Revision ID: 20260901_0001
Revises: 20260716_0002
"""

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql


revision = "20260901_0001"
down_revision = "20260716_0002"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column(
        "game_sessions",
        sa.Column(
            "is_tutorial",
            sa.Boolean(),
            nullable=False,
            server_default=sa.false(),
        ),
    )
    op.create_table(
        "wargame_learning_checks",
        sa.Column("id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column(
            "session_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("game_sessions.id", ondelete="CASCADE"),
            nullable=False,
        ),
        sa.Column("selected_answer_id", sa.String(length=160), nullable=False),
        sa.Column("is_correct", sa.Boolean(), nullable=False),
        sa.Column("reflection", sa.String(length=2000), nullable=True),
        sa.Column("scenario_pack_slug", sa.String(length=128), nullable=False),
        sa.Column("scenario_pack_version", sa.Integer(), nullable=False),
        sa.Column(
            "submitted_at",
            sa.DateTime(timezone=True),
            nullable=False,
            server_default=sa.func.now(),
        ),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("session_id", name="uq_wargame_learning_checks_session"),
    )
    op.create_index(
        "ix_wargame_learning_checks_session_id",
        "wargame_learning_checks",
        ["session_id"],
    )
    op.create_index(
        "ix_wargame_learning_checks_pack",
        "wargame_learning_checks",
        ["scenario_pack_slug", "scenario_pack_version"],
    )


def downgrade() -> None:
    op.drop_index(
        "ix_wargame_learning_checks_pack",
        table_name="wargame_learning_checks",
    )
    op.drop_index(
        "ix_wargame_learning_checks_session_id",
        table_name="wargame_learning_checks",
    )
    op.drop_table("wargame_learning_checks")
    op.drop_column("game_sessions", "is_tutorial")
