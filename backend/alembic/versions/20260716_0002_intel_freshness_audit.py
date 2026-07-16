"""Persist the time an intelligence report's freshness was last evaluated.

Revision ID: 20260716_0002
Revises: 20260716_0001
"""

from alembic import op
import sqlalchemy as sa

revision = "20260716_0002"
down_revision = "20260716_0001"
branch_labels = None
depends_on = None


def upgrade():
    op.add_column("intel_reports", sa.Column("freshness_checked_at", sa.DateTime(timezone=True), nullable=True))


def downgrade():
    op.drop_column("intel_reports", "freshness_checked_at")
