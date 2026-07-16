"""Deterministic, cited retrieval for a versioned curated scenario pack."""

from __future__ import annotations

from dataclasses import dataclass
from typing import Any, Mapping

from sqlalchemy.orm import Session

from app.models.knowledge import CausalRule, KnowledgeEntity, ScenarioPack


class KnowledgeRetrievalError(ValueError):
    """Raised when a requested published pack cannot be retrieved."""


@dataclass(frozen=True)
class RetrievedKnowledge:
    text: str
    token_count: int
    citations: tuple[dict[str, str], ...]


def _ref(pack_ref: Mapping[str, Any]) -> tuple[str, int]:
    slug, version = pack_ref.get("slug"), pack_ref.get("version")
    if not isinstance(slug, str) or not slug.strip() or not isinstance(version, int) or version < 1:
        raise KnowledgeRetrievalError("scenario pack reference requires a slug and positive version")
    return slug.strip(), version


def _token_count(value: str) -> int:
    # A deterministic conservative approximation avoids a provider-specific tokenizer.
    return len(value.split())


def _citation_suffix(citation_keys: list[str], confidence: str) -> str:
    return " ".join(f"[{key} | {confidence}]" for key in sorted(citation_keys))


def _entity_line(entity: KnowledgeEntity) -> str:
    summary = entity.attributes.get("summary") or entity.attributes.get("role") or entity.name
    return f"{entity.entity_type}: {entity.name} — {summary} {_citation_suffix(entity.citation_keys, entity.confidence)}".strip()


def _rule_line(rule: CausalRule) -> str:
    when, then = rule.definition.get("when", ""), rule.definition.get("then", "")
    return f"rule: when {when}, then {then} {_citation_suffix(rule.citation_keys, rule.confidence)}".strip()


def retrieve_pack_knowledge(
    db: Session,
    pack_ref: Mapping[str, Any],
    iso_codes: list[str],
    *,
    token_budget: int = 500,
) -> RetrievedKnowledge:
    """Retrieve a stable, dyad-aware knowledge excerpt with source labels.

    Ranking is intentionally data-independent: matching actors, dyad rules, then
    other sourced entities by type/key. This makes replay prompts reproducible.
    """
    if token_budget < 1:
        return RetrievedKnowledge(text="", token_count=0, citations=())
    slug, version = _ref(pack_ref)
    pack = db.query(ScenarioPack).filter_by(slug=slug, version=version, status="published").one_or_none()
    if pack is None:
        raise KnowledgeRetrievalError(f"Scenario pack not found: {slug}@{version}")

    codes = sorted({str(code).upper() for code in iso_codes if code})
    dyad_key = ":".join(codes)
    entities = db.query(KnowledgeEntity).filter_by(pack_id=pack.id).all()
    actors = sorted((item for item in entities if item.entity_type == "actor" and item.stable_key.upper() in codes), key=lambda item: item.stable_key)
    actor_ids = {item.id for item in actors}
    others = sorted((item for item in entities if item.id not in actor_ids), key=lambda item: (item.entity_type, item.stable_key))
    rules = sorted(
        db.query(CausalRule).filter(CausalRule.pack_id == pack.id).all(),
        key=lambda item: (0 if item.dyad_key == dyad_key else 1, item.stable_key),
    )
    candidates = [_entity_line(item) for item in actors] + [_rule_line(item) for item in rules] + [_entity_line(item) for item in others]

    selected: list[str] = []
    for candidate in candidates:
        if _token_count("\n".join([*selected, candidate])) > token_budget:
            continue
        selected.append(candidate)
    text = "\n".join(selected)
    citations: dict[str, str] = {}
    for line in selected:
        for part in line.split("[")[1:]:
            label = part.split("]", 1)[0]
            if " | " in label:
                key, confidence = label.split(" | ", 1)
                citations[key] = confidence
    return RetrievedKnowledge(
        text=text,
        token_count=_token_count(text),
        citations=tuple({"key": key, "confidence": citations[key]} for key in sorted(citations)),
    )
