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


_CONFIDENCE_LABELS = {"high", "medium", "low"}


@dataclass(frozen=True)
class ResolvedScenarioPack:
    slug: str
    version: int
    metadata: dict[str, Any]


def pack_constraints(scenario_config: Mapping[str, Any]) -> dict[str, Any] | None:
    """Return trusted curated constraints, never client-only configuration."""
    if _pack_ref(scenario_config) is None:
        return None
    constraints = scenario_config.get("scenario_pack_constraints")
    return dict(constraints) if isinstance(constraints, Mapping) else None


def format_pack_constraints_context(scenario_config: Mapping[str, Any]) -> str:
    """Give the game master the same authored boundaries enforced at runtime."""
    constraints = pack_constraints(scenario_config)
    if constraints is None:
        return ""
    limits = "; ".join(str(limit["description"]) for limit in constraints["capability_limits"])
    return (
        "CURATED SCENARIO BOUNDARIES (mandatory):\n"
        f"- Permitted domains: {', '.join(constraints['permitted_domains'])}.\n"
        f"- Unsupported capabilities: {limits}."
    )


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
    source_id_values = [
        item.get("id") if isinstance(item, Mapping) else None
        for item in sources
    ]
    if (
        not all(isinstance(source_id, str) and source_id.strip() for source_id in source_id_values)
        or len(set(source_id_values)) != len(source_id_values)
    ):
        raise ScenarioPackError("Scenario pack sources must have non-empty, unique stable ids")
    source_ids = set(source_id_values)
    for source in sources:
        # Confidence was absent from the original runtime pack contract. Keep
        # those immutable fixtures/loaders valid by treating omission as the
        # documented conservative default, while rejecting invalid explicit
        # labels in all newly authored data.
        if not isinstance(source, Mapping) or source.get("confidence", "medium") not in _CONFIDENCE_LABELS:
            raise ScenarioPackError("Scenario pack sources must have high, medium, or low confidence")
    triggers = metadata.get("triggers")
    if not isinstance(triggers, list) or not triggers:
        raise ScenarioPackError("Scenario pack must include a selectable trigger")
    trigger_ids: set[str] = set()
    for trigger in triggers:
        if not isinstance(trigger, Mapping) or not isinstance(trigger.get("id"), str) or not trigger["id"].strip():
            raise ScenarioPackError("Scenario pack triggers must have stable ids")
        trigger_id = trigger["id"]
        if trigger_id in trigger_ids:
            raise ScenarioPackError("Scenario pack triggers must have non-empty, unique stable ids")
        trigger_ids.add(trigger_id)
        trigger_source_ids = trigger.get("source_ids")
        if (
            not isinstance(trigger_source_ids, list)
            or not trigger_source_ids
            or not all(isinstance(source_id, str) for source_id in trigger_source_ids)
            or not set(trigger_source_ids) <= source_ids
        ):
            raise ScenarioPackError("Scenario pack triggers must have cited sources")
        if trigger.get("confidence", "medium") not in _CONFIDENCE_LABELS:
            raise ScenarioPackError("Scenario pack triggers must have high, medium, or low confidence")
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

    constraints = metadata.get("constraints")
    if not isinstance(constraints, Mapping):
        raise ScenarioPackError("Scenario pack must include constraints")
    permitted_domains = constraints.get("permitted_domains")
    if (
        not isinstance(permitted_domains, list)
        or not permitted_domains
        or not all(isinstance(domain, str) and domain.strip() for domain in permitted_domains)
        or len({domain.strip().lower() for domain in permitted_domains}) != len(permitted_domains)
    ):
        raise ScenarioPackError("Scenario pack constraints require unique permitted_domains")
    capability_limits = constraints.get("capability_limits")
    if not isinstance(capability_limits, list):
        raise ScenarioPackError("Scenario pack constraints require capability_limits")
    limit_ids: set[str] = set()
    for limit in capability_limits:
        if not isinstance(limit, Mapping):
            raise ScenarioPackError("Scenario pack capability limits must be objects")
        limit_id = limit.get("id")
        if not isinstance(limit_id, str) or not limit_id.strip() or limit_id in limit_ids:
            raise ScenarioPackError("Scenario pack capability limits require unique ids")
        limit_ids.add(limit_id)
        if not isinstance(limit.get("description"), str) or not limit["description"].strip():
            raise ScenarioPackError("Scenario pack capability limits require descriptions")
        prohibited_terms = limit.get("prohibited_terms")
        if (
            not isinstance(prohibited_terms, list)
            or not prohibited_terms
            or not all(isinstance(term, str) and term.strip() for term in prohibited_terms)
        ):
            raise ScenarioPackError("Scenario pack capability limits require prohibited_terms")
    for rung in rungs:
        allowed_domains = rung.get("allowed_domains") if isinstance(rung, Mapping) else None
        if (
            not isinstance(allowed_domains, list)
            or not allowed_domains
            or not all(isinstance(domain, str) and domain.strip() for domain in allowed_domains)
            or len({domain.strip().lower() for domain in allowed_domains}) != len(allowed_domains)
            or not {domain.strip().lower() for domain in allowed_domains}
            <= {domain.strip().lower() for domain in permitted_domains}
        ):
            raise ScenarioPackError(
                "Scenario pack rung allowed_domains must be non-empty, unique, and within permitted_domains"
            )

    learning_check = metadata.get("learning_check")
    if learning_check is not None:
        if not isinstance(learning_check, Mapping):
            raise ScenarioPackError("Scenario pack learning_check must be an object")
        question = learning_check.get("question")
        if not isinstance(question, str) or not question.strip() or len(question) > 600:
            raise ScenarioPackError("Scenario pack learning_check question must be non-empty and at most 600 characters")
        answers = learning_check.get("answers")
        if not isinstance(answers, list) or not 2 <= len(answers) <= 4:
            raise ScenarioPackError("Scenario pack learning_check answers must contain 2 to 4 answers")
        answer_ids: set[str] = set()
        for answer in answers:
            if not isinstance(answer, Mapping):
                raise ScenarioPackError("Scenario pack learning_check answers must be objects")
            answer_id = answer.get("id")
            if not isinstance(answer_id, str) or not answer_id.strip() or answer_id in answer_ids:
                raise ScenarioPackError("Scenario pack learning_check answers require unique non-empty ids")
            answer_ids.add(answer_id)
            label = answer.get("label")
            if not isinstance(label, str) or not label.strip() or len(label) > 240:
                raise ScenarioPackError("Scenario pack learning_check answer labels must be non-empty and at most 240 characters")
            feedback = answer.get("feedback")
            if not isinstance(feedback, str) or not feedback.strip() or len(feedback) > 600:
                raise ScenarioPackError("Scenario pack learning_check answer feedback must be non-empty and at most 600 characters")
        correct_answer_id = learning_check.get("correct_answer_id")
        if not isinstance(correct_answer_id, str) or correct_answer_id not in answer_ids:
            raise ScenarioPackError("Scenario pack learning_check correct_answer_id must name an authored answer")
        takeaway = learning_check.get("takeaway")
        if not isinstance(takeaway, str) or not takeaway.strip() or len(takeaway) > 900:
            raise ScenarioPackError("Scenario pack learning_check takeaway must be non-empty and at most 900 characters")


_SNAPSHOT_KEY = "_scenario_pack_metadata_snapshot"


def resolve_scenario_config(
    db: Session,
    scenario_config: Mapping[str, Any],
    *,
    trusted_pack_ref: tuple[str, int] | None = None,
) -> tuple[dict[str, Any], ResolvedScenarioPack | None]:
    """Return a trusted config with a DB-backed curated overlay, or legacy config."""
    config = deepcopy(dict(scenario_config))
    ref = _pack_ref(config)
    if ref is None:
        return config, None
    slug, version = ref
    snapshot = config.get(_SNAPSHOT_KEY)
    if (
        trusted_pack_ref == ref
        and isinstance(snapshot, Mapping)
        and snapshot.get("slug") == slug
        and snapshot.get("version") == version
        and isinstance(snapshot.get("metadata"), Mapping)
    ):
        # Turns and branches are deterministic replays of the exact authored
        # version selected at launch. Do not re-read mutable pack rows here.
        metadata = deepcopy(dict(snapshot["metadata"]))
    else:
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
        metadata = deepcopy(dict(pack.metadata_json or {}))
        # This snapshot is only honoured on later turns when the session's
        # immutable FK matches it (see trusted_pack_ref above).
        config[_SNAPSHOT_KEY] = {"slug": pack.slug, "version": pack.version, "metadata": deepcopy(metadata)}
    validate_pack_metadata(metadata)
    launch = metadata.get("launch")
    launch_scenario_config = launch.get("scenario_config") if isinstance(launch, Mapping) else None
    if isinstance(launch_scenario_config, Mapping):
        # Legacy preset records may contain only the immutable pack reference.
        # Hydrate the authored launch config, letting published pack values win
        # over any client-supplied copy while preserving the reference itself.
        config = {**config, **deepcopy(dict(launch_scenario_config))}
    config["scenario_pack"] = {"slug": slug, "version": version}
    config["escalation_overlay"] = deepcopy(metadata["escalation_overlay"])
    config["scenario_pack_constraints"] = deepcopy(metadata["constraints"])
    if isinstance(launch, Mapping) and isinstance(launch.get("sides"), list):
        launch_sides = [side.upper() for side in launch["sides"] if isinstance(side, str) and side.strip()]
        if launch_sides:
            # This is derived from the published pack (or its trusted replay
            # snapshot), never from client scenario configuration.
            config["_scenario_pack_launch_sides"] = launch_sides
    trigger_id = config.get("selected_trigger_id")
    triggers = metadata.get("triggers", [])
    if trigger_id is not None:
        selected_trigger = next(
            (trigger for trigger in triggers if isinstance(trigger, Mapping) and trigger.get("id") == trigger_id),
            None,
        )
        if selected_trigger is None:
            raise ScenarioPackError("Selected scenario trigger is not authored by this published pack")
    else:
        # Legacy sessions and pre-trigger-picker clients did not send a trigger.
        # Keep their established launch behavior by using the pack's documented
        # default (and only fall back to first authored trigger for old packs).
        default_trigger_id = launch.get("trigger_id") if isinstance(launch, Mapping) else None
        selected_trigger = next(
            (trigger for trigger in triggers if isinstance(trigger, Mapping) and trigger.get("id") == default_trigger_id),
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
    config["selected_trigger_id"] = selected_trigger["id"]
    config["trigger_event"] = str(selected_trigger.get("summary") or selected_trigger["id"])
    return config, ResolvedScenarioPack(slug=slug, version=version, metadata=metadata)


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
        off_ramps=[str(off_ramp) for off_ramp in rung.get("off_ramps", []) if isinstance(off_ramp, str)],
        citations=citations(rung.get("source_ids"), rung.get("confidence")),
    )
    return scene.model_copy(update={
        "scenario_pack": ScenarioPackRef(slug=ref[0], version=ref[1]),
        "trigger": trigger_card,
        "ladder_state": ladder_state,
    })
