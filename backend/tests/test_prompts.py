import re
from pathlib import Path

import pytest

from app.prompts import PromptNotFoundError, load_prompt

PROMPTS_DIR = Path(__file__).resolve().parents[1] / "app" / "prompts"
PLACEHOLDER_RE = re.compile(r"\{[a-zA-Z_][a-zA-Z0-9_]*\}")


def _discover_production_prompts() -> list[str]:
    names: list[str] = []
    for path in sorted(PROMPTS_DIR.rglob("*.md")):
        rel = path.relative_to(PROMPTS_DIR)
        if rel.parts[0] == "_samples":
            continue
        names.append(str(rel.with_suffix("")).replace("\\", "/"))
    return names


PRODUCTION_PROMPTS = _discover_production_prompts()

# Templates that are substituted at runtime; fixtures must resolve all placeholders.
PROMPT_FIXTURES: dict[str, dict[str, str]] = {
    "context/world_knowledge": {
        "world_context": "IND: 1.4M active; PAK: 650k active; LAC theater excerpt.",
    },
    "game_master/opening": {
        "scenario_title": "Taiwan Strait Crisis",
        "player_side": "TWN",
        "player_side_name": "Taiwan",
        "scenario_config_json": '{"conflict_type": "naval_standoff"}',
        "trigger_event": "PLA exercises cross the median line",
        "belligerents_summary": "CHN (aggressor) vs TWN (defender)",
        "primary_theaters": "Taiwan Strait, South China Sea",
        "time_horizon_days": "30",
        "world_context": "Naval and air order-of-battle excerpt.",
    },
    "game_master/resolve_turn": {
        "turn_number": "3",
        "scenario_title": "Taiwan Strait Crisis",
        "player_side": "TWN",
        "sim_time": "Day 5, 0600 local",
        "escalation_level": "6",
        "player_decision": "Deploy ASW patrols east of Taiwan",
        "chosen_choice_json": '{"id": "asw_patrol", "label": "ASW patrol"}',
        "prior_scene_json": '{"turn": 2, "situation": "PLA fleet maneuvers."}',
        "turn_history_summary": "Turn 1: crisis opens. Turn 2: first shots avoided.",
        "world_context": "Force readiness and missile ranges excerpt.",
        "next_turn_number": "4",
        "binding_adjudication_json": '{"success_probability": 0.55}',
        "red_commander_plan_json": '{"actor": "CHN"}',
    },
    "image/combat_moment": {
        "prompt_hint": "Artillery duel at high altitude",
        "focus_region": "Ladakh",
        "sim_time": "Day 12",
        "belligerents": "IND, CHN",
    },
    "image/map_brief": {
        "prompt_hint": "Diagrammatic LAC sector overview",
        "focus_region": "Ladakh",
        "escalation_level": "5",
        "active_domains": "land, air",
    },
    "image/mission_loading": {
        "prompt_hint": "Carrier group transits strait",
        "loading_brief_text": "Strike package loads while escorts screen the formation.",
        "focus_region": "Taiwan Strait",
        "player_side": "USA",
        "active_domains": "naval, air",
    },
    "image/newsroom": {
        "prompt_hint": "Breaking: naval incident at median line",
        "scenario_title": "Taiwan Strait Crisis",
        "sim_time": "Day 3 evening",
    },
    "image/nuclear": {
        "prompt_hint": "Escalation briefing slide",
        "focus_region": "South Asia",
        "escalation_level": "9",
        "belligerents": "IND, PAK",
    },
    "image/satellite": {
        "prompt_hint": "Armor concentration near border",
        "focus_region": "Punjab sector",
        "sim_time": "Day 7, 0400 local",
    },
    "video/recap_clip": {
        "turn": "3",
        "sim_time": "Day 2, 0600",
        "focus_region": "Punjab border / LoC",
        "situation_excerpt": "PAF scrambles fighters as both governments trade accusations.",
        "video_prompt": "Breaking news: missile incident on the India-Pakistan border.",
    },
}

# Static system prompts — no substitution; must load cleanly as-is.
STATIC_PROMPTS = (
    "scenario/parse",
    "simulation/step",
    "research/chat",
)

# Key parameterized templates — raw file must contain documented placeholders.
EXPECTED_PLACEHOLDERS: dict[str, set[str]] = {
    "game_master/opening": {
        "scenario_title",
        "player_side",
        "player_side_name",
        "scenario_config_json",
        "trigger_event",
        "belligerents_summary",
        "primary_theaters",
        "time_horizon_days",
        "world_context",
    },
    "game_master/resolve_turn": {
        "turn_number",
        "scenario_title",
        "player_side",
        "sim_time",
        "escalation_level",
        "player_decision",
        "chosen_choice_json",
        "prior_scene_json",
        "turn_history_summary",
        "world_context",
        "next_turn_number",
        "binding_adjudication_json",
        "red_commander_plan_json",
    },
    "image/map_brief": {"prompt_hint", "focus_region", "escalation_level", "active_domains"},
    "game_master/system": {"player_side", "scenario_title", "world_context", "world_knowledge"},
}


def test_game_master_system_loads_without_substitution():
    """system.md embeds JSON examples with braces; load static, substitute at compose time."""
    text = load_prompt("game_master/system")
    assert "KshetraNetra Game Master" in text
    for var in EXPECTED_PLACEHOLDERS["game_master/system"]:
        assert "{" + var + "}" in text


def test_load_sample_template():
    text = load_prompt("_samples/hello")
    assert "Hello, {player}!" in text
    assert "Welcome to {scenario}." in text


def test_load_prompt_substitutes_vars():
    text = load_prompt("_samples/hello", player="Commander", scenario="Taiwan Strait")
    assert "Hello, Commander!" in text
    assert "Welcome to Taiwan Strait." in text
    assert "Unknown: {unresolved}." in text


def test_load_prompt_missing_template_raises():
    with pytest.raises(PromptNotFoundError, match="not found"):
        load_prompt("does/not/exist")


@pytest.mark.parametrize("name", PRODUCTION_PROMPTS)
def test_all_production_templates_load(name: str):
    text = load_prompt(name)
    assert text.strip(), f"Prompt {name!r} loaded empty"


@pytest.mark.parametrize("name", STATIC_PROMPTS)
def test_static_prompts_have_no_unresolved_placeholders(name: str):
    text = load_prompt(name)
    unresolved = PLACEHOLDER_RE.findall(text)
    assert not unresolved, f"{name} has unresolved placeholders: {unresolved}"


@pytest.mark.parametrize("name,placeholders", EXPECTED_PLACEHOLDERS.items())
def test_key_templates_document_expected_placeholders(name: str, placeholders: set[str]):
    text = load_prompt(name)
    found = set(PLACEHOLDER_RE.findall(text))
    found = {p.strip("{}") for p in found}
    missing = placeholders - found
    assert not missing, f"{name} missing expected placeholders: {sorted(missing)}"


@pytest.mark.parametrize("name", list(PROMPT_FIXTURES.keys()))
def test_prompt_fixtures_resolve_all_placeholders(name: str):
    fixtures = PROMPT_FIXTURES[name]
    text = load_prompt(name, **fixtures)
    unresolved = PLACEHOLDER_RE.findall(text)
    assert not unresolved, f"{name} still has unresolved placeholders: {unresolved}"
