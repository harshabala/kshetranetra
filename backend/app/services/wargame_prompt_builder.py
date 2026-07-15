"""Prompt building utilities for the wargame master."""

import json
from sqlalchemy.orm import Session
from app.models.game_session import GameTurn
from app.prompts import load_prompt
from app.services.wargame_context import format_escalation_reference
from app.services.prompt_safety import (
    MAX_SCENARIO_TEXT_LENGTH,
    sanitize_user_input,
    wrap_user_content,
)


def build_system_prompt(
    *,
    player_side: str,
    scenario_title: str,
    world_context: str,
    geography_context: str = "",
    scenario_context: str = "",
    binding_adjudication_json: str = "",
    red_commander_plan_json: str = "",
) -> str:
    """Build the core system prompt for the wargame LLM."""
    world_knowledge = load_prompt("context/world_knowledge")
    system_contract = load_prompt("game_master/system")
    escalation_reference = format_escalation_reference()
    
    scenario_block = ""
    if scenario_context and scenario_context.strip():
        wrapped_context = wrap_user_content(
            sanitize_user_input(
                scenario_context,
                max_length=MAX_SCENARIO_TEXT_LENGTH,
            ),
            label="SCENARIO_CONTEXT",
        )
        scenario_block = f"---\n\n{wrapped_context}\n\n"
        
    return (
        f"{system_contract}\n\n"
        f"---\n\n{world_knowledge}\n\n"
        f"---\n\n{escalation_reference}\n\n"
        f"{scenario_block}"
        f"Active session:\n"
        f"- player_side: {player_side}\n"
        f"- scenario_title: {scenario_title}\n"
        f"- world_context:\n{world_context}\n"
        f"- geography_reference:\n{geography_context or 'No geography reference available.'}"
        f"\n- binding_adjudication (authoritative; do not alter):\n{binding_adjudication_json or 'None'}"
        f"\n- red_commander_plan (authoritative opponent intent):\n{red_commander_plan_json or 'None'}"
    )


def scenario_title(scenario_config: dict) -> str:
    """Generate a display title for the scenario."""
    trigger = scenario_config.get("trigger_event", "Unnamed conflict")
    theaters = scenario_config.get("geographic_scope", {}).get("primary_theaters", [])
    if theaters:
        return f"{trigger} ({', '.join(theaters[:2])})"
    return str(trigger)[:120]


def country_name(world_state: dict, iso: str) -> str:
    """Look up a country's full name by ISO code."""
    for actor in world_state.get("actors", []):
        country = actor.get("country", {})
        if country.get("iso_code", "").upper() == iso.upper():
            return country.get("name", iso)
    return iso.upper()


def belligerents_summary(scenario_config: dict) -> str:
    """Format the list of belligerents for prompt injection."""
    lines = []
    for country in scenario_config.get("countries", []):
        iso = country.get("iso_code", "???")
        role = country.get("role", "belligerent")
        name = country.get("name", iso)
        lines.append(f"- {iso} ({name}): {role}")
    return "\n".join(lines) or "- none identified"


def turn_history_summary(db: Session, session_id) -> str:
    """Format a short history of recent turns for prompt injection."""
    turns = (
        db.query(GameTurn)
        .filter(GameTurn.session_id == session_id)
        .order_by(GameTurn.turn_number.asc())
        .all()
    )
    if not turns:
        return "No prior turns."

    lines = []
    for turn in turns[-5:]:
        scene = turn.scene if isinstance(turn.scene, dict) else {}
        decision = turn.player_decision or "opening"
        lines.append(
            f"Turn {turn.turn_number}: decision={decision}; "
            f"escalation={scene.get('escalation_level', '?')}; "
            f"summary={str(scene.get('situation', ''))[:180]}"
        )
    return "\n".join(lines)
