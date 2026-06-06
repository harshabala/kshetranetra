import json
from typing import Literal

from app.config import settings
from app.services.llm_adapter import LLMAdapter
from app.services.math_models import ForceState, lanchester_square_law

SYSTEM_PROMPT = """You are a military strategist and war simulation engine. Given the current world state and previous events, simulate the next time step of a geopolitical conflict.

Consider:
- Terrain advantages and disadvantages
- Force ratios and equipment quality
- Supply lines and logistics constraints
- Morale and political will
- Alliance dynamics and diplomatic pressure
- Historical military doctrine of each country

Return a JSON object with:
- "step_number": integer
- "sim_time": string (e.g., "Day 7")
- "events": array of event objects, each with:
  - "event_type": "movement"|"combat"|"diplomatic"|"supply"|"cyber"|"escalation"
  - "description": string (2-3 sentences, specific and concrete)
  - "location": {"lat": number, "lng": number} (real coordinates)
  - "actors": array of ISO country codes involved
  - "outcome": object or null (casualties, territory changes, etc.)
  - "significance": "low"|"medium"|"high"|"critical"
- "state_update": object with:
  - "force_changes": array of {"country": ISO code, "category": string, "delta": number}
  - "tension_level": integer 0-100
  - "narrative_summary": string (1-2 paragraph summary of the day)

Generate 2-5 events per step. Be specific about locations, units, and outcomes. Use real geography."""


class SimulationRunner:
    def __init__(self):
        self.adapter = LLMAdapter(
            provider=settings.llm_provider,
            model=settings.llm_model,
            api_key=settings.llm_api_key,
            base_url=settings.llm_base_url,
        )

    def run_step(
        self,
        world_state: dict,
        step_number: int,
        previous_events: list[dict],
        run_profile: dict | None = None,
    ) -> dict:
        """Run a single simulation step and return structured events."""
        context = self._build_context(world_state, step_number, previous_events, run_profile)
        step_result = self.adapter.complete(
            messages=[{"role": "user", "content": context}],
            system_prompt=SYSTEM_PROMPT,
        )
        return apply_attrition_to_events(step_result)

    def _build_context(
        self,
        world_state: dict,
        step_number: int,
        previous_events: list[dict],
        run_profile: dict | None = None,
    ) -> str:
        """Build the context message for the LLM."""
        actors_summary = json.dumps(world_state.get("actors", []), indent=2)
        relationships = json.dumps(world_state.get("relationships", []), indent=2)
        geography = json.dumps(world_state.get("geography", {}), indent=2)
        recent_context = world_state.get("recent_context", "No additional strategic context provided.")
        profile = normalize_run_profile(run_profile)
        seed_note = ""
        if profile.get("random_seed") is not None:
            seed_note = (
                f"\nMonte Carlo seed: {profile['random_seed']}. "
                "Introduce bounded stochastic variation in outcomes while staying plausible."
            )

        history_window = {"fast": 3, "balanced": 5, "deliberate": 7}[profile["tempo"]]
        recent = previous_events[-history_window:] if previous_events else []
        recent_summary = json.dumps(recent, indent=2) if recent else "No previous events (this is the start)."
        event_target = {
            "low": "1-2",
            "balanced": "2-4",
            "high": "3-5",
        }[profile["intensity"]]
        tempo_note = {
            "fast": "Compress the operational timeline. Favor decisive moves, fewer nested sequences, and terse summaries.",
            "balanced": "Use standard operational pacing with a mix of maneuver, logistics, and escalation.",
            "deliberate": "Use a slower, methodical tempo. Emphasize logistics, positioning, and measured escalation.",
        }[profile["tempo"]]
        intensity_note = {
            "low": "Prefer limited probes, narrow clashes, and lower casualty counts.",
            "balanced": "Model realistic mixed-intensity operations with moderate effects.",
            "high": "Favor larger movements, sharper escalation, and higher-stakes outcomes.",
        }[profile["intensity"]]

        return f"""CURRENT WORLD STATE:
Actors: {actors_summary}
Relationships: {relationships}
Geography: {geography}
Strategic Context: {recent_context}
Simulation profile: tempo={profile["tempo"]} intensity={profile["intensity"]}
Tempo guidance: {tempo_note}
Intensity guidance: {intensity_note}
Event target: generate roughly {event_target} events for this step.{seed_note}

RECENT EVENTS:
{recent_summary}

SIMULATE STEP {step_number}. Generate the events for this time period."""


def apply_attrition_to_events(step_result: dict) -> dict:
    """Apply Lanchester attrition math to each event with force metadata."""
    for event in step_result.get("events", []):
        _apply_attrition_to_event(event)
    return step_result


def _apply_attrition_to_event(event: dict) -> None:
    metadata = event.get("metadata")
    if not isinstance(metadata, dict):
        return

    attacker_info = metadata.get("attacker")
    defender_info = metadata.get("defender")

    if not isinstance(attacker_info, dict) and "attacker_strength" in metadata:
        attacker_info = {
            "name": metadata.get("attacker_name", "attacker"),
            "strength": metadata["attacker_strength"],
            "attrition_coeff": metadata.get("attacker_attrition_coeff", 0.1),
        }
    if not isinstance(defender_info, dict) and "defender_strength" in metadata:
        defender_info = {
            "name": metadata.get("defender_name", "defender"),
            "strength": metadata["defender_strength"],
            "attrition_coeff": metadata.get("defender_attrition_coeff", 0.1),
        }

    if not isinstance(attacker_info, dict) or not isinstance(defender_info, dict):
        return
    if "strength" not in attacker_info or "strength" not in defender_info:
        return

    attacker = ForceState(
        name=str(attacker_info.get("name", "attacker")),
        strength=float(attacker_info["strength"]),
        attrition_coeff=float(attacker_info.get("attrition_coeff", 0.1)),
    )
    defender = ForceState(
        name=str(defender_info.get("name", "defender")),
        strength=float(defender_info["strength"]),
        attrition_coeff=float(defender_info.get("attrition_coeff", 0.1)),
    )

    updated_attacker, updated_defender = lanchester_square_law(attacker, defender)

    metadata["attrition_result"] = {
        "attacker": {
            "name": attacker.name,
            "strength_before": attacker.strength,
            "strength_after": updated_attacker.strength,
            "attrition_coeff": attacker.attrition_coeff,
        },
        "defender": {
            "name": defender.name,
            "strength_before": defender.strength,
            "strength_after": updated_defender.strength,
            "attrition_coeff": defender.attrition_coeff,
        },
    }


def normalize_run_profile(
    run_profile: dict | None,
) -> dict[
    str,
    Literal["fast", "balanced", "deliberate"]
    | Literal["low", "balanced", "high"]
    | int
    | None,
]:
    profile = run_profile or {}
    tempo = profile.get("tempo", "balanced")
    intensity = profile.get("intensity", "balanced")
    random_seed = profile.get("random_seed")
    return {
        "tempo": tempo if tempo in {"fast", "balanced", "deliberate"} else "balanced",
        "intensity": intensity if intensity in {"low", "balanced", "high"} else "balanced",
        "random_seed": random_seed if isinstance(random_seed, int) else None,
    }
