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
from app.schemas.wargame import Citation, LadderState, ScenarioPackRef, Scene, TriggerCard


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
    triggers = metadata.get("triggers")
    if not isinstance(triggers, list) or not triggers:
        raise ScenarioPackError("Scenario pack must include a selectable trigger")
    for trigger in triggers:
        if not isinstance(trigger, Mapping) or not isinstance(trigger.get("id"), str) or not trigger["id"].strip():
            raise ScenarioPackError("Scenario pack triggers must have stable ids")
        trigger_source_ids = trigger.get("source_ids")
        if (
            not isinstance(trigger_source_ids, list)
            or not trigger_source_ids
            or not all(isinstance(source_id, str) for source_id in trigger_source_ids)
            or not set(trigger_source_ids) <= source_ids
        ):
            raise ScenarioPackError("Scenario pack triggers must have cited sources")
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
    trigger_id = config.get("selected_trigger_id")
    triggers = metadata.get("triggers", [])
    selected_trigger = next(
        (trigger for trigger in triggers if isinstance(trigger, Mapping) and trigger.get("id") == trigger_id),
        None,
    )
    if selected_trigger is None and triggers:
        selected_trigger = next((trigger for trigger in triggers if isinstance(trigger, Mapping)), None)
    if not isinstance(selected_trigger, Mapping):
        raise ScenarioPackError("Scenario pack must include a selectable trigger")
    source_by_id = {
        source["id"]: source for source in metadata["sources"]
        if isinstance(source, Mapping) and isinstance(source.get("id"), str)
    }
    trigger_source_ids = selected_trigger.get("source_ids", [])
    if not isinstance(trigger_source_ids, list) or not trigger_source_ids or not set(trigger_source_ids) <= set(source_by_id):
        raise ScenarioPackError("Selected scenario trigger must have cited sources")
    config["_curated_provenance"] = {
        "trigger": deepcopy(dict(selected_trigger)),
        "sources": deepcopy(source_by_id),
    }
    return config, ResolvedScenarioPack(slug=pack.slug, version=pack.version, metadata=metadata)


def hydrate_scene_provenance(scene: Scene, scenario_config: Mapping[str, Any]) -> Scene:
    """Overwrite curated Scene provenance from trusted pack metadata, never model output."""
    ref = _pack_ref(scenario_config)
    provenance = scenario_config.get("_curated_provenance")
    if ref is None or not isinstance(provenance, Mapping):
        return scene
    sources = provenance.get("sources", {})
    trigger = provenance.get("trigger")
    ladder = scenario_config.get("escalation_overlay", {})
    if not isinstance(sources, Mapping) or not isinstance(trigger, Mapping) or not isinstance(ladder, Mapping):
        raise ScenarioPackError("Curated scenario provenance is incomplete")

    def citations(source_ids: object, confidence: object) -> list[Citation]:
        if not isinstance(source_ids, list) or not source_ids:
            raise ScenarioPackError("Curated provenance requires cited sources")
        result = []
        for source_id in source_ids:
            source = sources.get(source_id)
            if not isinstance(source, Mapping):
                raise ScenarioPackError("Curated provenance references an unknown source")
            result.append(Citation(
                key=str(source_id), confidence=str(confidence or source.get("confidence", "medium")),
                title=source.get("title"), url=source.get("url"),
            ))
        return result

    rung = next((item for item in ladder.get("rungs", []) if isinstance(item, Mapping) and item.get("level") == scene.escalation_level), None)
    if not isinstance(rung, Mapping):
        raise ScenarioPackError("Scene escalation level is not defined by the curated ladder")
    trigger_card = TriggerCard(
        id=str(trigger["id"]), title=str(trigger.get("title") or trigger["id"]),
        summary=str(trigger.get("summary") or trigger["id"]),
        citations=citations(trigger.get("source_ids"), trigger.get("confidence")),
    )
    ladder_state = LadderState(
        rung=scene.escalation_level, label=str(rung.get("id") or rung["level"]),
        description=", ".join(str(signal) for signal in rung.get("signals", [])) or str(rung.get("id") or rung["level"]),
        allowed_domains=list(rung.get("allowed_domains", [])),
        citations=citations(rung.get("source_ids"), rung.get("confidence")),
    )
    return scene.model_copy(update={
        "scenario_pack": ScenarioPackRef(slug=ref[0], version=ref[1]),
        "trigger": trigger_card,
        "ladder_state": ladder_state,
    })
