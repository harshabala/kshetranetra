"""batch_runs table

Revision ID: 20260606_0002
Revises: 20260606_0001
Create Date: 2026-06-06
"""

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

revision = "20260606_0002"
down_revision = "20260606_0001"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "batch_runs",
        sa.Column("id", postgresql.UUID(as_uuid=True), nullable=False, primary_key=True),
        sa.Column(
            "scenario_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("scenarios.id"),
            nullable=False,
        ),
        sa.Column(
            "user_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("users.id"),
            nullable=False,
        ),
        sa.Column("run_count", sa.Integer(), nullable=False, server_default="5"),
        sa.Column("status", sa.String(20), server_default="pending", nullable=False),
        sa.Column("child_run_ids", postgresql.JSONB(), server_default="[]", nullable=False),
        sa.Column("summary", postgresql.JSONB(), nullable=True),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.func.now(),
            nullable=False,
        ),
        sa.Column("completed_at", sa.DateTime(timezone=True), nullable=True),
    )
    op.create_index("ix_batch_runs_user_id", "batch_runs", ["user_id"])
    op.create_index("ix_batch_runs_scenario_id", "batch_runs", ["scenario_id"])


def downgrade() -> None:
    op.drop_index("ix_batch_runs_scenario_id", table_name="batch_runs")
    op.drop_index("ix_batch_runs_user_id", table_name="batch_runs")
    op.drop_table("batch_runs")