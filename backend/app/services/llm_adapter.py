import json
import logging
import time

import litellm

logger = logging.getLogger(__name__)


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
        if provider == "gemini":
            # Gemini API requires gemini/ prefix; bare names route to Vertex AI.
            if model.startswith("gemini/"):
                return model
            return f"gemini/{model}"
        return f"{provider}/{model}"

    def _log_context(self, operation: str, message_count: int) -> dict:
        return {
            "llm_provider": self.provider,
            "llm_model": self.model,
            "llm_operation": operation,
            "message_count": message_count,
        }

    def complete(self, messages: list[dict], system_prompt: str | None = None) -> dict:
        """Send messages to LLM and return parsed JSON response."""
        full_messages = []
        if system_prompt:
            full_messages.append({"role": "system", "content": system_prompt})
        full_messages.extend(messages)

        log_extra = self._log_context("complete", len(full_messages))
        started = time.monotonic()
        logger.info("LLM complete request started", extra=log_extra)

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
            result = json.loads(content)
            duration_ms = int((time.monotonic() - started) * 1000)
            logger.info(
                "LLM complete request succeeded",
                extra={**log_extra, "duration_ms": duration_ms},
            )
            return result
        except json.JSONDecodeError as e:
            content_str = content if "content" in locals() else "<no response>"
            duration_ms = int((time.monotonic() - started) * 1000)
            logger.warning(
                "LLM complete request returned invalid JSON",
                extra={**log_extra, "duration_ms": duration_ms},
            )
            raise ValueError(
                f"Failed to get valid JSON from LLM. Raw response: {content_str[:200]}"
            ) from e
        except litellm.exceptions.Timeout as e:
            duration_ms = int((time.monotonic() - started) * 1000)
            logger.error(
                "LLM complete request timed out",
                extra={**log_extra, "duration_ms": duration_ms},
                exc_info=True,
            )
            raise TimeoutError(f"LLM request timed out after {self.timeout}s: {e}") from e
        except litellm.exceptions.APIError as e:
            duration_ms = int((time.monotonic() - started) * 1000)
            logger.error(
                "LLM complete API error",
                extra={**log_extra, "duration_ms": duration_ms},
                exc_info=True,
            )
            raise RuntimeError(f"LLM API error: {e}") from e
        except Exception as e:
            duration_ms = int((time.monotonic() - started) * 1000)
            logger.error(
                "LLM complete request failed",
                extra={**log_extra, "duration_ms": duration_ms},
                exc_info=True,
            )
            raise RuntimeError(f"LLM request failed: {e}") from e

    async def stream(self, messages: list[dict], system_prompt: str | None = None):
        """Stream responses from LLM. Yields partial content strings."""
        full_messages = []
        if system_prompt:
            full_messages.append({"role": "system", "content": system_prompt})
        full_messages.extend(messages)

        log_extra = self._log_context("stream", len(full_messages))
        started = time.monotonic()
        logger.info("LLM stream request started", extra=log_extra)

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
            chunk_count = 0
            async for chunk in response:
                delta = chunk.choices[0].delta.content
                if delta:
                    chunk_count += 1
                    yield delta
            duration_ms = int((time.monotonic() - started) * 1000)
            logger.info(
                "LLM stream request succeeded",
                extra={**log_extra, "duration_ms": duration_ms, "chunk_count": chunk_count},
            )
        except litellm.exceptions.Timeout as e:
            duration_ms = int((time.monotonic() - started) * 1000)
            logger.error(
                "LLM stream request timed out",
                extra={**log_extra, "duration_ms": duration_ms},
                exc_info=True,
            )
            raise TimeoutError(f"LLM stream timed out after {self.timeout}s: {e}") from e
        except litellm.exceptions.APIError as e:
            duration_ms = int((time.monotonic() - started) * 1000)
            logger.error(
                "LLM stream API error",
                extra={**log_extra, "duration_ms": duration_ms},
                exc_info=True,
            )
            raise RuntimeError(f"LLM API error: {e}") from e
        except Exception as e:
            duration_ms = int((time.monotonic() - started) * 1000)
            logger.error(
                "LLM stream request failed",
                extra={**log_extra, "duration_ms": duration_ms},
                exc_info=True,
            )
            raise RuntimeError(f"LLM stream failed: {e}") from e