"""add map_annotations table

Revision ID: 20260322_0006
Revises: 20260322_0005
Create Date: 2026-03-22 00:06:00.000000
"""

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects.postgresql import UUID

revision = "20260322_0006"
down_revision = "20260322_0005"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "map_annotations",
        sa.Column("id", UUID(as_uuid=True), primary_key=True),
        sa.Column("run_id", UUID(as_uuid=True), sa.ForeignKey("simulation_runs.id"), nullable=False),
        sa.Column("latitude", sa.Float, nullable=False),
        sa.Column("longitude", sa.Float, nullable=False),
        sa.Column("title", sa.String(200), nullable=False),
        sa.Column("content", sa.Text, nullable=False),
        sa.Column("annotation_type", sa.String(50), server_default="note", nullable=False),
        sa.Column("color", sa.String(20), server_default="#00ff41", nullable=False),
        sa.Column("icon", sa.String(50), server_default="pin", nullable=False),
        sa.Column("step_number", sa.Integer, nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
    )
    op.create_index("ix_map_annotations_run_id", "map_annotations", ["run_id"])


def downgrade() -> None:
    op.drop_index("ix_map_annotations_run_id", table_name="map_annotations")
    op.drop_table("map_annotations")
