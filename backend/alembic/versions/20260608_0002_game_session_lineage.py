"""game session lineage and share_token

Revision ID: 20260608_0002
Revises: 20260608_0001
Create Date: 2026-06-08
"""

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

revision = "20260608_0002"
down_revision = "20260608_0001"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column(
        "game_sessions",
        sa.Column(
            "parent_session_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("game_sessions.id"),
            nullable=True,
        ),
    )
    op.add_column(
        "game_sessions",
        sa.Column(
            "branch_from_turn_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("game_turns.id"),
            nullable=True,
        ),
    )
    op.add_column(
        "game_sessions",
        sa.Column("share_token", sa.String(12), nullable=True),
    )
    op.add_column(
        "game_sessions",
        sa.Column("title", sa.String(256), nullable=True),
    )
    op.create_index(
        "ix_game_sessions_parent_session_id",
        "game_sessions",
        ["parent_session_id"],
    )
    op.create_index(
        "ix_game_sessions_share_token",
        "game_sessions",
        ["share_token"],
        unique=True,
    )


def downgrade() -> None:
    op.drop_index("ix_game_sessions_share_token", table_name="game_sessions")
    op.drop_index("ix_game_sessions_parent_session_id", table_name="game_sessions")
    op.drop_column("game_sessions", "title")
    op.drop_column("game_sessions", "share_token")
    op.drop_column("game_sessions", "branch_from_turn_id")
    op.drop_column("game_sessions", "parent_session_id")