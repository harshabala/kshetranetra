"""add user_daily_usage table for per-user cost caps

Revision ID: 20260609_0002
Revises: 20260609_0001
Create Date: 2026-06-09
"""

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

revision = "20260609_0002"
down_revision = "20260609_0001"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "user_daily_usage",
        sa.Column("id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("user_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("usage_date", sa.Date(), nullable=False),
        sa.Column("llm_turns", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("image_gens", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("video_gens", sa.Integer(), nullable=False, server_default="0"),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            nullable=False,
            server_default=sa.func.now(),
        ),
        sa.Column(
            "updated_at",
            sa.DateTime(timezone=True),
            nullable=False,
            server_default=sa.func.now(),
        ),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"]),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("user_id", "usage_date", name="uq_user_daily_usage_user_date"),
    )
    op.create_index(
        op.f("ix_user_daily_usage_user_id"),
        "user_daily_usage",
        ["user_id"],
        unique=False,
    )
    op.create_index(
        op.f("ix_user_daily_usage_usage_date"),
        "user_daily_usage",
        ["usage_date"],
        unique=False,
    )


def downgrade() -> None:
    op.drop_index(op.f("ix_user_daily_usage_usage_date"), table_name="user_daily_usage")
    op.drop_index(op.f("ix_user_daily_usage_user_id"), table_name="user_daily_usage")
    op.drop_table("user_daily_usage")