"""add news_articles and conflict_events tables

Revision ID: 20260322_0005
Revises: 20260322_0004
Create Date: 2026-03-22 00:05:00.000000
"""

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects.postgresql import JSONB, UUID

# revision identifiers, used by Alembic.
revision = "20260322_0005"
down_revision = "20260322_0004"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "news_articles",
        sa.Column("id", UUID(as_uuid=True), primary_key=True),
        sa.Column("title", sa.String(500), nullable=False),
        sa.Column("source", sa.String(200), nullable=True),
        sa.Column("url", sa.Text(), nullable=True),
        sa.Column("published_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("content_summary", sa.Text(), nullable=True),
        sa.Column("relevance_countries", JSONB(), nullable=True),
        sa.Column("relevance_score", sa.Float(), server_default="0.0"),
        sa.Column("tags", JSONB(), nullable=True),
        sa.Column("fetched_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("ingestion_source", sa.String(50), nullable=True),
    )

    op.create_table(
        "conflict_events",
        sa.Column("id", UUID(as_uuid=True), primary_key=True),
        sa.Column("event_id_external", sa.String(100), nullable=True),
        sa.Column("event_date", sa.Date(), nullable=False),
        sa.Column("event_type", sa.String(100), nullable=True),
        sa.Column("actor1", sa.String(200), nullable=True),
        sa.Column("actor2", sa.String(200), nullable=True),
        sa.Column("country", sa.String(3), nullable=True),
        sa.Column("location_name", sa.String(300), nullable=True),
        sa.Column("latitude", sa.Float(), nullable=True),
        sa.Column("longitude", sa.Float(), nullable=True),
        sa.Column("fatalities", sa.Integer(), server_default="0"),
        sa.Column("description", sa.Text(), nullable=True),
        sa.Column("source_dataset", sa.String(50), nullable=True),
        sa.Column("source_url", sa.Text(), nullable=True),
        sa.Column("raw_data", JSONB(), nullable=True),
        sa.Column("fetched_at", sa.DateTime(timezone=True), nullable=False),
    )


def downgrade() -> None:
    op.drop_table("conflict_events")
    op.drop_table("news_articles")
