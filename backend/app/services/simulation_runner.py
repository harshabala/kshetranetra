import json
from typing import Literal

from app.config import settings
from app.services.llm_adapter import LLMAdapter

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
        return self.adapter.complete(
            messages=[{"role": "user", "content": context}],
            system_prompt=SYSTEM_PROMPT,
        )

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
Event target: generate roughly {event_target} events for this step.

RECENT EVENTS:
{recent_summary}

SIMULATE STEP {step_number}. Generate the events for this time period."""


def normalize_run_profile(run_profile: dict | None) -> dict[str, Literal["fast", "balanced", "deliberate"] | Literal["low", "balanced", "high"]]:
    profile = run_profile or {}
    tempo = profile.get("tempo", "balanced")
    intensity = profile.get("intensity", "balanced")
    return {
        "tempo": tempo if tempo in {"fast", "balanced", "deliberate"} else "balanced",
        "intensity": intensity if intensity in {"low", "balanced", "high"} else "balanced",
    }
