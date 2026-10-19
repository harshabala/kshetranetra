"""Versioned, sourced knowledge records used by curated scenario packs."""

import uuid
from datetime import datetime, timezone

from sqlalchemy import Date, DateTime, ForeignKey, Index, Integer, String, Text, UniqueConstraint, text
from sqlalchemy.dialects.postgresql import JSONB, UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


class ScenarioPack(Base):
    __tablename__ = "scenario_packs"
    __table_args__ = (
        UniqueConstraint("slug", "version", name="uq_scenario_packs_slug_version"),
        Index("ix_scenario_packs_slug_version", "slug", "version"),
        Index("ix_scenario_packs_published", "status", "is_current"),
        Index(
            "uq_scenario_packs_one_current_slug", "slug", unique=True,
            postgresql_where=text("is_current"), sqlite_where=text("is_current"),
        ),
    )
    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    slug: Mapped[str] = mapped_column(String(128), nullable=False)
    version: Mapped[int] = mapped_column(Integer, nullable=False)
    title: Mapped[str] = mapped_column(String(256), nullable=False)
    status: Mapped[str] = mapped_column(String(20), nullable=False, default="draft")
    metadata_json: Mapped[dict] = mapped_column(JSONB, nullable=False, default=dict)
    source: Mapped[str] = mapped_column(String(128), nullable=False)
    valid_from: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))
    valid_to: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    is_current: Mapped[bool] = mapped_column(default=True, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), onupdate=lambda: datetime.now(timezone.utc))


class ScenarioPackSource(Base):
    """A pack-scoped, resolvable source used by all curated knowledge records."""

    __tablename__ = "scenario_pack_sources"
    __table_args__ = (UniqueConstraint("pack_id", "stable_key", name="uq_scenario_pack_sources_pack_key"),)
    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    pack_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("scenario_packs.id"), nullable=False, index=True)
    stable_key: Mapped[str] = mapped_column(String(160), nullable=False)
    title: Mapped[str] = mapped_column(String(512), nullable=False)
    url: Mapped[str | None] = mapped_column(String(2048), nullable=True)
    publisher: Mapped[str | None] = mapped_column(String(256), nullable=True)
    published_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    metadata_json: Mapped[dict] = mapped_column(JSONB, nullable=False, default=dict)


class KnowledgeEntity(Base):
    __tablename__ = "knowledge_entities"
    __table_args__ = (UniqueConstraint("pack_id", "stable_key", name="uq_knowledge_entities_pack_key"), Index("ix_knowledge_entities_pack_type", "pack_id", "entity_type"))
    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    pack_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("scenario_packs.id"), nullable=False)
    stable_key: Mapped[str] = mapped_column(String(160), nullable=False)
    entity_type: Mapped[str] = mapped_column(String(64), nullable=False)
    name: Mapped[str] = mapped_column(String(256), nullable=False)
    attributes: Mapped[dict] = mapped_column(JSONB, nullable=False, default=dict)
    citation_keys: Mapped[list[str]] = mapped_column(JSONB, nullable=False, default=list)
    confidence: Mapped[str] = mapped_column(String(16), nullable=False, default="medium")
    sources: Mapped[list[ScenarioPackSource]] = relationship(secondary="knowledge_entity_sources")


class KnowledgeEdge(Base):
    __tablename__ = "knowledge_edges"
    __table_args__ = (UniqueConstraint("pack_id", "source_entity_id", "target_entity_id", "relation_type", name="uq_knowledge_edges_relation"), Index("ix_knowledge_edges_pack_dyad", "pack_id", "dyad_key"))
    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    pack_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("scenario_packs.id"), nullable=False)
    source_entity_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("knowledge_entities.id"), nullable=False)
    target_entity_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("knowledge_entities.id"), nullable=False)
    relation_type: Mapped[str] = mapped_column(String(64), nullable=False)
    dyad_key: Mapped[str | None] = mapped_column(String(64), nullable=True)
    attributes: Mapped[dict] = mapped_column(JSONB, nullable=False, default=dict)
    citation_keys: Mapped[list[str]] = mapped_column(JSONB, nullable=False, default=list)
    confidence: Mapped[str] = mapped_column(String(16), nullable=False, default="medium")
    sources: Mapped[list[ScenarioPackSource]] = relationship(secondary="knowledge_edge_sources")


class CausalRule(Base):
    __tablename__ = "causal_rules"
    __table_args__ = (UniqueConstraint("pack_id", "stable_key", name="uq_causal_rules_pack_key"), Index("ix_causal_rules_pack_dyad", "pack_id", "dyad_key"))
    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    pack_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("scenario_packs.id"), nullable=False)
    stable_key: Mapped[str] = mapped_column(String(160), nullable=False)
    rule_type: Mapped[str] = mapped_column(String(64), nullable=False)
    dyad_key: Mapped[str | None] = mapped_column(String(64), nullable=True)
    definition: Mapped[dict] = mapped_column(JSONB, nullable=False, default=dict)
    citation_keys: Mapped[list[str]] = mapped_column(JSONB, nullable=False, default=list)
    confidence: Mapped[str] = mapped_column(String(16), nullable=False, default="medium")
    sources: Mapped[list[ScenarioPackSource]] = relationship(secondary="causal_rule_sources")


class ScenarioTrigger(Base):
    __tablename__ = "scenario_triggers"
    __table_args__ = (UniqueConstraint("pack_id", "stable_key", name="uq_scenario_triggers_pack_key"),)
    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    pack_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("scenario_packs.id"), nullable=False, index=True)
    stable_key: Mapped[str] = mapped_column(String(160), nullable=False)
    title: Mapped[str] = mapped_column(String(256), nullable=False)
    summary: Mapped[str] = mapped_column(Text, nullable=False)
    definition: Mapped[dict] = mapped_column(JSONB, nullable=False, default=dict)
    citation_keys: Mapped[list[str]] = mapped_column(JSONB, nullable=False, default=list)
    confidence: Mapped[str] = mapped_column(String(16), nullable=False, default="medium")
    sources: Mapped[list[ScenarioPackSource]] = relationship(secondary="scenario_trigger_sources")


class ScenarioLadderState(Base):
    __tablename__ = "scenario_ladder_states"
    __table_args__ = (UniqueConstraint("pack_id", "rung", name="uq_scenario_ladder_states_pack_rung"),)
    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    pack_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("scenario_packs.id"), nullable=False, index=True)
    rung: Mapped[int] = mapped_column(Integer, nullable=False)
    label: Mapped[str] = mapped_column(String(256), nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False)
    allowed_domains: Mapped[list[str]] = mapped_column(JSONB, nullable=False, default=list)
    citation_keys: Mapped[list[str]] = mapped_column(JSONB, nullable=False, default=list)
    confidence: Mapped[str] = mapped_column(String(16), nullable=False, default="medium")
    sources: Mapped[list[ScenarioPackSource]] = relationship(secondary="scenario_ladder_state_sources")


class KnowledgeEntitySource(Base):
    __tablename__ = "knowledge_entity_sources"
    entity_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("knowledge_entities.id", ondelete="CASCADE"), primary_key=True)
    source_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("scenario_pack_sources.id", ondelete="RESTRICT"), primary_key=True)


class KnowledgeEdgeSource(Base):
    __tablename__ = "knowledge_edge_sources"
    edge_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("knowledge_edges.id", ondelete="CASCADE"), primary_key=True)
    source_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("scenario_pack_sources.id", ondelete="RESTRICT"), primary_key=True)


class CausalRuleSource(Base):
    __tablename__ = "causal_rule_sources"
    rule_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("causal_rules.id", ondelete="CASCADE"), primary_key=True)
    source_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("scenario_pack_sources.id", ondelete="RESTRICT"), primary_key=True)


class ScenarioTriggerSource(Base):
    __tablename__ = "scenario_trigger_sources"
    trigger_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("scenario_triggers.id", ondelete="CASCADE"), primary_key=True)
    source_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("scenario_pack_sources.id", ondelete="RESTRICT"), primary_key=True)


class ScenarioLadderStateSource(Base):
    __tablename__ = "scenario_ladder_state_sources"
    ladder_state_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("scenario_ladder_states.id", ondelete="CASCADE"), primary_key=True)
    source_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("scenario_pack_sources.id", ondelete="RESTRICT"), primary_key=True)


class IntelReport(Base):
    """A sourced, refreshable intelligence digest for one curated dyad.

    Reports deliberately contain source URLs in event records so a digest never
    becomes unsourced narrative. They are private operational data until a
    curated scenario explicitly opts into showing a freshness badge.
    """

    __tablename__ = "intel_reports"
    __table_args__ = (
        UniqueConstraint("dyad", "report_date", name="uq_intel_reports_dyad_date"),
        Index("ix_intel_reports_dyad_date", "dyad", "report_date"),
    )
    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    dyad: Mapped[str] = mapped_column(String(64), nullable=False)
    report_date: Mapped[datetime] = mapped_column(Date, nullable=False)
    headline: Mapped[str] = mapped_column(String(512), nullable=False)
    body_md: Mapped[str] = mapped_column(Text, nullable=False)
    events: Mapped[list[dict]] = mapped_column(JSONB, nullable=False, default=list)
    entity_updates: Mapped[list[dict]] = mapped_column(JSONB, nullable=False, default=list)
    staleness_days: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    # Recorded whenever freshness is read so operational dashboards can tell a
    # genuinely stale report from one whose status has never been evaluated.
    freshness_checked_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))


# Imported after the models it validates are defined (avoids a circular import).
from app.services.scenario_pack_provenance import register_provenance_validation  # noqa: E402

register_provenance_validation()
