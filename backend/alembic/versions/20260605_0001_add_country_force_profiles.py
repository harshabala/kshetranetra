"""add country_force_profiles table

Revision ID: 20260605_0001
Revises: 20260405_0003
Create Date: 2026-06-05
"""

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

revision = "20260605_0001"
down_revision = "20260405_0003"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "country_force_profiles",
        sa.Column("id", postgresql.UUID(as_uuid=True), nullable=False, primary_key=True),
        sa.Column("country_iso", sa.String(3), nullable=False),
        sa.Column("branch", sa.String(20), nullable=False),
        sa.Column("payload", postgresql.JSONB, nullable=False, server_default="{}"),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.UniqueConstraint("country_iso", "branch", name="uq_force_profile_country_branch"),
    )
    op.create_index("ix_country_force_profiles_country_iso", "country_force_profiles", ["country_iso"])


def downgrade() -> None:
    op.drop_index("ix_country_force_profiles_country_iso", table_name="country_force_profiles")
    op.drop_table("country_force_profiles")