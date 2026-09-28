"""Store admin-set provider settings in Postgres (shared across workers).

Additive: creates a new table only.

Revision ID: 20260928_0001
Revises: 20260927_0002
"""

from alembic import op
import sqlalchemy as sa


revision = "20260928_0001"
down_revision = "20260927_0002"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "provider_settings",
        sa.Column("kind", sa.String(length=16), primary_key=True),
        sa.Column("version", sa.Integer(), nullable=False),
        sa.Column("payload", sa.JSON(), nullable=False),
        sa.Column("encrypted_secrets", sa.Text(), nullable=True),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
    )


def downgrade() -> None:
    op.drop_table("provider_settings")
