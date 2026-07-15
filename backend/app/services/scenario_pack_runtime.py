"""Runtime lookup and validation for versioned curated scenario packs.

The game engine consumes a normal scenario config.  A curated config adds only
an immutable ``scenario_pack`` reference; this module resolves that reference
to the published pack and injects its authored escalation overlay.  Keeping
the overlay server-side prevents a client supplied config from weakening the
pack's transition rules.
"""

from __future__ import annotations

from collections.abc import Mapping
from copy import deepcopy
from dataclasses import dataclass
from typing import Any

from sqlalchemy.orm import Session

from app.models.knowledge import ScenarioPack


class ScenarioPackError(ValueError):
    """Raised when a curated pack reference or its authored data is invalid."""


@dataclass(frozen=True)
class ResolvedScenarioPack:
    slug: str
    version: int
    metadata: dict[str, Any]


def _pack_ref(config: Mapping[str, Any]) -> tuple[str, int] | None:
    ref = config.get("scenario_pack")
    if not isinstance(ref, Mapping):
        return None
    slug, version = ref.get("slug"), ref.get("version")
    if not isinstance(slug, str) or not slug.strip() or not isinstance(version, int) or version < 1:
        raise ScenarioPackError("scenario_pack must contain a non-empty slug and positive integer version")
    return slug.strip(), version


def validate_pack_metadata(metadata: Mapping[str, Any]) -> None:
    """Check the minimum source/overlay linkage required before play."""
    sources = metadata.get("sources")
    overlay = metadata.get("escalation_overlay")
    if not isinstance(sources, list) or not sources:
        raise ScenarioPackError("Scenario pack must include cited sources")
    source_ids = {
        item.get("id") for item in sources
        if isinstance(item, Mapping) and isinstance(item.get("id"), str) and item["id"]
    }
    if not source_ids:
        raise ScenarioPackError("Scenario pack sources must have stable ids")
    if not isinstance(overlay, Mapping):
        raise ScenarioPackError("Scenario pack must include an escalation_overlay")
    rungs = overlay.get("rungs")
    transitions = overlay.get("legal_transitions")
    if not isinstance(rungs, list) or not rungs or not isinstance(transitions, Mapping):
        raise ScenarioPackError("Scenario pack escalation_overlay is incomplete")
    rung_levels = set()
    for rung in rungs:
        if not isinstance(rung, Mapping) or not isinstance(rung.get("level"), int):
            raise ScenarioPackError("Scenario pack escalation rungs must have integer levels")
        level = rung["level"]
        rung_levels.add(level)
        citations = rung.get("source_ids", rung.get("citation_keys", []))
        # Rungs may inherit the pack bibliography, but explicit citations must resolve.
        if citations and (not isinstance(citations, list) or not set(citations) <= source_ids):
            raise ScenarioPackError("Scenario pack rung cites an unknown source")
    for previous, allowed in transitions.items():
        try:
            previous_level = int(previous)
        except (TypeError, ValueError) as exc:
            raise ScenarioPackError("Scenario pack transition keys must be rung levels") from exc
        if previous_level not in rung_levels or not isinstance(allowed, list) or not set(allowed) <= rung_levels:
            raise ScenarioPackError("Scenario pack transition references an undefined rung")


def resolve_scenario_config(db: Session, scenario_config: Mapping[str, Any]) -> tuple[dict[str, Any], ResolvedScenarioPack | None]:
    """Return a trusted config with a DB-backed curated overlay, or legacy config."""
    config = deepcopy(dict(scenario_config))
    ref = _pack_ref(config)
    if ref is None:
        return config, None
    slug, version = ref
    pack = (
        db.query(ScenarioPack)
        .filter(
            ScenarioPack.slug == slug,
            ScenarioPack.version == version,
            ScenarioPack.status == "published",
        )
        .one_or_none()
    )
    if pack is None:
        raise ScenarioPackError(f"Published scenario pack not found: {slug}@{version}")
    metadata = dict(pack.metadata_json or {})
    validate_pack_metadata(metadata)
    config["scenario_pack"] = {"slug": pack.slug, "version": pack.version}
    config["escalation_overlay"] = deepcopy(metadata["escalation_overlay"])
    return config, ResolvedScenarioPack(slug=pack.slug, version=pack.version, metadata=metadata)
