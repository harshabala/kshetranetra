"""Fence recap dispatch lease transitions with owner tokens.

Revision ID: 20260819_0004
Revises: 20260819_0003
"""

from alembic import op
import sqlalchemy as sa


revision = "20260819_0004"
down_revision = "20260819_0003"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column(
        "recap_dispatch_ledger",
        sa.Column("dispatch_owner_token", sa.String(length=128), nullable=True),
    )


def downgrade() -> None:
    op.drop_column("recap_dispatch_ledger", "dispatch_owner_token")
