"""add scenario_templates table

Revision ID: 20260322_0007
Revises: 20260322_0005
Create Date: 2026-03-22 00:07:00.000000
"""

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects.postgresql import JSONB, UUID

# revision identifiers, used by Alembic.
revision = "20260322_0007"
down_revision = "20260322_0005"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "scenario_templates",
        sa.Column("id", UUID(as_uuid=True), primary_key=True),
        sa.Column("name", sa.String(200), nullable=False),
        sa.Column("description", sa.Text(), nullable=True),
        sa.Column("prompt_text", sa.Text(), nullable=False),
        sa.Column("time_resolution", sa.String(20), server_default="day"),
        sa.Column("tags", JSONB, server_default="[]"),
        sa.Column("is_builtin", sa.Boolean(), server_default="false"),
        sa.Column("use_count", sa.Integer(), server_default="0"),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now()),
    )


def downgrade() -> None:
    op.drop_table("scenario_templates")
