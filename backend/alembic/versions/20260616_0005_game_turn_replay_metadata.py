"""add llm_model and prompt_hash to game_turns for replay metadata

Revision ID: 20260616_0005
Revises: 20260616_0004
"""

from alembic import op
import sqlalchemy as sa

revision = "20260616_0005"
down_revision = "20260616_0004"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column(
        "game_turns",
        sa.Column("llm_model", sa.String(length=128), nullable=True),
    )
    op.add_column(
        "game_turns",
        sa.Column("prompt_hash", sa.String(length=64), nullable=True),
    )


def downgrade() -> None:
    op.drop_column("game_turns", "prompt_hash")
    op.drop_column("game_turns", "llm_model")