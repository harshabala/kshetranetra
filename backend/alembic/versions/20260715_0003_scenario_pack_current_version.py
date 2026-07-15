"""Enforce a single current scenario-pack version per slug.

Revision ID: 20260715_0003
Revises: 20260715_0002
Create Date: 2026-07-15
"""

from alembic import op
import sqlalchemy as sa


revision = "20260715_0003"
down_revision = "20260715_0002"
branch_labels = None
depends_on = None


def upgrade() -> None:
    # Retire duplicate historical rows deterministically before adding the
    # invariant. The newest version remains catalog-visible.
    op.execute(
        """
        WITH ranked AS (
          SELECT id, row_number() OVER (PARTITION BY slug ORDER BY version DESC, created_at DESC) AS position
          FROM scenario_packs WHERE is_current = true
        )
        UPDATE scenario_packs SET is_current = false, valid_to = COALESCE(valid_to, now())
        WHERE id IN (SELECT id FROM ranked WHERE position > 1)
        """
    )
    op.create_index(
        "uq_scenario_packs_one_current_slug", "scenario_packs", ["slug"], unique=True,
        postgresql_where=sa.text("is_current"),
    )


def downgrade() -> None:
    op.drop_index("uq_scenario_packs_one_current_slug", table_name="scenario_packs")
