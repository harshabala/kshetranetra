"""initial schema

Revision ID: 20260322_0001
Revises: 
Create Date: 2026-03-22 00:00:00.000000
"""

from alembic import op
import sqlalchemy as sa
from geoalchemy2 import Geography
from sqlalchemy.dialects import postgresql

# revision identifiers, used by Alembic.
revision = "20260322_0001"
down_revision = None
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.execute("CREATE EXTENSION IF NOT EXISTS postgis")

    op.create_table(
        "scenarios",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True, nullable=False),
        sa.Column("user_id", postgresql.UUID(as_uuid=True), nullable=True),
        sa.Column("prompt_text", sa.Text(), nullable=False),
        sa.Column("world_state_snapshot", postgresql.JSONB(astext_type=sa.Text()), nullable=True),
        sa.Column("time_resolution", sa.String(length=10), nullable=False),
        sa.Column("status", sa.String(length=20), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
    )

    op.create_table(
        "countries",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True, nullable=False),
        sa.Column("name", sa.String(length=255), nullable=False),
        sa.Column("iso_code", sa.String(length=3), nullable=False),
        sa.Column("region", sa.String(length=255), nullable=True),
        sa.Column("gdp_usd", sa.Float(), nullable=True),
        sa.Column("defense_budget_usd", sa.Float(), nullable=True),
        sa.Column("political_alignment", sa.String(length=255), nullable=True),
        sa.Column("population", sa.Integer(), nullable=True),
        sa.Column("valid_from", sa.DateTime(timezone=True), nullable=False),
        sa.Column("valid_to", sa.DateTime(timezone=True), nullable=True),
        sa.Column("is_current", sa.Boolean(), nullable=False),
        sa.Column("source", sa.String(length=100), nullable=True),
    )

    op.create_table(
        "data_ingestion_log",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True, nullable=False),
        sa.Column("source", sa.String(length=100), nullable=False),
        sa.Column("entity_type", sa.String(length=100), nullable=False),
        sa.Column("last_pulled_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("records_updated", sa.Integer(), nullable=False),
        sa.Column("status", sa.String(length=20), nullable=False),
    )

    op.create_table(
        "simulation_runs",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True, nullable=False),
        sa.Column("scenario_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("scenarios.id"), nullable=False),
        sa.Column("run_number", sa.Integer(), nullable=False),
        sa.Column("total_steps", sa.Integer(), nullable=True),
        sa.Column("outcome_summary", postgresql.JSONB(astext_type=sa.Text()), nullable=True),
        sa.Column("llm_provider", sa.String(length=100), nullable=True),
        sa.Column("started_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("completed_at", sa.DateTime(timezone=True), nullable=True),
    )

    op.create_table(
        "country_relationships",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True, nullable=False),
        sa.Column("country_a_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("countries.id"), nullable=False),
        sa.Column("country_b_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("countries.id"), nullable=False),
        sa.Column("rel_type", sa.String(length=50), nullable=False),
        sa.Column("strength", sa.Float(), nullable=True),
        sa.Column("hostility_score", sa.Float(), nullable=True),
        sa.Column("dependency_type", sa.String(length=100), nullable=True),
        sa.Column("valid_from", sa.DateTime(timezone=True), nullable=False),
        sa.Column("valid_to", sa.DateTime(timezone=True), nullable=True),
        sa.Column("is_current", sa.Boolean(), nullable=False),
        sa.Column("source", sa.String(length=100), nullable=True),
    )

    op.create_table(
        "military_inventory",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True, nullable=False),
        sa.Column("country_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("countries.id"), nullable=False),
        sa.Column("domain", sa.String(length=50), nullable=False),
        sa.Column("category", sa.String(length=100), nullable=False),
        sa.Column("equipment_name", sa.String(length=255), nullable=False),
        sa.Column("count", sa.Integer(), nullable=False),
        sa.Column("quality_score", sa.Float(), nullable=True),
        sa.Column("valid_from", sa.DateTime(timezone=True), nullable=False),
        sa.Column("valid_to", sa.DateTime(timezone=True), nullable=True),
        sa.Column("is_current", sa.Boolean(), nullable=False),
        sa.Column("source", sa.String(length=100), nullable=True),
    )

    op.create_table(
        "chat_messages",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True, nullable=False),
        sa.Column("run_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("simulation_runs.id"), nullable=False),
        sa.Column("role", sa.String(length=20), nullable=False),
        sa.Column("content", sa.Text(), nullable=False),
        sa.Column("triggered_fork", sa.Boolean(), nullable=False),
        sa.Column("fork_run_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("simulation_runs.id"), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
    )

    op.create_table(
        "user_notes",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True, nullable=False),
        sa.Column("scenario_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("scenarios.id"), nullable=True),
        sa.Column("run_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("simulation_runs.id"), nullable=True),
        sa.Column("step_number", sa.Integer(), nullable=True),
        sa.Column("content", sa.Text(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
    )

    op.create_table(
        "simulation_events",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True, nullable=False),
        sa.Column("run_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("simulation_runs.id"), nullable=False),
        sa.Column("step_number", sa.Integer(), nullable=False),
        sa.Column("event_type", sa.String(length=50), nullable=False),
        sa.Column("description", sa.Text(), nullable=False),
        sa.Column("location", Geography("POINT", srid=4326), nullable=True),
        sa.Column("data", postgresql.JSONB(astext_type=sa.Text()), nullable=True),
        sa.Column("sim_time", sa.String(length=50), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
    )

    op.create_index("ix_countries_iso_code", "countries", ["iso_code"])
    op.create_index("ix_countries_is_current", "countries", ["is_current"])
    op.create_index("ix_military_inventory_is_current", "military_inventory", ["is_current"])
    op.create_index("ix_country_relationships_is_current", "country_relationships", ["is_current"])


def downgrade() -> None:
    op.drop_index("ix_country_relationships_is_current", table_name="country_relationships")
    op.drop_index("ix_military_inventory_is_current", table_name="military_inventory")
    op.drop_index("ix_countries_is_current", table_name="countries")
    op.drop_index("ix_countries_iso_code", table_name="countries")
    op.drop_table("simulation_events")
    op.drop_table("user_notes")
    op.drop_table("chat_messages")
    op.drop_table("military_inventory")
    op.drop_table("country_relationships")
    op.drop_table("simulation_runs")
    op.drop_table("data_ingestion_log")
    op.drop_table("countries")
    op.drop_table("scenarios")
