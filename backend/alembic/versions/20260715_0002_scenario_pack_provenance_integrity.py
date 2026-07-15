"""Enforce immutable scenario-pack references and resolvable provenance.

Revision ID: 20260715_0002
Revises: 20260715_0001
Create Date: 2026-07-15
"""

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql


revision = "20260715_0002"
down_revision = "20260715_0001"
branch_labels = None
depends_on = None


def _source_link_table(name: str, record_column: str, record_table: str) -> None:
    op.create_table(
        name,
        sa.Column(record_column, postgresql.UUID(as_uuid=True), sa.ForeignKey(f"{record_table}.id", ondelete="CASCADE"), primary_key=True),
        sa.Column("source_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("scenario_pack_sources.id", ondelete="RESTRICT"), primary_key=True),
    )


def upgrade() -> None:
    op.create_table(
        "scenario_pack_sources",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column("pack_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("scenario_packs.id"), nullable=False),
        sa.Column("stable_key", sa.String(length=160), nullable=False),
        sa.Column("title", sa.String(length=512), nullable=False),
        sa.Column("url", sa.String(length=2048), nullable=True),
        sa.Column("publisher", sa.String(length=256), nullable=True),
        sa.Column("published_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("metadata_json", postgresql.JSONB(astext_type=sa.Text()), nullable=False),
        sa.UniqueConstraint("pack_id", "stable_key", name="uq_scenario_pack_sources_pack_key"),
    )
    op.create_index("ix_scenario_pack_sources_pack_id", "scenario_pack_sources", ["pack_id"])
    _source_link_table("knowledge_entity_sources", "entity_id", "knowledge_entities")
    _source_link_table("knowledge_edge_sources", "edge_id", "knowledge_edges")
    _source_link_table("causal_rule_sources", "rule_id", "causal_rules")
    _source_link_table("scenario_trigger_sources", "trigger_id", "scenario_triggers")
    _source_link_table("scenario_ladder_state_sources", "ladder_state_id", "scenario_ladder_states")
    op.create_foreign_key(
        "fk_game_sessions_scenario_pack_ref",
        "game_sessions",
        "scenario_packs",
        ["scenario_pack_slug", "scenario_pack_version"],
        ["slug", "version"],
    )
    op.create_check_constraint(
        "ck_game_sessions_scenario_pack_ref_complete",
        "game_sessions",
        "(scenario_pack_slug IS NULL AND scenario_pack_version IS NULL) OR "
        "(scenario_pack_slug IS NOT NULL AND scenario_pack_version IS NOT NULL)",
    )


def downgrade() -> None:
    op.drop_constraint("ck_game_sessions_scenario_pack_ref_complete", "game_sessions", type_="check")
    op.drop_constraint("fk_game_sessions_scenario_pack_ref", "game_sessions", type_="foreignkey")
    for name in (
        "scenario_ladder_state_sources", "scenario_trigger_sources", "causal_rule_sources",
        "knowledge_edge_sources", "knowledge_entity_sources",
    ):
        op.drop_table(name)
    op.drop_index("ix_scenario_pack_sources_pack_id", table_name="scenario_pack_sources")
    op.drop_table("scenario_pack_sources")
