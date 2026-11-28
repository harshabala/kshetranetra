import json
import logging
import time
from contextlib import contextmanager
from dataclasses import asdict, dataclass

import litellm

from app.services.url_safety import assert_safe_outbound_url

logger = logging.getLogger(__name__)

LLM_USAGE_KEY = "_llm_usage"


@dataclass
class LLMDegradationStatus:
    """User-visible LLM routing status after a completion attempt."""

    degraded: bool = False
    active_provider: str = ""
    configured_provider: str = ""
    message: str | None = None

    def to_dict(self) -> dict:
        return asdict(self)


_last_degradation = LLMDegradationStatus()


def get_last_llm_degradation() -> LLMDegradationStatus:
    """Return degradation status from the most recent LLM completion in this process."""
    return _last_degradation


def _set_last_degradation(status: LLMDegradationStatus) -> None:
    global _last_degradation
    _last_degradation = status


def _extract_usage_tokens(response: object) -> int | None:
    """Return total tokens from a litellm completion response when available."""
    usage = getattr(response, "usage", None)
    if usage is None:
        return None
    total = getattr(usage, "total_tokens", None)
    if total is not None:
        return int(total)
    prompt = getattr(usage, "prompt_tokens", None) or 0
    completion = getattr(usage, "completion_tokens", None) or 0
    if prompt or completion:
        return int(prompt) + int(completion)
    return None


def _attach_usage_metadata(result: dict, total_tokens: int | None) -> dict:
    if total_tokens is None:
        return result
    return {**result, LLM_USAGE_KEY: {"total_tokens": total_tokens}}


def _is_quota_or_rate_limit_error(exc: Exception) -> bool:
    status_code = getattr(exc, "status_code", None)
    if status_code == 429:
        return True
    message = str(exc).lower()
    return any(
        token in message
        for token in (
            "429",
            "rate limit",
            "quota",
            "resource exhausted",
            "too many requests",
            "insufficient_quota",
        )
    )


def _is_provider_failover_eligible(exc: Exception) -> bool:
    """Errors that should trigger secondary-key and provider-level failover."""
    if isinstance(exc, litellm.exceptions.Timeout):
        return True
    if isinstance(exc, TimeoutError):
        return True
    status_code = getattr(exc, "status_code", None)
    if status_code == 429:
        return True
    if isinstance(status_code, int) and status_code >= 500:
        return True
    if _is_quota_or_rate_limit_error(exc):
        return True
    message = str(exc).lower()
    return any(
        token in message
        for token in (
            "timeout",
            "timed out",
            "503",
            "502",
            "504",
            "500",
            "server error",
            "service unavailable",
            "bad gateway",
            "gateway timeout",
        )
    )


class LLMAdapter:
    """Provider-agnostic LLM interface using litellm.

    Failover order (when configured):
      1. Primary provider + primary API key
      2. Primary provider + secondary API key
      3. Fallback provider + primary API key (if fallback_provider in settings)
      4. Fallback provider + secondary API key (when available)
    """

    def __init__(
        self,
        provider: str = "ollama",
        model: str = "llama3.1",
        api_key: str = "",
        api_key_secondary: str = "",
        base_url: str | None = None,
        timeout: int = 120,
        *,
        fallback_provider: str | None = None,
        fallback_model: str | None = None,
    ):
        self.provider = provider
        self.model = self._resolve_model(provider, model)
        self.api_key = api_key
        self.api_key_secondary = api_key_secondary
        self.base_url = base_url
        self.timeout = timeout
        self.fallback_provider = fallback_provider
        self.fallback_model = fallback_model
        self.last_degradation = LLMDegradationStatus(
            degraded=False,
            active_provider=provider,
            configured_provider=provider,
        )

    # Providers that speak the OpenAI-compatible API (custom base_url required).
    _OPENAI_COMPAT_PROVIDERS = frozenset({"openrouter", "groq", "nvidia", "together", "mistral"})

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
        if provider == "composer":
            return model or "grok-composer"
        if provider in self._OPENAI_COMPAT_PROVIDERS:
            # All route through litellm's OpenAI adapter; api_base handles the endpoint.
            return f"openai/{model}"
        return f"{provider}/{model}"

    def _log_context(self, operation: str, message_count: int) -> dict:
        from app.middleware.request_context import get_log_context

        return {
            **get_log_context(),
            "llm_provider": self.provider,
            "llm_model": self.model,
            "llm_operation": operation,
            "message_count": message_count,
        }

    def _api_keys(self) -> list[str]:
        return [key for key in (self.api_key, self.api_key_secondary) if key]

    def _current_model_id(self) -> str:
        model = self.model
        if self.provider == "gemini" and model.startswith("gemini/"):
            return model[len("gemini/") :]
        return model

    @contextmanager
    def _provider_context(self, *, provider: str, model: str, base_url: str | None):
        previous = (self.provider, self.model, self.base_url)
        self.provider = provider
        self.model = self._resolve_model(provider, model)
        self.base_url = base_url
        try:
            yield
        finally:
            self.provider, self.model, self.base_url = previous

    def _record_degradation(
        self,
        *,
        degraded: bool,
        active_provider: str,
        configured_provider: str,
        message: str | None = None,
    ) -> None:
        status = LLMDegradationStatus(
            degraded=degraded,
            active_provider=active_provider,
            configured_provider=configured_provider,
            message=message,
        )
        self.last_degradation = status
        _set_last_degradation(status)

    def _try_quota_fallback_model(self, api_key: str) -> bool:
        """Switch to a working model when the configured one has no quota."""
        if self.provider != "gemini" or not api_key:
            return False
        from app.services.llm_catalog import pick_best_available_model

        current = self._current_model_id()
        alternate = pick_best_available_model(self.provider, api_key, self.base_url)
        if not alternate or alternate == current:
            return False
        logger.warning(
            "LLM quota exhausted on %s; falling back to %s",
            current,
            alternate,
            extra=self._log_context("fallback", 0),
        )
        self.model = self._resolve_model(self.provider, alternate)
        return True

    def _completion_kwargs(self, *, max_tokens: int, json_mode: bool) -> dict:
        kwargs: dict = {
            "temperature": 0.3,
            "max_tokens": max_tokens,
            "timeout": self.timeout,
        }
        # Gemini free tier: skip strict json_mode when probing tiny outputs
        if json_mode and self.provider != "gemini":
            kwargs["response_format"] = {"type": "json_object"}
        elif json_mode and self.provider == "gemini":
            kwargs["response_format"] = {"type": "json_object"}
        return kwargs

    def _complete_via_composer(
        self,
        full_messages: list[dict],
        log_extra: dict,
        started: float,
    ) -> dict:
        from app.services.agent_llm_engine import agent_complete

        system_prompt = None
        user_messages = []
        for msg in full_messages:
            if msg.get("role") == "system":
                system_prompt = msg.get("content")
            else:
                user_messages.append(msg)
        result = agent_complete(user_messages, system_prompt)
        duration_ms = int((time.monotonic() - started) * 1000)
        logger.info(
            "Composer agent request succeeded",
            extra={**log_extra, "duration_ms": duration_ms},
        )
        return result

    def _complete_with_key(
        self,
        full_messages: list[dict],
        api_key: str,
        log_extra: dict,
        started: float,
        *,
        max_tokens: int = 2048,
        json_mode: bool = True,
    ) -> dict:
        if self.provider == "composer":
            return self._complete_via_composer(full_messages, log_extra, started)

        assert_safe_outbound_url(self.base_url)
        response = litellm.completion(
            model=self.model,
            messages=full_messages,
            api_key=api_key or None,
            api_base=self.base_url,
            **self._completion_kwargs(max_tokens=max_tokens, json_mode=json_mode),
        )
        choices = getattr(response, "choices", None) or []
        if not choices:
            raise ValueError("LLM returned an empty response (no choices).")
        content = getattr(getattr(choices[0], "message", None), "content", None)
        total_tokens = _extract_usage_tokens(response)
        if not isinstance(content, str) or not content.strip():
            duration_ms = int((time.monotonic() - started) * 1000)
            logger.warning(
                "LLM complete request returned empty content",
                extra={**log_extra, "duration_ms": duration_ms},
            )
            raise ValueError("LLM returned an empty response.")
        try:
            result = json.loads(content)
        except json.JSONDecodeError as e:
            duration_ms = int((time.monotonic() - started) * 1000)
            logger.warning(
                "LLM complete request returned invalid JSON",
                extra={**log_extra, "duration_ms": duration_ms},
            )
            raise ValueError(
                f"Failed to get valid JSON from LLM. Raw response: {content[:200]}"
            ) from e
        duration_ms = int((time.monotonic() - started) * 1000)
        logger.info(
            "LLM complete request succeeded",
            extra={**log_extra, "duration_ms": duration_ms, "total_tokens": total_tokens},
        )
        return _attach_usage_metadata(result, total_tokens)

    def _try_provider_keys(
        self,
        full_messages: list[dict],
        log_extra: dict,
        started: float,
        *,
        provider: str,
        model: str,
        base_url: str | None,
        api_keys: list[str],
        max_tokens: int,
        json_mode: bool,
    ) -> dict:
        if provider == "composer":
            with self._provider_context(provider=provider, model=model, base_url=base_url):
                return self._complete_via_composer(full_messages, log_extra, started)

        if provider != "ollama" and not api_keys:
            raise RuntimeError("No API key configured")

        attempt_keys = api_keys if api_keys else [""]
        last_error: Exception | None = None
        tried_model_fallback = False

        with self._provider_context(provider=provider, model=model, base_url=base_url):
            for index, key in enumerate(attempt_keys):
                try:
                    return self._complete_with_key(
                        full_messages,
                        key,
                        log_extra,
                        started,
                        max_tokens=max_tokens,
                        json_mode=json_mode,
                    )
                except ValueError:
                    raise
                except litellm.exceptions.Timeout as e:
                    last_error = e
                    has_backup = index < len(attempt_keys) - 1
                    if has_backup and _is_provider_failover_eligible(e):
                        logger.warning(
                            "LLM primary key timed out; trying secondary key",
                            extra=log_extra,
                        )
                        continue
                    if not _is_provider_failover_eligible(e):
                        duration_ms = int((time.monotonic() - started) * 1000)
                        logger.error(
                            "LLM complete request timed out",
                            extra={**log_extra, "duration_ms": duration_ms},
                            exc_info=True,
                        )
                        raise TimeoutError(
                            f"LLM request timed out after {self.timeout}s: {e}"
                        ) from e
                except (litellm.exceptions.RateLimitError, litellm.exceptions.APIError) as e:
                    last_error = e
                    has_backup = index < len(attempt_keys) - 1
                    if has_backup and _is_provider_failover_eligible(e):
                        logger.warning(
                            "LLM primary key quota/rate limit hit; trying secondary key",
                            extra=log_extra,
                        )
                        continue
                    if (
                        not tried_model_fallback
                        and _is_quota_or_rate_limit_error(e)
                        and self._try_quota_fallback_model(key)
                    ):
                        tried_model_fallback = True
                        continue
                    if not _is_provider_failover_eligible(e):
                        duration_ms = int((time.monotonic() - started) * 1000)
                        logger.error(
                            "LLM complete API error",
                            extra={**log_extra, "duration_ms": duration_ms},
                            exc_info=True,
                        )
                        raise RuntimeError(f"LLM API error: {e}") from e
                except Exception as e:
                    last_error = e
                    has_backup = index < len(attempt_keys) - 1
                    if has_backup and _is_provider_failover_eligible(e):
                        logger.warning(
                            "LLM primary key failed; trying secondary key",
                            extra=log_extra,
                        )
                        continue
                    if (
                        not tried_model_fallback
                        and _is_quota_or_rate_limit_error(e)
                        and self._try_quota_fallback_model(key)
                    ):
                        tried_model_fallback = True
                        continue
                    if not _is_provider_failover_eligible(e):
                        duration_ms = int((time.monotonic() - started) * 1000)
                        logger.error(
                            "LLM complete request failed",
                            extra={**log_extra, "duration_ms": duration_ms},
                            exc_info=True,
                        )
                        raise RuntimeError(f"LLM request failed: {e}") from e

        if last_error is not None:
            raise last_error
        raise RuntimeError("No API key configured")

    def _fallback_provider_config(self) -> tuple[str, str, str | None, list[str]] | None:
        if not self.fallback_provider or self.fallback_provider == self.provider:
            return None
        from app.services.llm_runtime_config import get_api_keys_for_provider, resolve_base_url

        model = self.fallback_model or self._current_model_id()
        base_url = resolve_base_url(self.fallback_provider, None)
        primary, secondary = get_api_keys_for_provider(self.fallback_provider)
        keys = [key for key in (primary, secondary) if key]
        return self.fallback_provider, model, base_url, keys

    def complete(
        self,
        messages: list[dict],
        system_prompt: str | None = None,
        *,
        max_tokens: int = 2048,
        json_mode: bool = True,
    ) -> dict:
        """Send messages to LLM and return parsed JSON response."""
        full_messages = []
        if system_prompt:
            full_messages.append({"role": "system", "content": system_prompt})
        full_messages.extend(messages)

        log_extra = self._log_context("complete", len(full_messages))
        started = time.monotonic()
        logger.info("LLM complete request started", extra=log_extra)

        configured_provider = self.provider
        self._record_degradation(
            degraded=False,
            active_provider=configured_provider,
            configured_provider=configured_provider,
        )

        if self.provider == "composer":
            return self._complete_via_composer(full_messages, log_extra, started)

        primary_keys = self._api_keys()
        last_error: Exception | None = None

        try:
            return self._try_provider_keys(
                full_messages,
                log_extra,
                started,
                provider=self.provider,
                model=self._current_model_id(),
                base_url=self.base_url,
                api_keys=primary_keys,
                max_tokens=max_tokens,
                json_mode=json_mode,
            )
        except Exception as exc:
            if isinstance(exc, ValueError):
                raise
            if not _is_provider_failover_eligible(exc):
                if isinstance(exc, litellm.exceptions.Timeout):
                    raise TimeoutError(
                        f"LLM request timed out after {self.timeout}s: {exc}"
                    ) from exc
                raise RuntimeError(f"LLM request failed: {exc}") from exc
            last_error = exc

        fallback = self._fallback_provider_config()
        if fallback is None:
            if isinstance(last_error, litellm.exceptions.Timeout):
                raise TimeoutError(
                    f"LLM request timed out after {self.timeout}s: {last_error}"
                ) from last_error
            raise RuntimeError(f"LLM request failed: {last_error}") from last_error

        fb_provider, fb_model, fb_base_url, fb_keys = fallback
        logger.warning(
            "LLM primary provider %s failed; trying fallback provider %s",
            configured_provider,
            fb_provider,
            extra=log_extra,
        )
        try:
            result = self._try_provider_keys(
                full_messages,
                log_extra,
                started,
                provider=fb_provider,
                model=fb_model,
                base_url=fb_base_url,
                api_keys=fb_keys,
                max_tokens=max_tokens,
                json_mode=json_mode,
            )
        except Exception as exc:
            if isinstance(exc, ValueError):
                raise
            if isinstance(exc, litellm.exceptions.Timeout):
                raise TimeoutError(
                    f"LLM request timed out after {self.timeout}s: {exc}"
                ) from exc
            raise RuntimeError(f"LLM request failed: {exc}") from exc

        self._record_degradation(
            degraded=True,
            active_provider=fb_provider,
            configured_provider=configured_provider,
            message=(
                f"Primary provider ({configured_provider}) is unavailable. "
                f"Responses are using fallback provider ({fb_provider})."
            ),
        )
        return result

    async def _stream_with_key(
        self,
        full_messages: list[dict],
        api_key: str,
        log_extra: dict,
        started: float,
    ):
        assert_safe_outbound_url(self.base_url)
        response = await litellm.acompletion(
            model=self.model,
            messages=full_messages,
            api_key=api_key or None,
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

    async def stream(self, messages: list[dict], system_prompt: str | None = None):
        """Stream responses from LLM. Yields partial content strings."""
        full_messages = []
        if system_prompt:
            full_messages.append({"role": "system", "content": system_prompt})
        full_messages.extend(messages)

        log_extra = self._log_context("stream", len(full_messages))
        started = time.monotonic()
        logger.info("LLM stream request started", extra=log_extra)

        keys = self._api_keys()
        if self.provider != "ollama" and not keys:
            raise RuntimeError("No API key configured")

        attempt_keys = keys if keys else [""]
        last_error: Exception | None = None

        for index, key in enumerate(attempt_keys):
            try:
                async for chunk in self._stream_with_key(full_messages, key, log_extra, started):
                    yield chunk
                return
            except litellm.exceptions.Timeout as e:
                last_error = e
                has_backup = index < len(attempt_keys) - 1
                if has_backup and _is_provider_failover_eligible(e):
                    logger.warning(
                        "LLM primary key timed out; trying secondary key",
                        extra=log_extra,
                    )
                    continue
                duration_ms = int((time.monotonic() - started) * 1000)
                logger.error(
                    "LLM stream request timed out",
                    extra={**log_extra, "duration_ms": duration_ms},
                    exc_info=True,
                )
                raise TimeoutError(f"LLM stream timed out after {self.timeout}s: {e}") from e
            except litellm.exceptions.APIError as e:
                last_error = e
                has_backup = index < len(attempt_keys) - 1
                if has_backup and _is_provider_failover_eligible(e):
                    logger.warning(
                        "LLM primary key quota/rate limit hit; trying secondary key",
                        extra=log_extra,
                    )
                    continue
                duration_ms = int((time.monotonic() - started) * 1000)
                logger.error(
                    "LLM stream API error",
                    extra={**log_extra, "duration_ms": duration_ms},
                    exc_info=True,
                )
                raise RuntimeError(f"LLM API error: {e}") from e
            except Exception as e:
                last_error = e
                has_backup = index < len(attempt_keys) - 1
                if has_backup and _is_provider_failover_eligible(e):
                    logger.warning(
                        "LLM primary key failed; trying secondary key",
                        extra=log_extra,
                    )
                    continue
                duration_ms = int((time.monotonic() - started) * 1000)
                logger.error(
                    "LLM stream request failed",
                    extra={**log_extra, "duration_ms": duration_ms},
                    exc_info=True,
                )
                raise RuntimeError(f"LLM stream failed: {e}") from e

        if last_error is not None:
            raise RuntimeError(f"LLM stream failed: {last_error}")
        raise RuntimeError("No API key configured")


def create_llm_adapter() -> LLMAdapter:
    """Build an adapter from persisted runtime settings with env fallbacks.

    get_resolved_config() already resolves provider-specific env keys
    (GEMINI_API_KEY, OPENROUTER_API_KEY, GROQ_API_KEY, …) and the default
    base URL for OpenAI-compatible providers, so no special-casing is needed here.
    """
    from app.services.llm_runtime_config import get_resolved_config

    cfg = get_resolved_config()
    return LLMAdapter(
        provider=cfg.provider,
        model=cfg.model,
        api_key=cfg.api_key_primary,
        api_key_secondary=cfg.api_key_secondary,
        base_url=cfg.base_url,
        fallback_provider=cfg.fallback_provider,
        fallback_model=cfg.fallback_model,
    )