"""Persist authoritative recap status on the dispatch ledger.

Revision ID: 20260819_0005
Revises: 20260819_0004
"""

from alembic import op
import sqlalchemy as sa


revision = "20260819_0005"
down_revision = "20260819_0004"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column(
        "recap_dispatch_ledger",
        sa.Column("recap_status_payload", sa.JSON(), nullable=True),
    )


def downgrade() -> None:
    op.drop_column("recap_dispatch_ledger", "recap_status_payload")
