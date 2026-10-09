from app.services.prompt_safety import MAX_SCENARIO_TEXT_LENGTH, wrap_user_content
from app.prompts import load_prompt
from app.services.llm_adapter import create_llm_adapter


class ScenarioParser:
    def __init__(self):
        self.adapter = create_llm_adapter()

    def parse(self, prompt: str) -> dict:
        return self.adapter.complete(
            messages=[
                {
                    "role": "user",
                    "content": wrap_user_content(
                        prompt,
                        label="SCENARIO_PROMPT",
                        max_length=MAX_SCENARIO_TEXT_LENGTH,
                    ),
                }
            ],
            system_prompt=load_prompt("scenario/parse"),
        )
