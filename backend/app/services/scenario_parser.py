from app.prompts import load_prompt
from app.services.llm_adapter import create_llm_adapter


class ScenarioParser:
    def __init__(self):
        self.adapter = create_llm_adapter()

    def parse(self, prompt: str) -> dict:
        return self.adapter.complete(
            messages=[{"role": "user", "content": prompt}],
            system_prompt=load_prompt("scenario/parse"),
        )
