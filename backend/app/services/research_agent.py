import json

from app.prompts import load_prompt
from app.services.llm_adapter import create_llm_adapter


class ResearchAgent:
    def __init__(self):
        self.adapter = create_llm_adapter()

    def answer(self, question: str, simulation_state: dict, recent_events: list[dict]) -> dict:
        context = f"""CURRENT SIMULATION STATE:
{json.dumps(simulation_state, indent=2)}

RECENT EVENTS:
{json.dumps(recent_events[-5:] if recent_events else [], indent=2)}

USER QUESTION: {question}"""

        return self.adapter.complete(
            messages=[{"role": "user", "content": context}],
            system_prompt=load_prompt("research/chat"),
        )
