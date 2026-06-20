"""add entity_key to data_ingestion_log

Revision ID: 20260322_0004
Revises: 20260322_0003
Create Date: 2026-03-22 00:04:00.000000
"""

from alembic import op
import sqlalchemy as sa

# revision identifiers, used by Alembic.
revision = "20260322_0004"
down_revision = "20260322_0003"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column(
        "data_ingestion_log",
        sa.Column("entity_key", sa.String(length=255), nullable=True),
    )


def downgrade() -> None:
    op.drop_column("data_ingestion_log", "entity_key")
