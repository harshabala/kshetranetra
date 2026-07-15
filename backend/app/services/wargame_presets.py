"""Load curated wargame presets — skip LLM scenario parse when a preset is chosen."""

from __future__ import annotations

import json
from functools import lru_cache
from pathlib import Path

from sqlalchemy.orm import Session

from app.models.knowledge import ScenarioPack
from app.prompts import PromptNotFoundError, load_prompt
from app.schemas.wargame import WargamePresetSummary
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
    launch = metadata.get("launch")
    if not isinstance(launch, dict):
        return None
    required = ("subtitle", "briefing", "prompt", "sides", "default_side", "region", "scenario_config")
    if any(key not in launch for key in required):
        return None
    scenario_config = launch.get("scenario_config")
    if not isinstance(scenario_config, dict):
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
    }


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
