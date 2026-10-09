"""Add durable recap dispatch lease state.

Revision ID: 20260819_0002
Revises: 20260819_0001
"""

from alembic import op
import sqlalchemy as sa


revision = "20260819_0002"
down_revision = "20260819_0001"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column(
        "recap_dispatch_ledger",
        sa.Column("dispatch_lease_until", sa.DateTime(timezone=True), nullable=True),
    )


def downgrade() -> None:
    op.drop_column("recap_dispatch_ledger", "dispatch_lease_until")
