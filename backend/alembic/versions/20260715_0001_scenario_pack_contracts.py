"""Add versioned curated scenario-pack knowledge persistence.

Revision ID: 20260715_0001
Revises: 20260623_0001
Create Date: 2026-07-15
"""

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql


revision = "20260715_0001"
down_revision = "20260623_0001"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "scenario_packs",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column("slug", sa.String(length=128), nullable=False),
        sa.Column("version", sa.Integer(), nullable=False),
        sa.Column("title", sa.String(length=256), nullable=False),
        sa.Column("status", sa.String(length=20), nullable=False, server_default="draft"),
        sa.Column("metadata_json", postgresql.JSONB(astext_type=sa.Text()), nullable=False),
        sa.Column("source", sa.String(length=128), nullable=False),
        sa.Column("valid_from", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.Column("valid_to", sa.DateTime(timezone=True), nullable=True),
        sa.Column("is_current", sa.Boolean(), nullable=False, server_default=sa.true()),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.UniqueConstraint("slug", "version", name="uq_scenario_packs_slug_version"),
    )
    op.create_index("ix_scenario_packs_slug_version", "scenario_packs", ["slug", "version"])
    op.create_index("ix_scenario_packs_published", "scenario_packs", ["status", "is_current"])
    op.add_column("game_sessions", sa.Column("scenario_pack_slug", sa.String(length=128), nullable=True))
    op.add_column("game_sessions", sa.Column("scenario_pack_version", sa.Integer(), nullable=True))
    op.create_index("ix_game_sessions_scenario_pack", "game_sessions", ["scenario_pack_slug", "scenario_pack_version"])

    op.create_table(
        "knowledge_entities",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column("pack_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("scenario_packs.id"), nullable=False),
        sa.Column("stable_key", sa.String(length=160), nullable=False),
        sa.Column("entity_type", sa.String(length=64), nullable=False),
        sa.Column("name", sa.String(length=256), nullable=False),
        sa.Column("attributes", postgresql.JSONB(astext_type=sa.Text()), nullable=False),
        sa.Column("citation_keys", postgresql.JSONB(astext_type=sa.Text()), nullable=False),
        sa.Column("confidence", sa.String(length=16), nullable=False, server_default="medium"),
        sa.UniqueConstraint("pack_id", "stable_key", name="uq_knowledge_entities_pack_key"),
    )
    op.create_index("ix_knowledge_entities_pack_type", "knowledge_entities", ["pack_id", "entity_type"])
    op.create_table(
        "knowledge_edges",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column("pack_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("scenario_packs.id"), nullable=False),
        sa.Column("source_entity_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("knowledge_entities.id"), nullable=False),
        sa.Column("target_entity_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("knowledge_entities.id"), nullable=False),
        sa.Column("relation_type", sa.String(length=64), nullable=False),
        sa.Column("dyad_key", sa.String(length=64), nullable=True),
        sa.Column("attributes", postgresql.JSONB(astext_type=sa.Text()), nullable=False),
        sa.Column("citation_keys", postgresql.JSONB(astext_type=sa.Text()), nullable=False),
        sa.Column("confidence", sa.String(length=16), nullable=False, server_default="medium"),
        sa.UniqueConstraint("pack_id", "source_entity_id", "target_entity_id", "relation_type", name="uq_knowledge_edges_relation"),
    )
    op.create_index("ix_knowledge_edges_pack_dyad", "knowledge_edges", ["pack_id", "dyad_key"])
    op.create_table(
        "causal_rules",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column("pack_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("scenario_packs.id"), nullable=False),
        sa.Column("stable_key", sa.String(length=160), nullable=False),
        sa.Column("rule_type", sa.String(length=64), nullable=False),
        sa.Column("dyad_key", sa.String(length=64), nullable=True),
        sa.Column("definition", postgresql.JSONB(astext_type=sa.Text()), nullable=False),
        sa.Column("citation_keys", postgresql.JSONB(astext_type=sa.Text()), nullable=False),
        sa.Column("confidence", sa.String(length=16), nullable=False, server_default="medium"),
        sa.UniqueConstraint("pack_id", "stable_key", name="uq_causal_rules_pack_key"),
    )
    op.create_index("ix_causal_rules_pack_dyad", "causal_rules", ["pack_id", "dyad_key"])
    op.create_table(
        "scenario_triggers",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column("pack_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("scenario_packs.id"), nullable=False),
        sa.Column("stable_key", sa.String(length=160), nullable=False),
        sa.Column("title", sa.String(length=256), nullable=False),
        sa.Column("summary", sa.Text(), nullable=False),
        sa.Column("definition", postgresql.JSONB(astext_type=sa.Text()), nullable=False),
        sa.Column("citation_keys", postgresql.JSONB(astext_type=sa.Text()), nullable=False),
        sa.Column("confidence", sa.String(length=16), nullable=False, server_default="medium"),
        sa.UniqueConstraint("pack_id", "stable_key", name="uq_scenario_triggers_pack_key"),
    )
    op.create_index("ix_scenario_triggers_pack_id", "scenario_triggers", ["pack_id"])
    op.create_table(
        "scenario_ladder_states",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column("pack_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("scenario_packs.id"), nullable=False),
        sa.Column("rung", sa.Integer(), nullable=False),
        sa.Column("label", sa.String(length=256), nullable=False),
        sa.Column("description", sa.Text(), nullable=False),
        sa.Column("allowed_domains", postgresql.JSONB(astext_type=sa.Text()), nullable=False),
        sa.Column("citation_keys", postgresql.JSONB(astext_type=sa.Text()), nullable=False),
        sa.Column("confidence", sa.String(length=16), nullable=False, server_default="medium"),
        sa.UniqueConstraint("pack_id", "rung", name="uq_scenario_ladder_states_pack_rung"),
    )
    op.create_index("ix_scenario_ladder_states_pack_id", "scenario_ladder_states", ["pack_id"])


def downgrade() -> None:
    op.drop_index("ix_scenario_ladder_states_pack_id", table_name="scenario_ladder_states")
    op.drop_table("scenario_ladder_states")
    op.drop_index("ix_scenario_triggers_pack_id", table_name="scenario_triggers")
    op.drop_table("scenario_triggers")
    op.drop_index("ix_causal_rules_pack_dyad", table_name="causal_rules")
    op.drop_table("causal_rules")
    op.drop_index("ix_knowledge_edges_pack_dyad", table_name="knowledge_edges")
    op.drop_table("knowledge_edges")
    op.drop_index("ix_knowledge_entities_pack_type", table_name="knowledge_entities")
    op.drop_table("knowledge_entities")
    op.drop_index("ix_game_sessions_scenario_pack", table_name="game_sessions")
    op.drop_column("game_sessions", "scenario_pack_version")
    op.drop_column("game_sessions", "scenario_pack_slug")
    op.drop_index("ix_scenario_packs_published", table_name="scenario_packs")
    op.drop_index("ix_scenario_packs_slug_version", table_name="scenario_packs")
    op.drop_table("scenario_packs")
