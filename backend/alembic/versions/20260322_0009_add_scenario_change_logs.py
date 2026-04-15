"""add scenario_change_logs table

Revision ID: 20260322_0009
Revises: 20260322_0008
Create Date: 2026-03-22 00:09:00.000000
"""

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects.postgresql import JSONB, UUID

# revision identifiers, used by Alembic.
revision = "20260322_0009"
down_revision = "20260322_0008"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "scenario_change_logs",
        sa.Column("id", UUID(as_uuid=True), primary_key=True),
        sa.Column("scenario_id", UUID(as_uuid=True), sa.ForeignKey("scenarios.id"), nullable=False, index=True),
        sa.Column("change_type", sa.String(50), nullable=False),
        sa.Column("description", sa.Text(), nullable=False),
        sa.Column("metadata", JSONB, nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now()),
    )


def downgrade() -> None:
    op.drop_table("scenario_change_logs")
