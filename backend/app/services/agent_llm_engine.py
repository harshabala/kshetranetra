"""Local agent LLM — structured JSON for scenarios and simulation steps (no external API)."""

from __future__ import annotations

import json
import re
from typing import Any

# ISO3 hints for common scenario actors
_COUNTRY_ALIASES: dict[str, tuple[str, str]] = {
    "india": ("IND", "India"),
    "china": ("CHN", "China"),
    "pakistan": ("PAK", "Pakistan"),
    "taiwan": ("TWN", "Taiwan"),
    "russia": ("RUS", "Russia"),
    "ukraine": ("UKR", "Ukraine"),
    "israel": ("ISR", "Israel"),
    "iran": ("IRN", "Iran"),
    "usa": ("USA", "United States"),
    "united states": ("USA", "United States"),
    "nato": ("USA", "United States"),
    "north korea": ("PRK", "North Korea"),
    "south korea": ("KOR", "South Korea"),
    "japan": ("JPN", "Japan"),
}

_THEATER_COORDS: dict[str, dict[str, float]] = {
    "ladakh": {"lat": 34.2, "lng": 78.0},
    "kashmir": {"lat": 34.1, "lng": 74.8},
    "south_china_sea": {"lat": 12.0, "lng": 114.0},
    "taiwan_strait": {"lat": 24.5, "lng": 119.5},
    "golan": {"lat": 33.0, "lng": 35.8},
    "gaza": {"lat": 31.5, "lng": 34.5},
    "donbas": {"lat": 48.0, "lng": 37.8},
    "crimea": {"lat": 45.3, "lng": 34.1},
    "hormuz": {"lat": 26.5, "lng": 56.5},
    "default": {"lat": 28.6, "lng": 77.2},
}


def agent_complete(messages: list[dict], system_prompt: str | None = None) -> dict:
    """Return structured JSON for scenario parsing or simulation steps."""
    system = system_prompt or ""
    system_lower = system.lower()
    user_text = _last_user_content(messages)

    if "geopolitical scenario analyst" in system_lower or "extract structured" in system_lower:
        return _parse_scenario(user_text)
    if "military strategist" in system_lower or "simulate the next time step" in system_lower:
        return _simulate_step(user_text)
    if "game master" in system_lower or "emit one valid scene" in system_lower or "scene json" in system_lower:
        return _wargame_scene(user_text, system)
    if "research" in system_lower and "chat" in system_lower:
        return {"reply": "Analysis complete based on current run context.", "fork_scenario": False}
    if 'return json only: {"ok": true}' in system_lower or system_lower.strip().endswith('{"ok": true}'):
        return {"ok": True}
    return {"ok": True, "note": "agent response"}


def _last_user_content(messages: list[dict]) -> str:
    for msg in reversed(messages):
        if msg.get("role") == "user":
            return str(msg.get("content", ""))
    return ""


def _detect_countries(text: str) -> list[dict]:
    lower = text.lower()
    found: list[dict] = []
    seen: set[str] = set()
    for alias, (iso, name) in _COUNTRY_ALIASES.items():
        if alias in lower and iso not in seen:
            seen.add(iso)
            role = "neutral"
            if any(w in lower for w in ("escalat", "clash", "attack", "incursion", "strike")):
                if len(found) == 0:
                    role = "aggressor"
                elif len(found) == 1:
                    role = "defender"
            found.append({"iso_code": iso, "role": role, "name": name})
    if len(found) >= 2:
        if found[0]["role"] == found[1]["role"] == "neutral":
            found[0]["role"] = "aggressor"
            found[1]["role"] = "defender"
    return found[:6]


def _theater_from_text(text: str) -> tuple[str, dict[str, float]]:
    lower = text.lower()
    for key, coords in _THEATER_COORDS.items():
        if key == "default":
            continue
        if key.replace("_", " ") in lower or key in lower:
            return key.replace("_", " ").title(), coords
    if "ladakh" in lower:
        return "Ladakh", _THEATER_COORDS["ladakh"]
    if "border" in lower:
        return "Border theater", _THEATER_COORDS["default"]
    return "Primary theater", _THEATER_COORDS["default"]


def _parse_scenario(prompt: str) -> dict:
    countries = _detect_countries(prompt)
    if len(countries) < 2:
        return {
            "valid": False,
            "reason": "Could not identify at least two countries. Name specific nations in your scenario.",
        }

    theater_name, _ = _theater_from_text(prompt)
    lower = prompt.lower()
    conflict_type = "border_skirmish"
    if "naval" in lower or "sea" in lower:
        conflict_type = "naval_standoff"
    elif "cyber" in lower or "hybrid" in lower:
        conflict_type = "hybrid"
    elif "war" in lower or "invasion" in lower:
        conflict_type = "conventional_war"

    aggressor = next((c["iso_code"] for c in countries if c["role"] == "aggressor"), countries[0]["iso_code"])
    defender = next((c["iso_code"] for c in countries if c["role"] == "defender"), countries[1]["iso_code"])

    return {
        "valid": True,
        "reason": "",
        "countries": countries,
        "trigger_event": prompt.strip()[:500],
        "conflict_type": conflict_type,
        "geographic_scope": {
            "primary_theaters": [theater_name],
            "region": theater_name,
        },
        "implied_alliances": [
            {"countries": [aggressor, defender], "type": "adversarial"},
        ],
        "time_horizon_days": 6,
        "time_resolution": "day",
    }


def _extract_json_block(text: str, label: str) -> Any:
    marker = f"{label}:"
    idx = text.find(marker)
    if idx < 0:
        return None
    chunk = text[idx + len(marker) :].strip()
    # Grab first JSON array/object on following lines
    for opener, closer in (("[", "]"), ("{", "}")):
        start = chunk.find(opener)
        if start < 0:
            continue
        depth = 0
        for i, ch in enumerate(chunk[start:], start):
            if ch == opener:
                depth += 1
            elif ch == closer:
                depth -= 1
                if depth == 0:
                    try:
                        return json.loads(chunk[start : i + 1])
                    except json.JSONDecodeError:
                        break
    return None


def _simulate_step(context: str) -> dict:
    step_match = re.search(r"SIMULATE STEP\s+(\d+)", context, re.IGNORECASE)
    step_number = int(step_match.group(1)) if step_match else 1

    actors_raw = _extract_json_block(context, "Actors") or []
    actors = actors_raw if isinstance(actors_raw, list) else []
    geography_raw = _extract_json_block(context, "Geography") or {}
    geography = geography_raw
    if isinstance(geography, list):
        geography = geography[0] if geography and isinstance(geography[0], dict) else {}
    if not isinstance(geography, dict):
        geography = {}
    iso_codes = [a.get("iso_code") or a.get("country") for a in actors if isinstance(a, dict)]
    iso_codes = [c for c in iso_codes if c][:4]
    if len(iso_codes) < 2:
        iso_codes = ["IND", "CHN"]

    theater = geography.get("primary_theater") or geography.get("region") or "theater"
    coords = _THEATER_COORDS.get("default", {"lat": 28.6, "lng": 77.2})
    for key, c in _THEATER_COORDS.items():
        if key in str(theater).lower().replace(" ", "_"):
            coords = c
            break

    tension = min(95, 35 + step_number * 8)
    event_types = ["movement", "combat", "diplomatic", "supply", "escalation"]
    events = []
    for i in range(min(3, 2 + (step_number % 2))):
        etype = event_types[(step_number + i) % len(event_types)]
        offset = 0.15 * i
        events.append(
            {
                "event_type": etype,
                "description": _event_description(etype, iso_codes, step_number, theater),
                "location": {"lat": round(coords["lat"] + offset, 4), "lng": round(coords["lng"] + offset, 4)},
                "actors": iso_codes[:2],
                "outcome": _event_outcome(etype, step_number),
                "significance": "high" if step_number > 3 and etype in ("combat", "escalation") else "medium",
            }
        )

    return {
        "step_number": step_number,
        "sim_time": f"Day {step_number}",
        "events": events,
        "state_update": {
            "force_changes": [
                {"country": iso_codes[0], "category": "manpower", "delta": -50 * step_number},
                {"country": iso_codes[1], "category": "equipment", "delta": -2 * step_number},
            ],
            "tension_level": tension,
            "narrative_summary": (
                f"Day {step_number}: Operations intensify near {theater}. "
                f"{iso_codes[0]} and {iso_codes[1]} trade maneuvers, fires, and diplomatic signals. "
                f"Tension index rises to {tension}/100 as both sides reposition and absorb losses."
            ),
        },
    }


def _event_description(etype: str, actors: list[str], step: int, theater: str) -> str:
    a, b = actors[0], actors[1] if len(actors) > 1 else "opposing force"
    if etype == "movement":
        return f"{a} armored elements reposition along the {theater} axis, closing within artillery range of {b} forward nodes."
    if etype == "combat":
        return f"Limited clashes erupt as {a} probes {b} defensive belts; both sides report equipment damage and localized casualties."
    if etype == "diplomatic":
        return f"Regional capitals issue competing statements after day {step} incidents, with back-channel talks failing to secure a pause."
    if etype == "supply":
        return f"Logistics convoys for {a} face interdiction risk near {theater}, forcing reroutes and delaying resupply windows."
    return f"Escalation indicators climb as {a} and {b} authorize expanded rules of engagement near {theater}."


def _extract_field(text: str, key: str) -> str | None:
    pattern = rf"(?im)^{re.escape(key)}\s*:\s*(.+)$"
    match = re.search(pattern, text)
    if match:
        return match.group(1).strip()
    return None


def _extract_json_after_heading(text: str, heading: str) -> dict | list | None:
    """Parse a fenced JSON block that follows a markdown heading."""
    pattern = rf"{re.escape(heading)}.*?```(?:json)?\s*\n(.*?)\n```"
    match = re.search(pattern, text, re.I | re.S)
    if not match:
        return None
    try:
        return json.loads(match.group(1))
    except json.JSONDecodeError:
        return None


def _extract_escalation_level(user_text: str) -> int | None:
    """Read the escalation level embedded in resolve_turn session state."""
    match = re.search(
        r"\*\*Escalation \(start of turn\):\*\*\s*(\d+)/10",
        user_text,
        re.I,
    )
    if match:
        return int(match.group(1))
    return None


def _compute_escalation_delta(player_decision: str) -> int:
    order = player_decision.lower()
    if any(k in order for k in ("nuclear", "punitive", "first strike", "mobiliz")):
        return 2
    if any(k in order for k in ("strike", "fire", "attack", "offensive")):
        return 2
    if any(k in order for k in ("apolog", "de-escalat", "hotline", "stand down", "withdraw")):
        return -1
    if any(k in order for k in ("scramble", "cap", "isr", "satellite", "air defense", "notam")):
        return 1
    return 1


def _extract_player_decision(user_text: str) -> str:
    """Pull the player's order from resolve_turn prompt formatting."""
    direct = _extract_field(user_text, "player_decision")
    if direct:
        return direct

    match = re.search(
        r"Player's decision this turn:\s*```\s*\n(.+?)\n```",
        user_text,
        re.I | re.S,
    )
    if match:
        return match.group(1).strip()

    match = re.search(r"(?im)(?:freetext|choice):[^\n]+", user_text)
    if match:
        return match.group(0).strip()

    return ""


def _extract_json_after_label(text: str, label: str) -> dict | list | None:
    marker = f"{label}"
    idx = text.lower().find(marker.lower())
    if idx < 0:
        return None
    chunk = text[idx:]
    brace = chunk.find("{")
    bracket = chunk.find("[")
    starts = [i for i in (brace, bracket) if i >= 0]
    if not starts:
        return None
    start = min(starts)
    opener = chunk[start]
    closer = "}" if opener == "{" else "]"
    depth = 0
    for i, ch in enumerate(chunk[start:], start):
        if ch == opener:
            depth += 1
        elif ch == closer:
            depth -= 1
            if depth == 0:
                try:
                    return json.loads(chunk[start : i + 1])
                except json.JSONDecodeError:
                    return None
    return None


def _iso_codes_from_config(config: dict) -> list[str]:
    codes = []
    for country in config.get("countries", []):
        iso = country.get("iso_code")
        if iso:
            codes.append(str(iso).upper())
    return codes[:4]


def _resolve_expected_turn(user_text: str) -> int:
    """Infer the Scene.turn the game master prompt expects."""
    next_turn_s = _extract_field(user_text, "next_turn_number")
    if next_turn_s and next_turn_s.isdigit():
        return int(next_turn_s)

    match = re.search(r"`?turn`? must equal \*\*(\d+)\*\*", user_text, re.I)
    if match:
        return int(match.group(1))

    match = re.search(r"Generate \*\*turn (\d+)\*\*", user_text, re.I)
    if match:
        return int(match.group(1))

    prior_scene = _extract_json_after_label(user_text, "prior_scene_json")
    if not isinstance(prior_scene, dict) or not prior_scene:
        prior_scene = _extract_json_after_heading(
            user_text, "## Prior Turn (for continuity)"
        )
    if isinstance(prior_scene, dict) and prior_scene.get("turn"):
        return int(prior_scene["turn"]) + 1

    match = re.search(r"Adjudicate \*\*turn (\d+)\*\*", user_text, re.I)
    if match:
        return int(match.group(1)) + 1

    return 1


def _wargame_scene(user_text: str, system_text: str) -> dict:
    """Build a valid Scene JSON for turn-based wargame (composer provider)."""
    turn = _resolve_expected_turn(user_text)

    player_side = (_extract_field(user_text, "player_side") or _extract_field(system_text, "player_side") or "IND").upper()
    if len(player_side) != 3:
        player_side = "IND"

    scenario_config = _extract_json_after_label(user_text, "scenario_config_json") or {}
    if not isinstance(scenario_config, dict):
        scenario_config = {}

    prior_scene = _extract_json_after_label(user_text, "prior_scene_json") or {}
    if not isinstance(prior_scene, dict) or not prior_scene:
        prior_scene = _extract_json_after_heading(
            user_text, "## Prior Turn (for continuity)"
        ) or {}
    if not isinstance(prior_scene, dict):
        prior_scene = {}

    player_decision = _extract_player_decision(user_text)
    trigger = str(scenario_config.get("trigger_event") or user_text[:200])
    theaters = scenario_config.get("geographic_scope", {}).get("primary_theaters", [])
    theater_name = theaters[0] if theaters else _theater_from_text(trigger)[0]
    _, coords = _theater_from_text(trigger + " " + theater_name)

    iso_codes = _iso_codes_from_config(scenario_config)
    if len(iso_codes) < 2:
        iso_codes = _detect_countries(trigger)
        iso_codes = [c["iso_code"] for c in iso_codes] or ["IND", "PAK"]

    opponents = [c for c in iso_codes if c != player_side]
    opponent = opponents[0] if opponents else ("PAK" if player_side == "IND" else "IND")

    prompt_escalation = _extract_escalation_level(user_text)
    if turn == 1:
        trigger_lower = trigger.lower()
        escalation = (
            4
            if any(k in trigger_lower for k in ("missile", "border", "strike", "war"))
            else 3
        )
    else:
        prior_escalation = prompt_escalation
        if prior_escalation is None and prior_scene:
            prior_escalation = int(prior_scene.get("escalation_level", 3))
        if prior_escalation is None:
            prior_escalation = 3
        delta = _compute_escalation_delta(player_decision)
        escalation = max(1, min(10, prior_escalation + delta))

    if turn == 1:
        situation = (
            f"Crisis opens: {trigger.strip()[:400]} "
            f"You command {player_side}. {opponent} demands answers as both capitals go to heightened alert."
        )
    else:
        order_lower = player_decision.lower()
        if any(k in order_lower for k in ("scramble", "air", "isr", "satellite")):
            action = (
                "Your air-defense and ISR posture surges: combat air patrols are airborne and "
                "space-based assets retask over forward bases."
            )
        elif any(k in order_lower for k in ("civilian", "notam", "alert")):
            action = (
                "Civil-aviation warnings are issued over the crisis box while the military "
                "posture tightens across the theater."
            )
        else:
            action = f"After your orders ({player_decision[:120]}), commanders execute within political limits."

        situation = (
            f"Turn {turn}: {action} "
            f"{opponent} counters with mobilization and sharp diplomatic warnings. "
            f"The {theater_name} sector remains the focal point."
        )

    choices = _default_choices(turn, player_side, opponent, escalation)
    forces = {
        player_side: {
            "readiness": round(max(0.55, 0.9 - turn * 0.04), 2),
            "losses": [] if turn <= 2 else ["Localized equipment damage"],
            "notable": "Command authority confirmed; forces on heightened readiness",
        },
        opponent: {
            "readiness": round(max(0.6, 0.88 - turn * 0.03), 2),
            "losses": [],
            "notable": "Opponent matching posture; probing for escalation thresholds",
        },
    }

    outcome = None
    if turn >= 6 and escalation >= 8:
        outcome = "stalemate"
    elif turn >= 8:
        outcome = "victory" if escalation < 7 else "catastrophe"

    domains = ["land", "air", "diplomacy"]
    if "missile" in trigger.lower() or "naval" in trigger.lower():
        domains = ["land", "air", "naval", "diplomacy"]
    if escalation >= 7:
        domains.append("nuclear")

    return {
        "turn": turn,
        "sim_time": f"Day {turn}",
        "situation": situation,
        "map": {
            "focus_region": theater_name,
            "highlights": [
                {
                    "region": theater_name,
                    "coords": [coords["lat"], coords["lng"]],
                    "intensity": "high" if escalation >= 5 else "medium",
                    "label": f"{opponent} response axis",
                    "why": f"Primary flashpoint after turn {turn} developments",
                }
            ],
        },
        "active_domains": domains[:4],
        "escalation_level": escalation,
        "forces_status": forces,
        "choices": choices if not outcome else [],
        "allow_freetext": not bool(outcome),
        "outcome": outcome,
        "score_delta": 5 if "apolog" in player_decision.lower() else (-3 if escalation >= 6 else 0),
        "visuals": {
            "loading_brief": {
                "text": f"Next: {opponent} evaluates its response near {theater_name} as escalation reaches {escalation}/10.",
                "image_prompt_hint": f"diagrammatic map of {theater_name}, military symbols, tense briefing style",
            },
            "image_requests": [
                {
                    "slot": "hero",
                    "type": "map_brief",
                    "prompt_hint": f"tactical map {theater_name} border crisis turn {turn}",
                },
                {
                    "slot": "inset",
                    "type": "mission_loading",
                    "prompt_hint": (
                        f"mission loading diagram {theater_name} turn {turn} — "
                        f"{trigger.strip()[:80]}"
                    ),
                },
            ],
        },
        "video_prompt": f"News broadcast: breaking crisis on the {theater_name} front, day {turn}.",
    }


def _default_choices(turn: int, player_side: str, opponent: str, escalation: int) -> list[dict]:
    return [
        {
            "id": f"c{turn}a",
            "label": "Issue public de-escalation statement + hotline call",
            "domain": "diplomacy",
            "risk": "low",
            "description": f"Signal restraint to {opponent} and capitals watching the crisis.",
        },
        {
            "id": f"c{turn}b",
            "label": "Raise air-defense and ISR posture region-wide",
            "domain": "air",
            "risk": "medium",
            "description": "Defensive posture without immediate strike authorization.",
        },
        {
            "id": f"c{turn}c",
            "label": "Pre-position strike elements near the border",
            "domain": "land",
            "risk": "high",
            "description": f"Demonstrate resolve; {opponent} may mirror with counter-mobilization.",
        },
        *(
            [
                {
                    "id": f"c{turn}d",
                    "label": "Authorize limited punitive strike on military targets",
                    "domain": "land",
                    "risk": "high",
                    "description": "Sharp escalation; high risk of wider exchange.",
                }
            ]
            if escalation >= 5
            else []
        ),
    ][:4]


def _event_outcome(etype: str, step: int) -> dict | None:
    if etype not in ("combat", "escalation"):
        return None
    return {
        "casualties_estimate": 12 + step * 5,
        "equipment_losses": max(1, step // 2),
        "territory_change": None,
    }