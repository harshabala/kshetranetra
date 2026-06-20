"""add share_token to simulation_runs

Revision ID: 20260322_0003
Revises: 20260322_0002
Create Date: 2026-03-22 00:02:00.000000
"""

from alembic import op
import sqlalchemy as sa

# revision identifiers, used by Alembic.
revision = "20260322_0003"
down_revision = "20260322_0002"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column(
        "simulation_runs",
        sa.Column("share_token", sa.String(12), nullable=True),
    )
    op.create_index(
        "ix_simulation_runs_share_token",
        "simulation_runs",
        ["share_token"],
        unique=True,
    )


def downgrade() -> None:
    op.drop_index("ix_simulation_runs_share_token", table_name="simulation_runs")
    op.drop_column("simulation_runs", "share_token")
