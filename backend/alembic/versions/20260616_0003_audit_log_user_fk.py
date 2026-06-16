"""add audit_logs.user_id FK with ON DELETE SET NULL

Revision ID: 20260616_0003
Revises: 20260616_0002
Create Date: 2026-06-16
"""

from alembic import op

revision = "20260616_0003"
down_revision = "20260616_0002"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_foreign_key(
        "fk_audit_logs_user_id_users",
        "audit_logs",
        "users",
        ["user_id"],
        ["id"],
        ondelete="SET NULL",
    )


def downgrade() -> None:
    op.drop_constraint("fk_audit_logs_user_id_users", "audit_logs", type_="foreignkey")