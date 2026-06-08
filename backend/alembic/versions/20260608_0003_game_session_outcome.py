"""game session outcome and final_score

Revision ID: 20260608_0003
Revises: 20260608_0002
Create Date: 2026-06-08
"""

from alembic import op
import sqlalchemy as sa

revision = "20260608_0003"
down_revision = "20260608_0002"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column(
        "game_sessions",
        sa.Column("outcome", sa.String(20), nullable=True),
    )
    op.add_column(
        "game_sessions",
        sa.Column("final_score", sa.Integer(), nullable=True),
    )


def downgrade() -> None:
    op.drop_column("game_sessions", "final_score")
    op.drop_column("game_sessions", "outcome")