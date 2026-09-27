"""Add users.token_version for server-side access-token revocation.

Additive with a server default of 0, so existing rows and already-issued
tokens (which carry no version and are treated as 0) keep working.

Revision ID: 20260927_0002
Revises: 20260927_0001
"""

from alembic import op
import sqlalchemy as sa


revision = "20260927_0002"
down_revision = "20260927_0001"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column(
        "users",
        sa.Column("token_version", sa.Integer(), nullable=False, server_default="0"),
    )


def downgrade() -> None:
    op.drop_column("users", "token_version")
