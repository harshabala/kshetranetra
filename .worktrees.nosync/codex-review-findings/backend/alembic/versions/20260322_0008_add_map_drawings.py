"""add map_drawings table

Revision ID: 20260322_0008
Revises: 20260322_0007
Create Date: 2026-03-22 00:08:00.000000
"""

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects.postgresql import JSONB, UUID

# revision identifiers, used by Alembic.
revision = "20260322_0008"
down_revision = "20260322_0007"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "map_drawings",
        sa.Column("id", UUID(as_uuid=True), primary_key=True),
        sa.Column("run_id", UUID(as_uuid=True), sa.ForeignKey("simulation_runs.id"), nullable=False),
        sa.Column("drawing_type", sa.String(20), nullable=False),
        sa.Column("coordinates", JSONB, nullable=False),
        sa.Column("label", sa.String(200), nullable=True),
        sa.Column("color", sa.String(20), server_default="#00ff41"),
        sa.Column("stroke_width", sa.Integer(), server_default="2"),
        sa.Column("fill_opacity", sa.Float(), server_default="0.15"),
        sa.Column("step_number", sa.Integer(), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now()),
    )


def downgrade() -> None:
    op.drop_table("map_drawings")
