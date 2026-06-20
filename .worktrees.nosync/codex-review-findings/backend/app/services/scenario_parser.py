from app.config import settings
from app.services.llm_adapter import LLMAdapter

SYSTEM_PROMPT = """You are a geopolitical scenario analyst. Given a user's natural language description of a conflict scenario, extract structured information.

Return a JSON object with these fields:
- "valid": boolean — is this a valid geopolitical/military scenario?
- "reason": string — if invalid, explain why
- "countries": array of {"iso_code": string (ISO 3166-1 alpha-3), "role": "aggressor"|"defender"|"neutral"|"ally", "name": string}
- "trigger_event": string — what started the conflict
- "conflict_type": "conventional_war"|"border_skirmish"|"naval_standoff"|"economic_war"|"hybrid"
- "geographic_scope": {"primary_theaters": string[], "region": string}
- "implied_alliances": array of {"countries": string[], "type": string}
- "time_horizon_days": integer — suggested simulation length (default 30)
- "time_resolution": "hour"|"day" — suggested time step

If the prompt is not a geopolitical scenario, return {"valid": false, "reason": "explanation"}.
Always use real ISO country codes. Be specific about theaters and geography."""


class ScenarioParser:
    def __init__(self):
        self.adapter = LLMAdapter(
            provider=settings.llm_provider,
            model=settings.llm_model,
            api_key=settings.llm_api_key,
            base_url=settings.llm_base_url,
        )

    def parse(self, prompt: str) -> dict:
        return self.adapter.complete(
            messages=[{"role": "user", "content": prompt}],
            system_prompt=SYSTEM_PROMPT,
        )
