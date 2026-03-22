import json

import litellm


class LLMAdapter:
    """Provider-agnostic LLM interface using litellm."""

    def __init__(self, provider: str = "ollama", model: str = "llama3.1", api_key: str = "", base_url: str | None = None):
        self.provider = provider
        self.model = self._resolve_model(provider, model)
        self.api_key = api_key
        self.base_url = base_url

    def _resolve_model(self, provider: str, model: str) -> str:
        """litellm uses provider/model format for routing."""
        if provider == "ollama":
            return f"ollama/{model}"
        if provider == "anthropic":
            return model
        if provider == "openai":
            return model
        return f"{provider}/{model}"

    def complete(self, messages: list[dict], system_prompt: str | None = None) -> dict:
        """Send messages to LLM and return parsed JSON response."""
        full_messages = []
        if system_prompt:
            full_messages.append({"role": "system", "content": system_prompt})
        full_messages.extend(messages)

        try:
            response = litellm.completion(
                model=self.model,
                messages=full_messages,
                api_key=self.api_key or None,
                api_base=self.base_url,
                temperature=0.3,
                response_format={"type": "json_object"},
            )
            content = response.choices[0].message.content
            return json.loads(content)
        except json.JSONDecodeError:
            raise ValueError(f"Failed to get valid JSON from LLM. Raw response: {content[:200]}")

    async def stream(self, messages: list[dict], system_prompt: str | None = None):
        """Stream responses from LLM. Yields partial content strings."""
        full_messages = []
        if system_prompt:
            full_messages.append({"role": "system", "content": system_prompt})
        full_messages.extend(messages)

        response = await litellm.acompletion(
            model=self.model,
            messages=full_messages,
            api_key=self.api_key or None,
            api_base=self.base_url,
            temperature=0.3,
            stream=True,
        )
        async for chunk in response:
            delta = chunk.choices[0].delta.content
            if delta:
                yield delta
