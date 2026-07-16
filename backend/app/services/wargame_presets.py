"""Load curated wargame presets — skip LLM scenario parse when a preset is chosen."""

from __future__ import annotations

import json
from functools import lru_cache
from pathlib import Path

from sqlalchemy.orm import Session

from app.models.knowledge import ScenarioPack
from app.prompts import PromptNotFoundError, load_prompt
from app.schemas.wargame import Citation, TriggerCard, WargamePresetSummary
from app.services.scenario_pack_runtime import ScenarioPackError, validate_pack_metadata
from app.services.world_state_builder import WorldStateBuilder

PRESETS_PATH = Path(__file__).resolve().parent.parent / "seed" / "wargame_presets.json"


@lru_cache(maxsize=1)
def _load_preset_records() -> list[dict]:
    if not PRESETS_PATH.is_file():
        return []
    with open(PRESETS_PATH, encoding="utf-8") as handle:
        data = json.load(handle)
    return data if isinstance(data, list) else []


def _published_pack_preset(pack: ScenarioPack) -> dict | None:
    """Expose a pack only when its authored launch contract is complete."""
    metadata = dict(pack.metadata_json or {})
    try:
        validate_pack_metadata(metadata)
    except ScenarioPackError:
        return None
    launch = metadata.get("launch")
    if not isinstance(launch, dict):
        return None
    required = ("subtitle", "briefing", "prompt", "sides", "default_side", "region", "scenario_config")
    if any(key not in launch for key in required):
        return None
    scenario_config = launch.get("scenario_config")
    sides = launch.get("sides")
    if (
        not isinstance(scenario_config, dict)
        or not all(isinstance(launch.get(key), str) and launch[key].strip() for key in ("subtitle", "briefing", "prompt", "default_side"))
        or not isinstance(sides, list) or not sides or not all(isinstance(side, str) and side.strip() for side in sides)
        or launch["default_side"] not in sides
        or not isinstance(launch.get("region"), dict)
    ):
        return None
    trigger_ids = {trigger.get("id") for trigger in metadata["triggers"] if isinstance(trigger, dict)}
    if launch.get("trigger_id") not in trigger_ids or len(_trigger_cards(metadata)) != len(metadata["triggers"]):
        return None
    return {
        "id": pack.slug,
        "title": pack.title,
        "subtitle": launch["subtitle"],
        "briefing": launch["briefing"],
        "prompt": launch["prompt"],
        "sides": launch["sides"],
        "default_side": launch["default_side"],
        "tags": launch.get("tags", []),
        "region": launch["region"],
        "context_file": launch.get("context_file"),
        "hidden_objective": launch.get("hidden_objective"),
        "flashpoint_ids": launch.get("flashpoint_ids", []),
        "scenario_config": {
            **scenario_config,
            "scenario_pack": {"slug": pack.slug, "version": pack.version},
            "selected_trigger_id": launch.get("trigger_id"),
        },
        "triggers": _trigger_cards(metadata),
        "curation": _curation_summary(pack, metadata),
    }


def _curation_summary(pack: ScenarioPack, metadata: dict) -> dict:
    """Small player-safe provenance summary; source drafts never leave admin APIs."""
    order = {"low": 0, "medium": 1, "high": 2}
    # Runtime packs created before authoring safeguards had no source
    # confidence. Preserve their published contract with the conservative
    # documented default rather than exposing an invalid/null value.
    confidences = [source.get("confidence", "medium") for source in metadata.get("sources", []) if isinstance(source, dict)]
    confidence = min(confidences, key=lambda value: order.get(value, -1), default="low")
    freshness = metadata.get("freshness")
    if isinstance(freshness, dict):
        freshness = freshness.get("as_of") or freshness.get("reviewed_at")
    return {
        "pack_version": pack.version,
        "confidence": confidence,
        "freshness": str(freshness or pack.valid_from.isoformat()),
    }


def validate_pack_launch(pack: ScenarioPack) -> list[str]:
    """Return author-facing validation errors without making draft data public."""
    metadata = dict(pack.metadata_json or {})
    try:
        validate_pack_metadata(metadata)
    except ScenarioPackError as exc:
        return [str(exc)]
    if _published_pack_preset(pack) is None:
        return ["Scenario pack launch metadata is incomplete"]
    return []


def preview_scenario_pack(pack: ScenarioPack) -> dict:
    """Admin-only, non-persistent preview of a draft's launch surface."""
    errors = validate_pack_launch(pack)
    metadata = dict(pack.metadata_json or {})
    return {
        "id": pack.slug,
        "version": pack.version,
        "title": pack.title,
        "status": pack.status,
        "valid": not errors,
        "errors": errors,
        "triggers": _trigger_cards(metadata),
        "curation": _curation_summary(pack, metadata) if not errors else None,
    }


def _trigger_cards(metadata: dict) -> list[TriggerCard]:
    """Return only authored, source-resolved trigger cards for the public catalog."""
    sources = {
        source.get("id"): source
        for source in metadata.get("sources", [])
        if isinstance(source, dict) and isinstance(source.get("id"), str)
    }
    cards: list[TriggerCard] = []
    for trigger in metadata.get("triggers", []):
        if not isinstance(trigger, dict):
            continue
        source_ids = trigger.get("source_ids")
        if not isinstance(source_ids, list) or not source_ids or not all(source_id in sources for source_id in source_ids):
            continue
        try:
            cards.append(TriggerCard(
                id=trigger["id"], title=trigger.get("title") or trigger["id"],
                summary=trigger.get("summary") or trigger["id"],
                citations=[Citation(
                    key=source_id,
                    confidence=trigger.get("confidence") or sources[source_id].get("confidence", "medium"),
                    title=sources[source_id].get("title"), url=sources[source_id].get("url"),
                ) for source_id in source_ids],
            ))
        except (KeyError, TypeError):
            continue
    return cards


def _published_pack_presets(db: Session | None) -> list[dict]:
    if db is None:
        return []
    packs = (
        db.query(ScenarioPack)
        .filter(ScenarioPack.status == "published", ScenarioPack.is_current.is_(True))
        .order_by(ScenarioPack.title.asc())
        .all()
    )
    return [record for pack in packs if (record := _published_pack_preset(pack)) is not None]


def list_wargame_preset_summaries(db: Session | None = None) -> list[WargamePresetSummary]:
    summaries: list[WargamePresetSummary] = []
    records = [*_load_preset_records(), *_published_pack_presets(db)]
    seen_ids: set[str] = set()
    for record in records:
        try:
            if record["id"] in seen_ids:
                continue
            summaries.append(
                WargamePresetSummary(
                    id=record["id"],
                    title=record["title"],
                    subtitle=record["subtitle"],
                    briefing=record.get("briefing", ""),
                    prompt=record.get("prompt", ""),
                    sides=record.get("sides", []),
                    default_side=record.get("default_side", record.get("sides", ["IND"])[0]),
                    tags=record.get("tags", []),
                    region=record.get("region", {}),
                    triggers=record.get("triggers", []),
                    curation=record.get("curation"),
                )
            )
            seen_ids.add(record["id"])
        except (KeyError, IndexError, TypeError):
            continue
    return summaries


def get_wargame_preset(preset_id: str, db: Session | None = None) -> dict | None:
    normalized = (preset_id or "").strip().lower()
    for record in _load_preset_records():
        if str(record.get("id", "")).lower() == normalized:
            return record
    for record in _published_pack_presets(db):
        if str(record.get("id", "")).lower() == normalized:
            return record
    return None


def load_scenario_context(context_name: str | None) -> str:
    if not context_name:
        return ""
    try:
        return load_prompt(f"context/scenarios/{context_name}")
    except PromptNotFoundError:
        return ""


def build_preset_world_state(db: Session, preset: dict) -> dict:
    scenario_config = preset.get("scenario_config") or {}
    builder = WorldStateBuilder(db, enable_external_enrichment=False)
    world_state = builder.build(scenario_config)
    briefing = (preset.get("briefing") or "").strip()
    if briefing:
        existing = (world_state.get("recent_context") or "").strip()
        world_state["recent_context"] = (
            f"{briefing}\n\n{existing}" if existing else briefing
        )
    flashpoint_ids = preset.get("flashpoint_ids") or []
    if flashpoint_ids:
        world_state["_seed_flashpoints"] = flashpoint_ids
    return world_state
