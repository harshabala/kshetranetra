import json

from app.config import settings
from app.services.llm_adapter import LLMAdapter

SYSTEM_PROMPT = """You are a military research analyst embedded in a war simulation. The user is watching a simulation unfold and has questions.

You have access to the current simulation state. You can:
1. Answer factual questions about the simulation, forces, geography, or strategy
2. Explain why events unfolded the way they did
3. Suggest what-if scenarios that would fork the simulation

If the user asks a question, provide a clear, concise answer based on the simulation state.
If the user proposes a change ("What if India strikes first?"), respond with your analysis AND include a field "fork_scenario": true in your JSON response with "modification": describing what changes.

Return JSON: {"reply": "your answer", "fork_scenario": false, "modification": null}
If forking: {"reply": "analysis...", "fork_scenario": true, "modification": "India launches preemptive airstrike on Day 7"}"""


class ResearchAgent:
    def __init__(self):
        self.adapter = LLMAdapter(
            provider=settings.llm_provider,
            model=settings.llm_model,
            api_key=settings.llm_api_key,
            base_url=settings.llm_base_url,
        )

    def answer(self, question: str, simulation_state: dict, recent_events: list[dict]) -> dict:
        context = f"""CURRENT SIMULATION STATE:
{json.dumps(simulation_state, indent=2)}

RECENT EVENTS:
{json.dumps(recent_events[-5:] if recent_events else [], indent=2)}

USER QUESTION: {question}"""

        return self.adapter.complete(
            messages=[{"role": "user", "content": context}],
            system_prompt=SYSTEM_PROMPT,
        )
