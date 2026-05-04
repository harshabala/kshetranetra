import json

import litellm


class LLMAdapter:
    """Provider-agnostic LLM interface using litellm."""

    def __init__(
        self,
        provider: str = "ollama",
        model: str = "llama3.1",
        api_key: str = "",
        base_url: str | None = None,
        timeout: int = 120,
    ):
        self.provider = provider
        self.model = self._resolve_model(provider, model)
        self.api_key = api_key
        self.base_url = base_url
        self.timeout = timeout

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
                timeout=self.timeout,
            )
            content = response.choices[0].message.content
            return json.loads(content)
        except json.JSONDecodeError as e:
            content_str = content if 'content' in locals() else "<no response>"
            raise ValueError(
                f"Failed to get valid JSON from LLM. Raw response: {content_str[:200]}"
            )
        except litellm.exceptions.Timeout as e:
            raise TimeoutError(f"LLM request timed out after {self.timeout}s: {e}")
        except litellm.exceptions.APIError as e:
            raise RuntimeError(f"LLM API error: {e}")
        except Exception as e:
            raise RuntimeError(f"LLM request failed: {e}")

    async def stream(self, messages: list[dict], system_prompt: str | None = None):
        """Stream responses from LLM. Yields partial content strings."""
        full_messages = []
        if system_prompt:
            full_messages.append({"role": "system", "content": system_prompt})
        full_messages.extend(messages)

        try:
            response = await litellm.acompletion(
                model=self.model,
                messages=full_messages,
                api_key=self.api_key or None,
                api_base=self.base_url,
                temperature=0.3,
                stream=True,
                timeout=self.timeout,
            )
            async for chunk in response:
                delta = chunk.choices[0].delta.content
                if delta:
                    yield delta
        except litellm.exceptions.Timeout as e:
            raise TimeoutError(f"LLM stream timed out after {self.timeout}s: {e}")
        except litellm.exceptions.APIError as e:
            raise RuntimeError(f"LLM API error: {e}")
        except Exception as e:
            raise RuntimeError(f"LLM stream failed: {e}")
