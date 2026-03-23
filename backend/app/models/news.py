import uuid
from datetime import datetime, timezone

from sqlalchemy import DateTime, Float, String, Text
from sqlalchemy.dialects.postgresql import JSONB, UUID
from sqlalchemy.orm import Mapped, mapped_column

from app.database import Base


class NewsArticle(Base):
    __tablename__ = "news_articles"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    title: Mapped[str] = mapped_column(String(500), nullable=False)
    source: Mapped[str | None] = mapped_column(String(200), nullable=True)  # "reuters", "guardian", etc
    url: Mapped[str | None] = mapped_column(Text, nullable=True)
    published_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    content_summary: Mapped[str | None] = mapped_column(Text, nullable=True)  # Raw or truncated article text
    relevance_countries: Mapped[list | None] = mapped_column(JSONB, default=list)  # ["IND", "CHN"]
    relevance_score: Mapped[float] = mapped_column(Float, default=0.0)  # 0-1 how relevant to defense/geopolitics
    tags: Mapped[list | None] = mapped_column(JSONB, default=list)  # ["military", "trade", "diplomacy"]
    fetched_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))
    ingestion_source: Mapped[str | None] = mapped_column(String(50), nullable=True)  # "newsapi", "guardian", "rss"
