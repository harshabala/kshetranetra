"""bridge revision for the users table branch

Revision ID: 20260325_0010
Revises: 20260322_0009
Create Date: 2026-03-25
"""

revision = "20260325_0010"
down_revision = "20260322_0009"
branch_labels = None
depends_on = None


def upgrade() -> None:
    # This revision intentionally does not create schema objects.
    # It exists to keep the migration graph linear while preserving the
    # authoritative users-table definition in 20260405_0002.
    pass


def downgrade() -> None:
    pass
