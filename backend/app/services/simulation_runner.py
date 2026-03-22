import json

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

    def run_step(self, world_state: dict, step_number: int, previous_events: list[dict]) -> dict:
        """Run a single simulation step and return structured events."""
        context = self._build_context(world_state, step_number, previous_events)
        return self.adapter.complete(
            messages=[{"role": "user", "content": context}],
            system_prompt=SYSTEM_PROMPT,
        )

    def _build_context(self, world_state: dict, step_number: int, previous_events: list[dict]) -> str:
        """Build the context message for the LLM."""
        actors_summary = json.dumps(world_state.get("actors", []), indent=2)
        relationships = json.dumps(world_state.get("relationships", []), indent=2)
        geography = json.dumps(world_state.get("geography", {}), indent=2)

        recent = previous_events[-5:] if previous_events else []
        recent_summary = json.dumps(recent, indent=2) if recent else "No previous events (this is the start)."

        return f"""CURRENT WORLD STATE:
Actors: {actors_summary}
Relationships: {relationships}
Geography: {geography}

RECENT EVENTS:
{recent_summary}

SIMULATE STEP {step_number}. Generate the events for this time period."""
