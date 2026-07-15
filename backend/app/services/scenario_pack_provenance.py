"""Persistence-time provenance validation for curated scenario-pack knowledge."""

from __future__ import annotations

from collections.abc import Iterable

from sqlalchemy import event
from sqlalchemy.orm import Session


class ScenarioPackProvenanceError(ValueError):
    """Raised when a curated knowledge artifact cannot be traced to its pack."""


def _knowledge_artifacts(objects: Iterable[object]) -> Iterable[object]:
    # Import lazily so model registration can install this listener without a
    # circular import between the ORM models and this service.
    from app.models.knowledge import (
        CausalRule,
        KnowledgeEdge,
        KnowledgeEntity,
        ScenarioLadderState,
        ScenarioTrigger,
    )

    artifact_types = (KnowledgeEntity, KnowledgeEdge, CausalRule, ScenarioTrigger, ScenarioLadderState)
    return (item for item in objects if isinstance(item, artifact_types))


def validate_knowledge_provenance(artifact: object) -> None:
    """Ensure an artifact cites only sources linked from the same scenario pack."""
    sources = list(artifact.sources)
    if not sources:
        raise ScenarioPackProvenanceError("Sourced knowledge artifacts require at least one linked pack source")

    if any(source.pack_id != artifact.pack_id for source in sources):
        raise ScenarioPackProvenanceError("Linked sources must belong to the same scenario pack as the knowledge artifact")

    citation_keys = list(artifact.citation_keys or [])
    linked_keys = {source.stable_key for source in sources}
    unknown_keys = set(citation_keys) - linked_keys
    if not citation_keys or unknown_keys:
        raise ScenarioPackProvenanceError(
            "Knowledge artifacts contain unlinked or unknown citation keys"
        )


def validate_knowledge_edge_pack_membership(session: Session, edge: object) -> None:
    """Ensure both endpoints of an edge are owned by the edge's scenario pack."""
    from app.models.knowledge import KnowledgeEntity

    for endpoint_name in ("source_entity_id", "target_entity_id"):
        entity_id = getattr(edge, endpoint_name)
        entity = session.get(KnowledgeEntity, entity_id) if entity_id is not None else None
        if entity is None:
            raise ScenarioPackProvenanceError(
                f"Knowledge edge {endpoint_name} must reference an existing knowledge entity"
            )
        if entity.pack_id != edge.pack_id:
            raise ScenarioPackProvenanceError(
                "Knowledge edge endpoints must belong to the same scenario pack as the edge"
            )


def _validate_before_flush(session: Session, _flush_context, _instances) -> None:
    for artifact in _knowledge_artifacts(session.new | session.dirty):
        validate_knowledge_provenance(artifact)
        from app.models.knowledge import KnowledgeEdge

        if isinstance(artifact, KnowledgeEdge):
            validate_knowledge_edge_pack_membership(session, artifact)


def register_provenance_validation() -> None:
    """Install the canonical application persistence boundary once per process."""
    if not event.contains(Session, "before_flush", _validate_before_flush):
        event.listen(Session, "before_flush", _validate_before_flush)
