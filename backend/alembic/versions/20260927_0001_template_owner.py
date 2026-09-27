"""Record the owner of user-authored scenario templates.

Additive and nullable: existing rows keep user_id NULL (builtins and legacy
templates), so no backfill or table rewrite is required.

Revision ID: 20260927_0001
Revises: 20260819_0005
"""

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql


revision = "20260927_0001"
down_revision = "20260819_0005"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column(
        "scenario_templates",
        sa.Column("user_id", postgresql.UUID(as_uuid=True), nullable=True),
    )
    op.create_foreign_key(
        "fk_scenario_templates_user_id_users",
        "scenario_templates",
        "users",
        ["user_id"],
        ["id"],
        ondelete="CASCADE",
    )
    op.create_index(
        "ix_scenario_templates_user_id", "scenario_templates", ["user_id"]
    )


def downgrade() -> None:
    op.drop_index("ix_scenario_templates_user_id", table_name="scenario_templates")
    op.drop_constraint(
        "fk_scenario_templates_user_id_users", "scenario_templates", type_="foreignkey"
    )
    op.drop_column("scenario_templates", "user_id")
