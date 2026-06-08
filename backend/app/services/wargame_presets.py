"""Load curated wargame presets — skip LLM scenario parse when a preset is chosen."""

from __future__ import annotations

import json
from functools import lru_cache
from pathlib import Path

from sqlalchemy.orm import Session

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


def list_wargame_preset_summaries() -> list[WargamePresetSummary]:
    summaries: list[WargamePresetSummary] = []
    for record in _load_preset_records():
        try:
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
        except (KeyError, IndexError, TypeError):
            continue
    return summaries


def get_wargame_preset(preset_id: str) -> dict | None:
    normalized = (preset_id or "").strip().lower()
    for record in _load_preset_records():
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