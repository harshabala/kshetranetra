"""add refreshable intelligence reports

Revision ID: 20260716_0001
Revises: 20260715_0003
"""
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

revision = "20260716_0001"
down_revision = "20260715_0003"
branch_labels = None
depends_on = None

def upgrade():
    op.create_table("intel_reports", sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True), sa.Column("dyad", sa.String(64), nullable=False), sa.Column("report_date", sa.Date(), nullable=False), sa.Column("headline", sa.String(512), nullable=False), sa.Column("body_md", sa.Text(), nullable=False), sa.Column("events", postgresql.JSONB(), nullable=False), sa.Column("entity_updates", postgresql.JSONB(), nullable=False, server_default="[]"), sa.Column("staleness_days", sa.Integer(), nullable=False, server_default="0"), sa.Column("created_at", sa.DateTime(timezone=True), nullable=False))
    op.create_unique_constraint("uq_intel_reports_dyad_date", "intel_reports", ["dyad", "report_date"])
    op.create_index("ix_intel_reports_dyad_date", "intel_reports", ["dyad", "report_date"])

def downgrade():
    op.drop_table("intel_reports")
