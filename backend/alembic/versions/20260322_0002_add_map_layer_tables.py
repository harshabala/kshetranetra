"""add map layer tables

Revision ID: 20260322_0002
Revises: 20260322_0001
Create Date: 2026-03-22 00:01:00.000000
"""

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

# revision identifiers, used by Alembic.
revision = "20260322_0002"
down_revision = "20260322_0001"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "force_positions",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True, nullable=False),
        sa.Column("run_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("simulation_runs.id"), nullable=False),
        sa.Column("step_number", sa.Integer(), nullable=False),
        sa.Column("country_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("countries.id"), nullable=False),
        sa.Column("unit_type", sa.String(length=50), nullable=False),
        sa.Column("label", sa.String(length=200), nullable=False),
        sa.Column("latitude", sa.Float(), nullable=False),
        sa.Column("longitude", sa.Float(), nullable=False),
        sa.Column("strength", sa.Float(), nullable=False),
        sa.Column("status", sa.String(length=50), nullable=False),
        sa.Column("data", postgresql.JSONB(astext_type=sa.Text()), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.text("now()"), nullable=False),
    )

    op.create_table(
        "supply_lines",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True, nullable=False),
        sa.Column("run_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("simulation_runs.id"), nullable=False),
        sa.Column("step_number", sa.Integer(), nullable=False),
        sa.Column("country_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("countries.id"), nullable=False),
        sa.Column("from_lat", sa.Float(), nullable=False),
        sa.Column("from_lng", sa.Float(), nullable=False),
        sa.Column("to_lat", sa.Float(), nullable=False),
        sa.Column("to_lng", sa.Float(), nullable=False),
        sa.Column("label", sa.String(length=200), nullable=False),
        sa.Column("route_type", sa.String(length=50), nullable=False),
        sa.Column("status", sa.String(length=50), nullable=False),
        sa.Column("data", postgresql.JSONB(astext_type=sa.Text()), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.text("now()"), nullable=False),
    )

    op.create_table(
        "air_defense_zones",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True, nullable=False),
        sa.Column("run_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("simulation_runs.id"), nullable=False),
        sa.Column("step_number", sa.Integer(), nullable=False),
        sa.Column("country_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("countries.id"), nullable=False),
        sa.Column("center_lat", sa.Float(), nullable=False),
        sa.Column("center_lng", sa.Float(), nullable=False),
        sa.Column("radius_km", sa.Float(), nullable=False),
        sa.Column("system_name", sa.String(length=200), nullable=False),
        sa.Column("status", sa.String(length=50), nullable=False),
        sa.Column("data", postgresql.JSONB(astext_type=sa.Text()), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.text("now()"), nullable=False),
    )

    op.create_index("ix_force_positions_run_step", "force_positions", ["run_id", "step_number"])
    op.create_index("ix_supply_lines_run_step", "supply_lines", ["run_id", "step_number"])
    op.create_index("ix_air_defense_zones_run_step", "air_defense_zones", ["run_id", "step_number"])


def downgrade() -> None:
    op.drop_index("ix_air_defense_zones_run_step", table_name="air_defense_zones")
    op.drop_index("ix_supply_lines_run_step", table_name="supply_lines")
    op.drop_index("ix_force_positions_run_step", table_name="force_positions")
    op.drop_table("air_defense_zones")
    op.drop_table("supply_lines")
    op.drop_table("force_positions")
