"""Track the usage date for recap quota reservations.

Revision ID: 20260819_0003
Revises: 20260819_0002
"""

from alembic import op
import sqlalchemy as sa


revision = "20260819_0003"
down_revision = "20260819_0002"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column(
        "recap_dispatch_ledger",
        sa.Column(
            "usage_date",
            sa.Date(),
            nullable=False,
            server_default=sa.text("CURRENT_DATE"),
        ),
    )
    op.alter_column("recap_dispatch_ledger", "usage_date", server_default=None)


def downgrade() -> None:
    op.drop_column("recap_dispatch_ledger", "usage_date")
