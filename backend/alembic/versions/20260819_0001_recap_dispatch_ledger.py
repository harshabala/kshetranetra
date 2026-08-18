"""Add durable recap dispatch reservations."""

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql


revision = "20260819_0001"
down_revision = "20260716_0002"
branch_labels = None
depends_on = None


def upgrade():
    op.create_table(
        "recap_dispatch_ledger",
        sa.Column("id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("session_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("user_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("job_id", sa.String(length=255), nullable=False),
        sa.Column("status", sa.String(length=32), nullable=False),
        sa.Column("attempts", sa.Integer(), nullable=False),
        sa.Column("quota_charged", sa.Boolean(), nullable=False),
        sa.Column("last_error", sa.String(length=255), nullable=True),
        sa.Column("reserved_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("enqueued_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(["session_id"], ["game_sessions.id"]),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"]),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("session_id", name="uq_recap_dispatch_ledger_session"),
    )
    op.create_index("ix_recap_dispatch_ledger_session_id", "recap_dispatch_ledger", ["session_id"])
    op.create_index("ix_recap_dispatch_ledger_user_id", "recap_dispatch_ledger", ["user_id"])


def downgrade():
    op.drop_index("ix_recap_dispatch_ledger_user_id", table_name="recap_dispatch_ledger")
    op.drop_index("ix_recap_dispatch_ledger_session_id", table_name="recap_dispatch_ledger")
    op.drop_table("recap_dispatch_ledger")
