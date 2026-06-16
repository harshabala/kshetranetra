"""add unique constraint on game_turns(session_id, turn_number) for decide idempotency

Revision ID: 20260616_0001
Revises: 20260609_0002
Create Date: 2026-06-16
"""

from alembic import op

revision = "20260616_0001"
down_revision = "20260609_0002"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_unique_constraint(
        "uq_game_turns_session_turn",
        "game_turns",
        ["session_id", "turn_number"],
    )


def downgrade() -> None:
    op.drop_constraint(
        "uq_game_turns_session_turn",
        "game_turns",
        type_="unique",
    )
