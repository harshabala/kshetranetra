"""add domain tables for editable seed data

Revision ID: 20260405_0003
Revises: 20260405_0002
Create Date: 2026-04-05 01:00:00.000000
"""

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

revision = "20260405_0003"
down_revision = "20260405_0002"
branch_labels = None
depends_on = None


def upgrade() -> None:
    # Military Bases
    op.create_table(
        "military_bases",
        sa.Column("id", postgresql.UUID(as_uuid=True), nullable=False, primary_key=True),
        sa.Column("name", sa.String(255), nullable=False),
        sa.Column("country_iso", sa.String(3), nullable=False),
        sa.Column("base_type", sa.String(50), nullable=False),
        sa.Column("branch", sa.String(50), nullable=False),
        sa.Column("lat", sa.Float, nullable=False),
        sa.Column("lng", sa.Float, nullable=False),
        sa.Column("status", sa.String(50), server_default="active"),
        sa.Column("capacity", sa.Integer, nullable=True),
        sa.Column("description", sa.String(1000), nullable=True),
        sa.Column("metadata_json", postgresql.JSONB, nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.func.now()),
    )
    op.create_index("ix_military_bases_country_iso", "military_bases", ["country_iso"])

    # Weapons
    op.create_table(
        "weapons",
        sa.Column("id", postgresql.UUID(as_uuid=True), nullable=False, primary_key=True),
        sa.Column("name", sa.String(255), nullable=False),
        sa.Column("weapon_type", sa.String(100), nullable=False),
        sa.Column("category", sa.String(100), nullable=False),
        sa.Column("country_iso", sa.String(3), nullable=False),
        sa.Column("range_km", sa.Float, nullable=True),
        sa.Column("payload_kg", sa.Float, nullable=True),
        sa.Column("speed_mach", sa.Float, nullable=True),
        sa.Column("guidance", sa.String(100), nullable=True),
        sa.Column("warhead_type", sa.String(100), nullable=True),
        sa.Column("status", sa.String(50), server_default="operational"),
        sa.Column("quantity", sa.Integer, nullable=True),
        sa.Column("year_inducted", sa.Integer, nullable=True),
        sa.Column("description", sa.Text, nullable=True),
        sa.Column("specs", postgresql.JSONB, nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.func.now()),
    )
    op.create_index("ix_weapons_weapon_type", "weapons", ["weapon_type"])
    op.create_index("ix_weapons_country_iso", "weapons", ["country_iso"])

    # Alliances
    op.create_table(
        "alliances",
        sa.Column("id", postgresql.UUID(as_uuid=True), nullable=False, primary_key=True),
        sa.Column("name", sa.String(255), nullable=False),
        sa.Column("acronym", sa.String(20), nullable=True),
        sa.Column("alliance_type", sa.String(50), nullable=False),
        sa.Column("founded_year", sa.Integer, nullable=True),
        sa.Column("member_countries", postgresql.ARRAY(sa.String), server_default="{}"),
        sa.Column("headquarters", sa.String(255), nullable=True),
        sa.Column("description", sa.Text, nullable=True),
        sa.Column("status", sa.String(50), server_default="active"),
        sa.Column("metadata_json", postgresql.JSONB, nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.func.now()),
    )

    # Treaties
    op.create_table(
        "treaties",
        sa.Column("id", postgresql.UUID(as_uuid=True), nullable=False, primary_key=True),
        sa.Column("name", sa.String(255), nullable=False),
        sa.Column("treaty_type", sa.String(100), nullable=False),
        sa.Column("signed_date", sa.DateTime(timezone=True), nullable=True),
        sa.Column("effective_date", sa.DateTime(timezone=True), nullable=True),
        sa.Column("signatory_countries", postgresql.ARRAY(sa.String), server_default="{}"),
        sa.Column("status", sa.String(50), server_default="active"),
        sa.Column("description", sa.Text, nullable=True),
        sa.Column("key_provisions", postgresql.JSONB, nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.func.now()),
    )

    # Sanctions
    op.create_table(
        "sanctions",
        sa.Column("id", postgresql.UUID(as_uuid=True), nullable=False, primary_key=True),
        sa.Column("name", sa.String(255), nullable=False),
        sa.Column("sanction_type", sa.String(100), nullable=False),
        sa.Column("imposing_entity", sa.String(255), nullable=False),
        sa.Column("target_countries", postgresql.ARRAY(sa.String), server_default="{}"),
        sa.Column("target_entities", postgresql.ARRAY(sa.String), nullable=True),
        sa.Column("start_date", sa.DateTime(timezone=True), nullable=True),
        sa.Column("end_date", sa.DateTime(timezone=True), nullable=True),
        sa.Column("status", sa.String(50), server_default="active"),
        sa.Column("description", sa.Text, nullable=True),
        sa.Column("impact_assessment", postgresql.JSONB, nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.func.now()),
    )

    # Military Exercises
    op.create_table(
        "military_exercises",
        sa.Column("id", postgresql.UUID(as_uuid=True), nullable=False, primary_key=True),
        sa.Column("name", sa.String(255), nullable=False),
        sa.Column("exercise_type", sa.String(100), nullable=False),
        sa.Column("participating_countries", postgresql.ARRAY(sa.String), server_default="{}"),
        sa.Column("start_date", sa.DateTime(timezone=True), nullable=True),
        sa.Column("end_date", sa.DateTime(timezone=True), nullable=True),
        sa.Column("location", sa.String(255), nullable=True),
        sa.Column("lat", sa.Float, nullable=True),
        sa.Column("lng", sa.Float, nullable=True),
        sa.Column("personnel_count", sa.Integer, nullable=True),
        sa.Column("status", sa.String(50), server_default="planned"),
        sa.Column("description", sa.Text, nullable=True),
        sa.Column("objectives", postgresql.JSONB, nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.func.now()),
    )

    # Intelligence Agencies
    op.create_table(
        "intelligence_agencies",
        sa.Column("id", postgresql.UUID(as_uuid=True), nullable=False, primary_key=True),
        sa.Column("name", sa.String(255), nullable=False),
        sa.Column("acronym", sa.String(20), nullable=True),
        sa.Column("country_iso", sa.String(3), nullable=False),
        sa.Column("agency_type", sa.String(100), nullable=False),
        sa.Column("focus_areas", postgresql.ARRAY(sa.String), nullable=True),
        sa.Column("personnel_est", sa.Integer, nullable=True),
        sa.Column("budget_usd", sa.BigInteger, nullable=True),
        sa.Column("founded_year", sa.Integer, nullable=True),
        sa.Column("description", sa.Text, nullable=True),
        sa.Column("capabilities", postgresql.JSONB, nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.func.now()),
    )
    op.create_index("ix_intelligence_agencies_country_iso", "intelligence_agencies", ["country_iso"])

    # Nuclear Arsenals
    op.create_table(
        "nuclear_arsenals",
        sa.Column("id", postgresql.UUID(as_uuid=True), nullable=False, primary_key=True),
        sa.Column("country_iso", sa.String(3), nullable=False),
        sa.Column("warhead_type", sa.String(100), nullable=False),
        sa.Column("delivery_system", sa.String(100), nullable=False),
        sa.Column("platform_name", sa.String(255), nullable=True),
        sa.Column("quantity", sa.Integer, server_default="0"),
        sa.Column("yield_kt", sa.Float, nullable=True),
        sa.Column("range_km", sa.Float, nullable=True),
        sa.Column("status", sa.String(50), server_default="deployed"),
        sa.Column("description", sa.Text, nullable=True),
        sa.Column("specs", postgresql.JSONB, nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.func.now()),
    )
    op.create_index("ix_nuclear_arsenals_country_iso", "nuclear_arsenals", ["country_iso"])

    # Active Conflicts
    op.create_table(
        "active_conflicts",
        sa.Column("id", postgresql.UUID(as_uuid=True), nullable=False, primary_key=True),
        sa.Column("name", sa.String(255), nullable=False),
        sa.Column("conflict_type", sa.String(100), nullable=False),
        sa.Column("region", sa.String(100), nullable=False),
        sa.Column("start_year", sa.Integer, nullable=False),
        sa.Column("parties", postgresql.JSONB, nullable=False),
        sa.Column("casualties_military", sa.Integer, nullable=True),
        sa.Column("casualties_civilian", sa.Integer, nullable=True),
        sa.Column("displaced", sa.Integer, nullable=True),
        sa.Column("territory_affected_km2", sa.Float, nullable=True),
        sa.Column("intensity", sa.String(20), nullable=False),
        sa.Column("lat", sa.Float, nullable=True),
        sa.Column("lng", sa.Float, nullable=True),
        sa.Column("international_involvement", postgresql.ARRAY(sa.String), nullable=True),
        sa.Column("description", sa.Text, nullable=True),
        sa.Column("last_updated", sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now()),
    )

    # Supply Chain Nodes
    op.create_table(
        "supply_chain_nodes",
        sa.Column("id", postgresql.UUID(as_uuid=True), nullable=False, primary_key=True),
        sa.Column("name", sa.String(255), nullable=False),
        sa.Column("node_type", sa.String(100), nullable=False),
        sa.Column("country_iso", sa.String(3), nullable=True),
        sa.Column("lat", sa.Float, nullable=False),
        sa.Column("lng", sa.Float, nullable=False),
        sa.Column("strategic_value", sa.String(20), server_default="medium"),
        sa.Column("throughput", sa.String(255), nullable=True),
        sa.Column("connected_routes", postgresql.ARRAY(sa.String), nullable=True),
        sa.Column("vulnerabilities", postgresql.JSONB, nullable=True),
        sa.Column("status", sa.String(50), server_default="operational"),
        sa.Column("description", sa.Text, nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.func.now()),
    )
    op.create_index("ix_supply_chain_nodes_node_type", "supply_chain_nodes", ["node_type"])
    op.create_index("ix_supply_chain_nodes_country_iso", "supply_chain_nodes", ["country_iso"])


def downgrade() -> None:
    op.drop_table("supply_chain_nodes")
    op.drop_table("active_conflicts")
    op.drop_table("nuclear_arsenals")
    op.drop_table("intelligence_agencies")
    op.drop_table("military_exercises")
    op.drop_table("sanctions")
    op.drop_table("treaties")
    op.drop_table("alliances")
    op.drop_table("weapons")
    op.drop_table("military_bases")
