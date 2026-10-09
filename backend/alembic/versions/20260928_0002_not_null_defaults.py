"""Enforce NOT NULL on defaulted columns the models already treat as required.

The models declare these columns non-nullable (with server defaults), but the
original migrations left them nullable, so `alembic check` reported drift.
Existing NULLs are first backfilled with each column's own server default
(`SET col = DEFAULT`), then the constraint is added. Downgrade only drops
the constraint; backfilled values are kept.

Revision ID: 20260928_0002
Revises: 20260928_0001
"""

from alembic import op


revision = "20260928_0002"
down_revision = "20260928_0001"
branch_labels = None
depends_on = None

# table -> columns; every column here has a server default in the schema.
COLUMNS: dict[str, tuple[str, ...]] = {
    "active_conflicts": ("last_updated", "created_at"),
    "alliances": ("member_countries", "status", "created_at", "updated_at"),
    "conflict_events": ("fatalities",),
    "country_force_profiles": ("created_at", "updated_at"),
    "equipment": ("created_at", "updated_at"),
    "intelligence_agencies": ("created_at", "updated_at"),
    "map_drawings": ("color", "stroke_width", "fill_opacity", "created_at"),
    "military_bases": ("status", "created_at", "updated_at"),
    "military_exercises": ("participating_countries", "status", "created_at", "updated_at"),
    "news_articles": ("relevance_score",),
    "nuclear_arsenals": ("quantity", "status", "created_at", "updated_at"),
    "sanctions": ("target_countries", "status", "created_at", "updated_at"),
    "scenario_change_logs": ("created_at",),
    "scenario_templates": ("time_resolution", "tags", "is_builtin", "use_count", "created_at"),
    "supply_chain_nodes": ("strategic_value", "status", "created_at", "updated_at"),
    "treaties": ("signatory_countries", "status", "created_at", "updated_at"),
    "weapons": ("status", "created_at", "updated_at"),
}


def upgrade() -> None:
    for table, columns in COLUMNS.items():
        for column in columns:
            op.execute(f'UPDATE "{table}" SET "{column}" = DEFAULT WHERE "{column}" IS NULL')
            op.alter_column(table, column, nullable=False)


def downgrade() -> None:
    for table, columns in COLUMNS.items():
        for column in columns:
            op.alter_column(table, column, nullable=True)
