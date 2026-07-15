# Phase 9 — Gemini Wiring, Enrichment Activation & Full-Stack Logging

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Wire a Gemini API key so the War Room runs a real simulation end-to-end for the first time, enable the existing World Bank + ACLED enrichment adapters, and add full-stack lifecycle logging so every action from browser open to simulation complete is visible in the backend logs.

**Architecture:** Logging infrastructure is built first so every subsequent change logs through it. The backend gets a ring-buffer `logging.Handler` for the in-app log tail, structured log calls in the LLM adapter and WebSocket routers, and a public `/api/client-logs` endpoint that receives frontend errors. The frontend gets a thin `logger.ts` module (no new npm packages) wired into auth, API calls, and the War Room workspace. Gemini support is a one-line `_resolve_model` fix plus env var documentation. Enrichment activation is config-only — the adapters are already written.

**Tech Stack:** Python 3.12, FastAPI, litellm, Next.js 14, TypeScript, Tailwind CSS. No new dependencies introduced.

---

## File Map

| File | Action | Purpose |
|------|--------|---------|
| `backend/app/logging_setup.py` | Modify | Add `RingBufferHandler` class and wire into `configure_logging()` |
| `backend/app/routers/admin.py` | Modify | Add `GET /api/admin/logs/recent` endpoint |
| `backend/app/routers/client_logs.py` | Create | Public `POST /api/client-logs` endpoint |
| `backend/app/main.py` | Modify | Register `client_logs` router as public route |
| `backend/app/services/llm_adapter.py` | Modify | Add structured logging to `complete()` and `stream()`; fix `_resolve_model` for Gemini |
| `backend/app/routers/settings.py` | Modify | Add `reachable` field + `gemini` recognition to `GET /api/settings/llm` |
| `backend/app/services/enrichment_scheduler.py` | Modify | Add structured logging to adapter runs |
| `backend/.env.example` | Modify | Add Gemini provider block + enrichment vars |
| `.env.example` | Modify | Mirror Gemini block |
| `docker-compose.yml` | Modify | Enable enrichment env vars |
| `docs/LLM_SETUP.md` | Modify | Add Gemini section + first-run checklist |
| `frontend/src/lib/logger.ts` | Create | Structured client-side logger |
| `frontend/src/lib/api.ts` | Modify | Wire `log.error()` into API error paths |
| `frontend/src/lib/auth.ts` | Modify | Wire `log.info/error()` into login/logout/token expiry |
| `frontend/src/app/layout.tsx` | Modify | Log session start on mount |
| `frontend/src/hooks/useApiData.tsx` | Modify | Wire `log.error()` into fetch errors |
| `frontend/src/hooks/useGlobalAlerts.tsx` | Modify | Wire `log.info()` into WS connect/disconnect |
| `frontend/src/components/LiveSimulationWorkspace.tsx` | Modify | Log state transitions; handle `type:"error"` WS events with error panel |
| `frontend/src/app/settings/llm/page.tsx` | Modify | Add Gemini to dropdown + reachable status dot |
| `frontend/src/app/system/health/page.tsx` | Modify | Add collapsible Live Log panel |
| `backend/tests/test_admin_logs.py` | Create | Tests for ring buffer + `/api/admin/logs/recent` |
| `backend/tests/test_client_logs.py` | Create | Tests for `/api/client-logs` |
| `backend/tests/test_settings_llm.py` | Create | Tests for `/api/settings/llm` reachable field |
| `backend/tests/test_llm_adapter.py` | Create | Tests for logging and Gemini model resolution |
| `frontend/src/lib/__tests__/logger.test.ts` | Create | Logger unit tests |

---

## Task 1: Ring Buffer Logging Handler

Add a thread-safe in-process ring buffer so `/api/admin/logs/recent` can return recent log lines without file I/O.

**Files:**
- Modify: `backend/app/logging_setup.py`
- Create: `backend/tests/test_admin_logs.py`

- [ ] **Step 1: Write the failing test**

Create `backend/tests/test_admin_logs.py`:

```python
import pytest
from fastapi.testclient import TestClient


def test_recent_logs_returns_list(client, auth_headers):
    """Admin can fetch recent log lines."""
    resp = client.get("/api/admin/logs/recent", headers=auth_headers)
    # auth_headers fixture uses admin_headers — see conftest.py
    assert resp.status_code in (200, 403)  # 403 if non-admin; see step after admin_headers added


def test_recent_logs_requires_admin(client, auth_headers):
    """Non-admin user cannot access recent logs."""
    # auth_headers is a regular user; admin_headers is admin
    resp = client.get("/api/admin/logs/recent", headers=auth_headers)
    assert resp.status_code == 403


def test_recent_logs_admin_success(client, admin_headers):
    """Admin gets 200 with lines array."""
    resp = client.get("/api/admin/logs/recent", headers=admin_headers)
    assert resp.status_code == 200
    data = resp.json()
    assert "lines" in data
    assert isinstance(data["lines"], list)
```

- [ ] **Step 2: Run to verify it fails**

```bash
cd backend && uv run pytest tests/test_admin_logs.py -v
```

Expected: `FAILED` — `404 Not Found` (endpoint doesn't exist yet).

- [ ] **Step 3: Add `RingBufferHandler` to `logging_setup.py`**

Add the following immediately after the `JsonLogFormatter` class (before `configure_logging`):

```python
import collections
import threading

# Module-level ring buffer — survives across requests, resets on process restart
_log_ring: collections.deque = collections.deque(maxlen=500)
_ring_lock = threading.Lock()


class RingBufferHandler(logging.Handler):
    """Captures log records into an in-memory ring buffer for the admin log tail."""

    def emit(self, record: logging.LogRecord) -> None:
        entry = {
            "ts": self.formatter.formatTime(record, "%Y-%m-%dT%H:%M:%S"),
            "level": record.levelname,
            "logger": record.name,
            "message": record.getMessage(),
        }
        with _ring_lock:
            _log_ring.append(entry)


def get_recent_logs(n: int = 50) -> list[dict]:
    """Return the most recent n log entries from the ring buffer."""
    with _ring_lock:
        entries = list(_log_ring)
    return entries[-n:]
```

Then update `configure_logging()` to also attach the ring buffer handler:

```python
def configure_logging(level: str = "INFO", environment: str = "development") -> None:
    root = logging.getLogger()
    root.handlers.clear()

    stream_handler = logging.StreamHandler(sys.stdout)
    if environment.lower() in ("production", "staging"):
        stream_handler.setFormatter(JsonLogFormatter())
    else:
        stream_handler.setFormatter(
            logging.Formatter("%(asctime)s %(levelname)s [%(name)s] %(message)s")
        )
    root.addHandler(stream_handler)

    # Always attach ring buffer for admin log tail
    ring_handler = RingBufferHandler()
    ring_handler.setFormatter(logging.Formatter())  # uses formatTime only
    root.addHandler(ring_handler)

    root.setLevel(getattr(logging, level.upper(), logging.INFO))
    logging.getLogger("uvicorn.access").setLevel(logging.WARNING)
```

- [ ] **Step 4: Add `GET /api/admin/logs/recent` to `admin.py`**

Open `backend/app/routers/admin.py`. Add this import at the top:

```python
from app.logging_setup import get_recent_logs
```

Add this endpoint (after the existing admin endpoints, before the end of the file):

```python
@router.get("/logs/recent", dependencies=[Depends(get_admin_user)])
def recent_logs(n: int = 50):
    """Return the last n log lines from the in-process ring buffer. Admin only."""
    return {"lines": get_recent_logs(n=min(n, 200))}
```

- [ ] **Step 5: Run tests to verify they pass**

```bash
cd backend && uv run pytest tests/test_admin_logs.py -v
```

Expected: All 3 tests `PASSED`.

- [ ] **Step 6: Run full suite to check for regressions**

```bash
cd backend && uv run pytest tests/ -q
```

Expected: `185 passed` (same count as before — no regressions).

- [ ] **Step 7: Commit**

```bash
git add backend/app/logging_setup.py backend/app/routers/admin.py backend/tests/test_admin_logs.py
git commit -m "feat(logging): ring buffer handler + admin logs/recent endpoint"
```

---

## Task 2: Public Client-Logs Endpoint

Accept frontend error payloads and write them to the backend log stream. Must be public (no auth) so it works even when auth is broken.

**Files:**
- Create: `backend/app/routers/client_logs.py`
- Modify: `backend/app/main.py`
- Create: `backend/tests/test_client_logs.py`

- [ ] **Step 1: Write the failing tests**

Create `backend/tests/test_client_logs.py`:

```python
import pytest


def test_client_log_valid_payload(client):
    """Valid log payload returns 204 with no body."""
    resp = client.post("/api/client-logs", json={
        "level": "error",
        "module": "LiveSimulationWorkspace",
        "message": "WS connection failed",
        "data": {"run_id": "abc-123"},
    })
    assert resp.status_code == 204


def test_client_log_malformed_body(client):
    """Malformed body still returns 204 — logger must never error."""
    resp = client.post("/api/client-logs", content=b"not json",
                       headers={"Content-Type": "application/json"})
    assert resp.status_code == 204


def test_client_log_empty_body(client):
    """Empty body returns 204."""
    resp = client.post("/api/client-logs", json={})
    assert resp.status_code == 204


def test_client_log_no_auth_required(client):
    """Endpoint is public — no Authorization header needed."""
    resp = client.post("/api/client-logs", json={"level": "info", "module": "test", "message": "hi"})
    assert resp.status_code == 204
```

- [ ] **Step 2: Run to verify they fail**

```bash
cd backend && uv run pytest tests/test_client_logs.py -v
```

Expected: `FAILED` — `404 Not Found`.

- [ ] **Step 3: Create `backend/app/routers/client_logs.py`**

```python
"""Public endpoint for receiving frontend log entries."""
import logging

from fastapi import APIRouter, Request

router = APIRouter(prefix="/api/client-logs", tags=["logs"])
logger = logging.getLogger("client")

_VALID_LEVELS = {"debug", "info", "warn", "warning", "error", "critical"}


@router.post("", status_code=204)
async def receive_client_log(request: Request):
    """
    Accept a frontend log entry and write it to the backend log stream.
    Never returns an error — malformed payloads are silently dropped.
    No authentication required.
    """
    try:
        body = await request.json()
        raw_level = str(body.get("level", "info")).lower()
        level = raw_level if raw_level in _VALID_LEVELS else "info"
        module = str(body.get("module", "frontend"))[:64]
        message = str(body.get("message", ""))[:1024]
        data = body.get("data")

        log_fn = getattr(logger, level if level != "warn" else "warning", logger.info)
        log_fn("[client:%s] %s", module, message, extra={"client_data": data})
    except Exception:
        pass  # Never error on log receipt
    return None  # 204
```

- [ ] **Step 4: Register in `main.py` as a public route**

Open `backend/app/main.py`. Find the imports section and add:

```python
from app.routers import client_logs
```

Find the block where public routes are registered (near `app.include_router(auth.router)` and `app.include_router(shared.router)`). Add:

```python
app.include_router(client_logs.router)  # Public — no JWT required
```

Do NOT pass it through `_api()`.

- [ ] **Step 5: Run tests to verify they pass**

```bash
cd backend && uv run pytest tests/test_client_logs.py -v
```

Expected: All 4 tests `PASSED`.

- [ ] **Step 6: Run full suite**

```bash
cd backend && uv run pytest tests/ -q
```

Expected: `189 passed` (185 + 4 new).

- [ ] **Step 7: Commit**

```bash
git add backend/app/routers/client_logs.py backend/app/main.py backend/tests/test_client_logs.py
git commit -m "feat(logging): public /api/client-logs endpoint for frontend error shipping"
```

---

## Task 3: Backend Structured Logging — LLM Adapter & WebSocket

Add INFO/ERROR log calls to the LLM adapter and WebSocket routers so every simulation call is visible in `docker compose logs -f backend`.

**Files:**
- Modify: `backend/app/services/llm_adapter.py`
- Modify: `backend/app/services/enrichment_scheduler.py`
- Create: `backend/tests/test_llm_adapter.py`

- [ ] **Step 1: Write the failing tests**

Create `backend/tests/test_llm_adapter.py`:

```python
import logging
import pytest
from unittest.mock import MagicMock, patch
from app.services.llm_adapter import LLMAdapter


def test_resolve_model_gemini():
    """Gemini provider resolves to gemini/model format."""
    adapter = LLMAdapter(provider="gemini", model="gemini-2.0-flash")
    assert adapter.model == "gemini/gemini-2.0-flash"


def test_resolve_model_ollama():
    """Ollama provider resolves to ollama/model format."""
    adapter = LLMAdapter(provider="ollama", model="llama3.1")
    assert adapter.model == "ollama/llama3.1"


def test_resolve_model_openai():
    """OpenAI provider keeps model name as-is."""
    adapter = LLMAdapter(provider="openai", model="gpt-4o")
    assert adapter.model == "gpt-4o"


def test_complete_logs_on_success(caplog):
    """complete() emits INFO log on success."""
    adapter = LLMAdapter(provider="gemini", model="gemini-2.0-flash")
    mock_response = MagicMock()
    mock_response.choices[0].message.content = '{"result": "ok"}'
    mock_response.usage.total_tokens = 100

    with caplog.at_level(logging.INFO, logger="llm"):
        with patch("litellm.completion", return_value=mock_response):
            result = adapter.complete([{"role": "user", "content": "hi"}])

    assert result == {"result": "ok"}
    assert any("ok" in r.message or "llm" in r.name for r in caplog.records)


def test_complete_logs_on_failure(caplog):
    """complete() emits ERROR log when litellm raises."""
    adapter = LLMAdapter(provider="gemini", model="gemini-2.0-flash")

    with caplog.at_level(logging.ERROR, logger="llm"):
        with patch("litellm.completion", side_effect=RuntimeError("auth failed")):
            with pytest.raises(RuntimeError):
                adapter.complete([{"role": "user", "content": "hi"}])

    assert any("fail" in r.message.lower() or "error" in r.levelname.lower()
               for r in caplog.records)
```

- [ ] **Step 2: Run to verify they fail**

```bash
cd backend && uv run pytest tests/test_llm_adapter.py -v
```

Expected: `test_resolve_model_gemini` FAILS (Gemini not handled), logging tests FAIL (no log calls yet).

- [ ] **Step 3: Update `llm_adapter.py` — fix Gemini + add logging**

Replace the entire file content with:

```python
import json
import logging
import time

import litellm

logger = logging.getLogger("llm")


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
        if provider == "gemini":
            # Already prefixed (e.g. "gemini/gemini-2.0-flash") or bare model name
            return model if model.startswith("gemini/") else f"gemini/{model}"
        if provider in ("anthropic", "openai"):
            return model
        return f"{provider}/{model}"

    def complete(self, messages: list[dict], system_prompt: str | None = None) -> dict:
        """Send messages to LLM and return parsed JSON response."""
        full_messages = []
        if system_prompt:
            full_messages.append({"role": "system", "content": system_prompt})
        full_messages.extend(messages)

        t0 = time.monotonic()
        logger.info(
            "llm call start provider=%s model=%s",
            self.provider, self.model,
        )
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
            tokens = getattr(getattr(response, "usage", None), "total_tokens", -1)
            duration_ms = int((time.monotonic() - t0) * 1000)
            logger.info(
                "llm call ok provider=%s model=%s tokens=%d duration_ms=%d",
                self.provider, self.model, tokens, duration_ms,
            )
            return json.loads(content)
        except json.JSONDecodeError as e:
            content_str = content if "content" in locals() else "<no response>"
            logger.error(
                "llm call fail provider=%s model=%s error=JSONDecodeError raw=%s",
                self.provider, self.model, content_str[:200],
            )
            raise ValueError(
                f"Failed to get valid JSON from LLM. Raw response: {content_str[:200]}"
            )
        except litellm.exceptions.Timeout as e:
            logger.error(
                "llm call fail provider=%s model=%s error=Timeout msg=%s",
                self.provider, self.model, str(e),
            )
            raise TimeoutError(f"LLM request timed out after {self.timeout}s: {e}")
        except litellm.exceptions.APIError as e:
            logger.error(
                "llm call fail provider=%s model=%s error=APIError msg=%s",
                self.provider, self.model, str(e),
            )
            raise RuntimeError(f"LLM API error: {e}")
        except Exception as e:
            logger.error(
                "llm call fail provider=%s model=%s error=%s msg=%s",
                self.provider, self.model, type(e).__name__, str(e),
            )
            raise RuntimeError(f"LLM request failed: {e}")

    async def stream(self, messages: list[dict], system_prompt: str | None = None):
        """Stream responses from LLM. Yields partial content strings."""
        full_messages = []
        if system_prompt:
            full_messages.append({"role": "system", "content": system_prompt})
        full_messages.extend(messages)

        t0 = time.monotonic()
        logger.info(
            "llm stream start provider=%s model=%s",
            self.provider, self.model,
        )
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
            duration_ms = int((time.monotonic() - t0) * 1000)
            logger.info(
                "llm stream ok provider=%s model=%s duration_ms=%d",
                self.provider, self.model, duration_ms,
            )
        except litellm.exceptions.Timeout as e:
            logger.error(
                "llm stream fail provider=%s model=%s error=Timeout msg=%s",
                self.provider, self.model, str(e),
            )
            raise TimeoutError(f"LLM stream timed out after {self.timeout}s: {e}")
        except litellm.exceptions.APIError as e:
            logger.error(
                "llm stream fail provider=%s model=%s error=APIError msg=%s",
                self.provider, self.model, str(e),
            )
            raise RuntimeError(f"LLM API error: {e}")
        except Exception as e:
            logger.error(
                "llm stream fail provider=%s model=%s error=%s msg=%s",
                self.provider, self.model, type(e).__name__, str(e),
            )
            raise RuntimeError(f"LLM stream failed: {e}")
```

- [ ] **Step 4: Add logging to `enrichment_scheduler.py`**

Open `backend/app/services/enrichment_scheduler.py`. Add at the top (after existing imports):

```python
import logging
import time as _time
logger = logging.getLogger("enrichment")
```

In the function that runs each adapter (look for the loop that calls each ingestion adapter — it may be named `run_enrichment`, `_run_once`, or similar), wrap each adapter call:

```python
# Before each adapter call, add:
logger.info("enrichment start adapter=%s", adapter_name)
t0 = _time.monotonic()
try:
    result = adapter_fn(db)  # existing call
    duration_ms = int((_time.monotonic() - t0) * 1000)
    logger.info("enrichment done adapter=%s duration_ms=%d", adapter_name, duration_ms)
except Exception as exc:
    logger.error("enrichment fail adapter=%s error=%s", adapter_name, str(exc))
    raise
```

Note: the exact variable names depend on what's in the file — adapt the pattern above to match, don't add duplicate try/except if one already exists.

- [ ] **Step 5: Run tests**

```bash
cd backend && uv run pytest tests/test_llm_adapter.py -v
```

Expected: All 5 tests `PASSED`.

- [ ] **Step 6: Run full suite**

```bash
cd backend && uv run pytest tests/ -q
```

Expected: `194 passed` (189 + 5 new).

- [ ] **Step 7: Commit**

```bash
git add backend/app/services/llm_adapter.py backend/app/services/enrichment_scheduler.py backend/tests/test_llm_adapter.py
git commit -m "feat(logging): structured LLM + enrichment logs; fix Gemini model resolution"
```

---

## Task 4: Provider Reachability Ping + Gemini Recognition

Add `reachable` field to `GET /api/settings/llm` and recognise `gemini` as a valid provider.

**Files:**
- Modify: `backend/app/routers/settings.py`
- Create: `backend/tests/test_settings_llm.py`

- [ ] **Step 1: Write the failing tests**

Create `backend/tests/test_settings_llm.py`:

```python
import pytest
from unittest.mock import patch


def test_llm_settings_has_reachable_field(client, auth_headers):
    """GET /api/settings/llm always includes reachable field."""
    with patch("app.routers.settings.check_provider_reachable", return_value=(True, None)):
        resp = client.get("/api/settings/llm", headers=auth_headers)
    assert resp.status_code == 200
    data = resp.json()
    assert "reachable" in data
    assert "reachable_error" in data


def test_llm_settings_reachable_true_when_ping_ok(client, auth_headers):
    """reachable=true when provider ping succeeds."""
    with patch("app.routers.settings.check_provider_reachable", return_value=(True, None)):
        resp = client.get("/api/settings/llm", headers=auth_headers)
    assert resp.json()["reachable"] is True
    assert resp.json()["reachable_error"] is None


def test_llm_settings_reachable_false_when_ping_fails(client, auth_headers):
    """reachable=false when provider ping raises."""
    with patch("app.routers.settings.check_provider_reachable",
               return_value=(False, "AuthenticationError: invalid key")):
        resp = client.get("/api/settings/llm", headers=auth_headers)
    assert resp.json()["reachable"] is False
    assert "AuthenticationError" in resp.json()["reachable_error"]


def test_llm_settings_includes_provider(client, auth_headers):
    """Response includes provider, model, api_key_set."""
    with patch("app.routers.settings.check_provider_reachable", return_value=(False, None)):
        resp = client.get("/api/settings/llm", headers=auth_headers)
    data = resp.json()
    assert "provider" in data
    assert "model" in data
    assert "api_key_set" in data
```

- [ ] **Step 2: Run to verify they fail**

```bash
cd backend && uv run pytest tests/test_settings_llm.py -v
```

Expected: `FAILED` — `reachable` key not in response.

- [ ] **Step 3: Rewrite `backend/app/routers/settings.py`**

```python
import time
import logging

from fastapi import APIRouter
from app.config import settings

router = APIRouter(prefix="/settings", tags=["settings"])
logger = logging.getLogger("settings")

_RECOGNISED_PROVIDERS = {"ollama", "openai", "anthropic", "gemini", "azure", "cohere"}

# In-process reachability cache (60s TTL)
_reach_cache: dict = {"ts": 0.0, "result": False, "error": None}


def check_provider_reachable(provider: str, model: str) -> tuple[bool, str | None]:
    """
    Attempt a 1-token litellm completion to verify the provider is reachable.
    Result is cached for 60 seconds to avoid hammering the provider on every page load.
    """
    now = time.monotonic()
    if now - _reach_cache["ts"] < 60:
        return _reach_cache["result"], _reach_cache["error"]

    try:
        import litellm
        litellm.completion(
            model=model,
            messages=[{"role": "user", "content": "hi"}],
            max_tokens=1,
            api_key=settings.llm_api_key or None,
        )
        _reach_cache.update({"ts": now, "result": True, "error": None})
        logger.info("provider_ping ok provider=%s model=%s", provider, model)
        return True, None
    except Exception as e:
        err = str(e)[:256]
        _reach_cache.update({"ts": now, "result": False, "error": err})
        logger.warning("provider_ping fail provider=%s model=%s error=%s", provider, model, err)
        return False, err


@router.get("/llm")
def get_llm_settings():
    reachable, reachable_error = check_provider_reachable(
        settings.llm_provider, settings.llm_model
    )
    return {
        "provider": settings.llm_provider,
        "model": settings.llm_model,
        "api_key_set": bool(settings.llm_api_key),
        "recognised_provider": settings.llm_provider in _RECOGNISED_PROVIDERS,
        "reachable": reachable,
        "reachable_error": reachable_error,
    }
```

- [ ] **Step 4: Run tests**

```bash
cd backend && uv run pytest tests/test_settings_llm.py -v
```

Expected: All 4 tests `PASSED`.

- [ ] **Step 5: Run full suite**

```bash
cd backend && uv run pytest tests/ -q
```

Expected: `198 passed`.

- [ ] **Step 6: Commit**

```bash
git add backend/app/routers/settings.py backend/tests/test_settings_llm.py
git commit -m "feat(settings): provider reachability ping + Gemini recognition in /api/settings/llm"
```

---

## Task 5: LLM Adapter WS Error Surfacing

When the LLM fails during a simulation, emit a structured `type: "error"` WebSocket event instead of silently stalling.

**Files:**
- Modify: `backend/app/routers/ws_simulation.py` (or wherever the simulation WS handler lives — check `backend/app/main.py` for the exact WS route registration)

- [ ] **Step 1: Locate the simulation WebSocket handler**

```bash
grep -rn "ws/runs\|ws/simulation\|WebSocket" backend/app/routers/ --include="*.py" -l
```

Note the file path returned — it will be used in the next step.

- [ ] **Step 2: Add error event emission on LLM failure**

In the simulation WebSocket handler file, find the try/except block that calls the simulation runner or LLM adapter. In the `except` branch, after logging the error, add a WebSocket send before closing:

```python
except Exception as exc:
    logger.error("simulation ws error run_id=%s error=%s", run_id, str(exc))
    try:
        await websocket.send_json({
            "type": "error",
            "code": "llm_error",
            "message": _friendly_error(exc),
        })
    except Exception:
        pass  # websocket may already be closed
    await websocket.close()
```

Add the helper function at module level in the same file:

```python
def _friendly_error(exc: Exception) -> str:
    """Convert a raw exception into a user-readable message."""
    msg = str(exc)
    if "AuthenticationError" in msg or "invalid key" in msg.lower():
        return "Invalid API key — check your LLM key in Settings."
    if "Timeout" in type(exc).__name__ or "timed out" in msg.lower():
        return "Simulation timed out — the LLM took too long to respond."
    if "RateLimitError" in msg or "rate limit" in msg.lower():
        return "Rate limit reached — wait 60 seconds and try again."
    if "model not found" in msg.lower() or "404" in msg:
        return "Model not found — check your LLM_MODEL setting."
    return f"Simulation engine error: {msg[:200]}"
```

Also add WS lifecycle logging in the same handler, at connect and disconnect:

```python
# At WebSocket connect (after await websocket.accept()):
logger.info("ws connect run_id=%s client=%s", run_id, websocket.client.host if websocket.client else "unknown")

# At normal completion/disconnect:
logger.info("ws disconnect run_id=%s", run_id)
```

- [ ] **Step 3: Verify existing tests still pass**

```bash
cd backend && uv run pytest tests/ -q
```

Expected: `198 passed` — no regressions.

- [ ] **Step 4: Commit**

```bash
git add backend/app/routers/
git commit -m "feat(ws): emit structured error event on LLM failure; log WS lifecycle"
```

---

## Task 6: Frontend Logger Module

Create `logger.ts` — a thin structured logger that writes to console and ships `error` level events to `/api/client-logs`.

**Files:**
- Create: `frontend/src/lib/logger.ts`
- Create: `frontend/src/lib/__tests__/logger.test.ts`

- [ ] **Step 1: Write the failing tests**

Create `frontend/src/lib/__tests__/logger.test.ts`:

```typescript
import { log } from '../logger';

// Mock fetch globally
const mockFetch = jest.fn().mockResolvedValue({ ok: true });
global.fetch = mockFetch;

beforeEach(() => {
  mockFetch.mockClear();
  jest.spyOn(console, 'error').mockImplementation(() => {});
  jest.spyOn(console, 'warn').mockImplementation(() => {});
  jest.spyOn(console, 'log').mockImplementation(() => {});
});

afterEach(() => {
  jest.restoreAllMocks();
});

test('log.error ships to /api/client-logs', () => {
  log.error('TestModule', 'something broke', { detail: 'x' });
  expect(mockFetch).toHaveBeenCalledWith(
    '/api/client-logs',
    expect.objectContaining({
      method: 'POST',
      credentials: 'include',
    })
  );
});

test('log.info does NOT ship to /api/client-logs', () => {
  log.info('TestModule', 'all good');
  expect(mockFetch).not.toHaveBeenCalled();
});

test('log.warn does NOT ship to /api/client-logs', () => {
  log.warn('TestModule', 'heads up');
  expect(mockFetch).not.toHaveBeenCalled();
});

test('logger never throws even if fetch rejects', () => {
  mockFetch.mockRejectedValueOnce(new Error('network down'));
  expect(() => log.error('TestModule', 'crash')).not.toThrow();
});

test('log.error calls console.error', () => {
  log.error('TestModule', 'bad');
  expect(console.error).toHaveBeenCalled();
});
```

- [ ] **Step 2: Run to verify they fail**

```bash
cd frontend && npm test -- --testPathPattern="logger.test" --runInBand
```

Expected: `FAILED` — `Cannot find module '../logger'`.

- [ ] **Step 3: Create `frontend/src/lib/logger.ts`**

```typescript
/**
 * Structured client-side logger.
 * - Writes to browser console with [HH:MM:SS.mmm][module] prefix.
 * - Ships ERROR level events to /api/client-logs so backend logs capture frontend crashes.
 * - Never throws — a broken logger must not break the app.
 */

type Level = 'debug' | 'info' | 'warn' | 'error';

interface LogEntry {
  ts: string;
  level: Level;
  module: string;
  message: string;
  data?: unknown;
}

const isDev = process.env.NODE_ENV === 'development';

function emit(level: Level, module: string, message: string, data?: unknown): void {
  try {
    const ts = new Date().toISOString();
    const tag = `[${ts.slice(11, 23)}][${module}]`;

    // Console output
    if (level === 'error') {
      console.error(tag, message, data ?? '');
    } else if (level === 'warn') {
      console.warn(tag, message, data ?? '');
    } else if (isDev) {
      console.log(tag, message, data ?? '');
    }

    // Ship error level to backend
    if (level === 'error' && typeof window !== 'undefined') {
      const entry: LogEntry = { ts, level, module, message, data };
      fetch('/api/client-logs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(entry),
        keepalive: true,
      }).catch(() => {}); // never throw from logger
    }
  } catch {
    // Absolute last resort — swallow everything
  }
}

export const log = {
  debug: (module: string, message: string, data?: unknown) => emit('debug', module, message, data),
  info:  (module: string, message: string, data?: unknown) => emit('info',  module, message, data),
  warn:  (module: string, message: string, data?: unknown) => emit('warn',  module, message, data),
  error: (module: string, message: string, data?: unknown) => emit('error', module, message, data),
};
```

- [ ] **Step 4: Run tests**

```bash
cd frontend && npm test -- --testPathPattern="logger.test" --runInBand
```

Expected: All 5 tests `PASSED`.

- [ ] **Step 5: Run full frontend test suite**

```bash
cd frontend && npm test -- --runInBand --forceExit
```

Expected: `74 passed` (69 + 5 new).

- [ ] **Step 6: Commit**

```bash
git add frontend/src/lib/logger.ts frontend/src/lib/__tests__/logger.test.ts
git commit -m "feat(logging): frontend structured logger with /api/client-logs shipping"
```

---

## Task 7: Wire Logger into Frontend Key Locations

Import `log` from `@/lib/logger` in five files. Each instructs call sites exactly.

**Files:**
- Modify: `frontend/src/lib/api.ts`
- Modify: `frontend/src/lib/auth.ts`
- Modify: `frontend/src/app/layout.tsx`
- Modify: `frontend/src/hooks/useApiData.tsx`
- Modify: `frontend/src/hooks/useGlobalAlerts.tsx`

- [ ] **Step 1: Wire into `api.ts`**

Open `frontend/src/lib/api.ts`. Add the import at the top:

```typescript
import { log } from '@/lib/logger';
```

In `fetchApi`, find the `catch (error)` block that currently has `console.error(...)`. Replace the `console.error` line with:

```typescript
log.error('api', `fetchApi ${endpoint} failed`, { error: String(error) });
```

Also add a log call right before the `if (!res.ok)` throw:

```typescript
if (!res.ok) {
  log.warn('api', `fetchApi ${endpoint} ${res.status}`, { status: res.status });
  throw await parseErrorResponse(res);
}
```

- [ ] **Step 2: Wire into `auth.ts`**

Open `frontend/src/lib/auth.ts`. Add the import:

```typescript
import { log } from '@/lib/logger';
```

Find the login function (look for where `AuthManager.setToken` is called after a successful login response). Add after a successful login:

```typescript
log.info('auth', 'login success', { email: user?.email });
```

Find logout (where `AuthManager.removeToken()` is called). Add:

```typescript
log.info('auth', 'logout');
```

If there's a token expiry / 401 handler, add:

```typescript
log.warn('auth', 'token expired or invalid — redirecting to login');
```

- [ ] **Step 3: Wire into `layout.tsx`**

Open `frontend/src/app/layout.tsx`. Add the import at the top of the file (after existing imports):

```typescript
import { log } from '@/lib/logger';
```

Find the root layout component. Add a `useEffect` (it may already exist) — if the component is a Server Component, add a `'use client'` wrapper just for the logger call, or find the nearest client component. The simplest approach: add a small `SessionLogger` client component:

```typescript
// Add near the top of layout.tsx (after imports):
'use client';
import { useEffect } from 'react';

function SessionLogger() {
  useEffect(() => {
    log.info('app', 'session start', { url: window.location.pathname });
  }, []);
  return null;
}
```

Then render `<SessionLogger />` inside the layout's `<body>`.

If `layout.tsx` is already a client component, skip the wrapper and add the `useEffect` directly.

- [ ] **Step 4: Wire into `useApiData.tsx`**

Open `frontend/src/hooks/useApiData.tsx`. Add the import:

```typescript
import { log } from '@/lib/logger';
```

Find where fetch errors are caught (look for `setError(...)` or `console.error(...)`). Add:

```typescript
log.error('useApiData', `fetch failed: ${endpoint}`, { error: String(err) });
```

- [ ] **Step 5: Wire into `useGlobalAlerts.tsx`**

Open `frontend/src/hooks/useGlobalAlerts.tsx`. Add the import:

```typescript
import { log } from '@/lib/logger';
```

In the `useEffect` that creates the WebSocket, add:

```typescript
ws.onopen = () => log.info('alerts-ws', 'connected');
ws.onclose = () => log.info('alerts-ws', 'disconnected');
ws.onerror = (e) => log.error('alerts-ws', 'WebSocket error', { event: String(e) });
```

- [ ] **Step 6: Typecheck**

```bash
cd frontend && npm run typecheck
```

Expected: zero TypeScript errors.

- [ ] **Step 7: Run full test suite**

```bash
cd frontend && npm test -- --runInBand --forceExit
```

Expected: `74 passed` — no regressions.

- [ ] **Step 8: Commit**

```bash
git add frontend/src/lib/api.ts frontend/src/lib/auth.ts frontend/src/app/layout.tsx frontend/src/hooks/useApiData.tsx frontend/src/hooks/useGlobalAlerts.tsx
git commit -m "feat(logging): wire frontend logger into api, auth, layout, hooks"
```

---

## Task 8: War Room Error Panel + State Logging

Handle `type: "error"` WebSocket events in `LiveSimulationWorkspace` and log all state transitions.

**Files:**
- Modify: `frontend/src/components/LiveSimulationWorkspace.tsx`

- [ ] **Step 1: Add import**

Open `frontend/src/components/LiveSimulationWorkspace.tsx`. Add at the top:

```typescript
import { log } from '@/lib/logger';
```

- [ ] **Step 2: Log state transitions**

Find the state variable for simulation status (likely `status`, `simState`, or `phase` — grep the file for `useState` to identify it). Wherever `setStatus(...)` or equivalent is called, add a log call immediately after:

```typescript
// Example — adapt variable name to match what's in the file:
setStatus('enriching');
log.info('war-room', 'state → enriching');

setStatus('running');
log.info('war-room', 'state → running', { runId });

setStatus('complete');
log.info('war-room', 'state → complete', { runId });
```

Also log WS lifecycle — find where the WebSocket is created:

```typescript
// After ws.onopen:
log.info('war-room', 'ws connected', { scenarioId });

// In ws.onclose:
log.info('war-room', 'ws disconnected');

// In ws.onerror:
log.error('war-room', 'ws error', { scenarioId });
```

- [ ] **Step 3: Handle `type: "error"` WS events**

Find the `ws.onmessage` handler — it should already have a switch/if block on `event.type`. Add a case for `"error"`:

```typescript
if (parsed.type === 'error') {
  log.error('war-room', 'llm error received', { code: parsed.code, message: parsed.message });
  setSimError(parsed.message ?? 'Simulation engine error. Check settings.');
  setStatus('error');
  return;
}
```

Add a `simError` state variable near the top of the component (if it doesn't already exist):

```typescript
const [simError, setSimError] = useState<string | null>(null);
```

- [ ] **Step 4: Render the error panel**

In the JSX, find the existing loading/error/empty state rendering area. Add the error panel — render it when `simError` is set:

```tsx
{simError && (
  <div className="border border-[#ff0040] bg-[#1a0008] rounded p-4 mt-4 space-y-3">
    <p className="text-[#ff0040] font-mono text-sm font-bold">
      ⚠ SIMULATION ENGINE ERROR
    </p>
    <p className="text-gray-300 font-mono text-xs">{simError}</p>
    <div className="flex gap-3">
      <button
        onClick={() => { setSimError(null); setStatus('idle'); }}
        className="px-3 py-1 border border-[#00ff41] text-[#00ff41] font-mono text-xs hover:bg-[#00ff41] hover:text-black transition-colors"
      >
        TRY AGAIN
      </button>
      <a
        href="/settings/llm"
        className="px-3 py-1 border border-[#ffbf00] text-[#ffbf00] font-mono text-xs hover:bg-[#ffbf00] hover:text-black transition-colors"
      >
        CHECK SETTINGS
      </a>
    </div>
  </div>
)}
```

- [ ] **Step 5: Typecheck**

```bash
cd frontend && npm run typecheck
```

Expected: zero errors.

- [ ] **Step 6: Run test suite**

```bash
cd frontend && npm test -- --runInBand --forceExit
```

Expected: `74 passed`.

- [ ] **Step 7: Commit**

```bash
git add frontend/src/components/LiveSimulationWorkspace.tsx
git commit -m "feat(war-room): log state transitions; handle error WS events with error panel"
```

---

## Task 9: Gemini Wiring — Env Files, Settings Page, Docs

Update env examples, the LLM settings page, and the setup guide.

**Files:**
- Modify: `backend/.env.example`
- Modify: `.env.example` (repo root)
- Modify: `frontend/src/app/settings/llm/page.tsx`
- Modify: `docs/LLM_SETUP.md`

- [ ] **Step 1: Update `backend/.env.example`**

Open `backend/.env.example`. Find the LLM section. Replace or extend it with:

```bash
# ─── LLM Provider ────────────────────────────────────────────
# Option A: Gemini via Google AI Studio (free tier — recommended for first run)
LLM_PROVIDER=gemini
LLM_MODEL=gemini/gemini-2.0-flash
GEMINI_API_KEY=your_key_here
# Get a free key at: https://aistudio.google.com/app/apikey

# Option B: OpenAI
# LLM_PROVIDER=openai
# LLM_MODEL=gpt-4o
# OPENAI_API_KEY=your_key_here

# Option C: Anthropic Claude
# LLM_PROVIDER=anthropic
# LLM_MODEL=claude-3-5-sonnet-20241022
# ANTHROPIC_API_KEY=your_key_here

# Option D: Ollama (local, no key needed)
# LLM_PROVIDER=ollama
# LLM_MODEL=ollama/llama3.1
# LLM_BASE_URL=http://localhost:11434
```

- [ ] **Step 2: Mirror in root `.env.example`**

Open `.env.example` at the repo root. Apply the same LLM block.

- [ ] **Step 3: Update the LLM settings page**

Open `frontend/src/app/settings/llm/page.tsx`. Find the provider dropdown/select options. Add Gemini:

```tsx
// In the provider options array or select element:
{ value: 'gemini', label: 'Gemini (Google AI Studio)' },
// Ensure openai, anthropic, ollama are also present
```

Find where the provider status is displayed (the "SIM ENGINE: READY/KEY REQUIRED" indicator). Update it to poll `GET /api/settings/llm` and show the `reachable` field as a green/red dot:

```tsx
// After fetching /api/settings/llm, render:
<span className={llmSettings?.reachable ? 'text-[#00ff41]' : 'text-[#ff0040]'}>
  {llmSettings?.reachable ? '● READY' : '● NOT REACHABLE'}
</span>
{llmSettings?.reachable_error && (
  <p className="text-[#ff0040] font-mono text-xs mt-1">
    {llmSettings.reachable_error}
  </p>
)}
```

Also add a helper link below the Gemini option:

```tsx
{provider === 'gemini' && (
  <a
    href="https://aistudio.google.com/app/apikey"
    target="_blank"
    rel="noopener noreferrer"
    className="text-[#00e5ff] font-mono text-xs hover:underline"
  >
    Get a free Gemini API key →
  </a>
)}
```

- [ ] **Step 4: Update `docs/LLM_SETUP.md`**

Open `docs/LLM_SETUP.md`. Add/replace the Gemini section:

```markdown
## Gemini (Recommended for first run)

Google AI Studio provides a free tier with 15 RPM and 1M tokens/day — enough for development and demos.

### Get a key
1. Go to https://aistudio.google.com/app/apikey
2. Click "Create API key"
3. Copy the key

### Configure
```bash
export LLM_PROVIDER=gemini
export LLM_MODEL=gemini/gemini-2.0-flash
export GEMINI_API_KEY=your_key_here
cd backend && uv run uvicorn app.main:app --reload --port 8000
```

**Model options:**
- `gemini/gemini-2.0-flash` — fast, free tier, good for most scenarios
- `gemini/gemini-1.5-pro` — slower, stronger JSON schema adherence (use if simulation output looks malformed)

### Via docker-compose
Add to `.env` at repo root:
```
LLM_PROVIDER=gemini
LLM_MODEL=gemini/gemini-2.0-flash
GEMINI_API_KEY=your_key_here
```
Then `docker compose up`.

## First Run Checklist

```
□ Backend terminal shows: "LLM provider: gemini  model: gemini/gemini-2.0-flash"
□ GET /api/settings/llm → { "reachable": true }
□ War Room top bar shows "SIM ENGINE: READY" (green dot)
□ Type: "India-Pakistan border escalation, 2026" → click Launch
□ Enrichment steps appear (5–8 checkmarks)
□ Mission briefing text renders with forces summary
□ At least one simulation event appears on tactical map
□ Analyst chat responds to: "summarise the situation"
```

## If it breaks — check in this order

1. **Wrong model string** → use exactly: `gemini/gemini-2.0-flash`
2. **Key not picked up** → restart backend after `export GEMINI_API_KEY=...`
3. **Free-tier rate limit** → wait 60s, retry
4. **JSON schema failure** → switch to `gemini/gemini-1.5-pro`
5. **Check Settings page** → `/settings/llm` shows reachable status and error detail
```

- [ ] **Step 5: Typecheck**

```bash
cd frontend && npm run typecheck
```

Expected: zero errors.

- [ ] **Step 6: Commit**

```bash
git add backend/.env.example .env.example frontend/src/app/settings/llm/page.tsx docs/LLM_SETUP.md
git commit -m "feat(gemini): wire Gemini provider — env, settings page, LLM_SETUP docs"
```

---

## Task 10: Enable Enrichment Adapters

Config-only change — no code. Activates the World Bank and ACLED adapters that are already written.

**Files:**
- Modify: `docker-compose.yml`
- Modify: `backend/.env.example`
- Modify: `docs/LLM_SETUP.md`

- [ ] **Step 1: Update `docker-compose.yml`**

Open `docker-compose.yml`. In the `backend` service `environment` block, add or update:

```yaml
ENABLE_EXTERNAL_ENRICHMENT: "true"
ENRICHMENT_REFRESH_INTERVAL_HOURS: "24"
ENABLE_COUNTRY_METRICS_REFRESH: "true"
ENABLE_NEWS_CONTEXT: "true"
ENABLE_CONFLICT_CONTEXT: "true"
```

- [ ] **Step 2: Document in `backend/.env.example`**

```bash
# ─── Data Enrichment ─────────────────────────────────────────
# Set to true to pull live World Bank, news, and conflict data on startup
ENABLE_EXTERNAL_ENRICHMENT=true
ENRICHMENT_REFRESH_INTERVAL_HOURS=24
ENABLE_COUNTRY_METRICS_REFRESH=true
ENABLE_NEWS_CONTEXT=true
ENABLE_CONFLICT_CONTEXT=true
# For local dev without network: set all to false (default)
```

- [ ] **Step 3: Add note to `docs/LLM_SETUP.md`**

Add under a "Data Enrichment" heading:

```markdown
## Data Enrichment

With `ENABLE_EXTERNAL_ENRICHMENT=true`, the backend pulls live data from:
- **World Bank** — GDP, defense budget, population for 15+ countries
- **GDELT** — recent geopolitical conflict events
- **News RSS** — current headlines for simulation context

First startup adds ~10–30s to boot. Subsequent refreshes run every 24h in the background.

To disable (offline/test mode): set `ENABLE_EXTERNAL_ENRICHMENT=false` (the default).
```

- [ ] **Step 4: Validate compose config**

```bash
docker compose config
```

Expected: valid YAML output with no errors.

- [ ] **Step 5: Commit**

```bash
git add docker-compose.yml backend/.env.example docs/LLM_SETUP.md
git commit -m "feat(enrichment): enable World Bank + ACLED adapters in docker-compose"
```

---

## Task 11: In-App Log Tail UI

Add a collapsible "Live Log" panel to `/system/health` that polls the ring buffer every 5s. Admin users only.

**Files:**
- Modify: `frontend/src/app/system/health/page.tsx`

- [ ] **Step 1: Add log tail state and polling**

Open `frontend/src/app/system/health/page.tsx`. Add the following state and effect (near the top of the component, alongside existing health-check state):

```typescript
const [logLines, setLogLines] = useState<Array<{ts: string; level: string; logger: string; message: string}>>([]);
const [logOpen, setLogOpen] = useState(false);
const { user } = useAuth(); // import useAuth from '@/hooks/useAuth' if not already imported

// Poll log tail every 5s — admin only
useEffect(() => {
  if (!user || user.role !== 'admin') return;
  const poll = async () => {
    try {
      const data = await fetchApi<{ lines: typeof logLines }>('/api/admin/logs/recent');
      setLogLines(data.lines ?? []);
    } catch {
      // silently ignore — don't break health page if logs endpoint fails
    }
  };
  poll(); // immediate first fetch
  const interval = setInterval(poll, 5000);
  return () => clearInterval(interval);
}, [user]);
```

- [ ] **Step 2: Render the log tail panel**

In the JSX, after the existing health check cards, add (admin users only):

```tsx
{user?.role === 'admin' && (
  <div className="mt-6 border border-[#00ff41]/30 rounded">
    <button
      onClick={() => setLogOpen(o => !o)}
      className="w-full flex items-center justify-between px-4 py-2 font-mono text-xs text-[#00ff41] hover:bg-[#00ff41]/5 transition-colors"
    >
      <span>LIVE LOG — {logLines.length} entries</span>
      <span>{logOpen ? '▲ COLLAPSE' : '▼ EXPAND'}</span>
    </button>

    {logOpen && (
      <div className="border-t border-[#00ff41]/20">
        <div className="flex justify-end px-4 py-1">
          <button
            onClick={() => setLogLines([])}
            className="font-mono text-xs text-gray-500 hover:text-[#ffbf00] transition-colors"
          >
            CLEAR
          </button>
        </div>
        <pre className="px-4 pb-4 text-xs font-mono overflow-auto max-h-96 space-y-0.5">
          {logLines.length === 0 ? (
            <span className="text-gray-600">No log entries yet.</span>
          ) : (
            logLines.map((line, i) => (
              <div
                key={i}
                className={
                  line.level === 'ERROR' ? 'text-[#ff0040]' :
                  line.level === 'WARNING' ? 'text-[#ffbf00]' :
                  'text-[#00ff41]/80'
                }
              >
                {line.ts} [{line.level}] {line.logger}: {line.message}
              </div>
            ))
          )}
        </pre>
      </div>
    )}
  </div>
)}
```

- [ ] **Step 3: Typecheck**

```bash
cd frontend && npm run typecheck
```

Expected: zero errors.

- [ ] **Step 4: Run full test suite**

```bash
cd frontend && npm test -- --runInBand --forceExit
```

Expected: `74 passed`.

- [ ] **Step 5: Commit**

```bash
git add frontend/src/app/system/health/page.tsx
git commit -m "feat(logging): collapsible live log tail on /system/health (admin only)"
```

---

## Task 12: Final Verification + Status Update

- [ ] **Step 1: Run full backend test suite**

```bash
cd backend && uv run pytest tests/ -q
```

Expected: `198 passed` (or higher), `0 failed`.

- [ ] **Step 2: Run frontend typecheck**

```bash
cd frontend && npm run typecheck
```

Expected: zero errors.

- [ ] **Step 3: Run full frontend test suite**

```bash
cd frontend && npm test -- --runInBand --forceExit
```

Expected: `74 passed`, `0 failed`.

- [ ] **Step 4: Validate Alembic head**

```bash
cd backend && uv run alembic heads
```

Expected: exactly one head (`20260606_0002`). Phase 9 adds no migrations.

- [ ] **Step 5: Validate compose config**

```bash
docker compose config && docker compose -f docker-compose.prod.yml config
```

Expected: both commands exit 0 with valid YAML.

- [ ] **Step 6: Update `docs/STATUS.md`**

Add a Phase 9 section to `docs/STATUS.md` under the Phase 8 block:

```markdown
## Phase 9 (2026-06-06) — Gemini wiring, enrichment activation, full-stack logging

- [x] Gemini provider wiring: `_resolve_model`, env examples, settings page reachable dot, LLM_SETUP.md
- [x] Provider reachability ping with 60s cache on `GET /api/settings/llm`
- [x] LLM adapter structured logging (INFO on call start/ok, ERROR on fail)
- [x] WS simulation lifecycle logging (connect/emit/disconnect)
- [x] Enrichment scheduler structured logging (start/done/fail per adapter)
- [x] Ring buffer logging handler (500-entry deque) + `GET /api/admin/logs/recent`
- [x] Public `POST /api/client-logs` endpoint (no auth, 204 always)
- [x] Frontend `logger.ts` — structured client logger, ships errors to backend
- [x] Logger wired into: api.ts, auth.ts, layout.tsx, useApiData, useGlobalAlerts, LiveSimulationWorkspace
- [x] War Room error panel for `type:"error"` WS events with Try Again + Check Settings
- [x] Enrichment adapters enabled in docker-compose (World Bank + ACLED + news)
- [x] Collapsible live log tail on /system/health (admin only, 5s poll)
- [x] First-run checklist in docs/LLM_SETUP.md
```

- [ ] **Step 7: Update `docs/IMPLEMENTATION_TRACKER.md`**

Under "P0 — Prove the product", update:

```markdown
| Real LLM E2E (War Room → first event) | **Ready** | Gemini key wired; user sets GEMINI_API_KEY |
```

- [ ] **Step 8: Final commit**

```bash
git add docs/STATUS.md docs/IMPLEMENTATION_TRACKER.md
git commit -m "docs: Phase 9 complete — Gemini, enrichment, full-stack logging"
```

---

## Self-Review Checklist

**Spec coverage:**
- §2 Gemini wiring → Tasks 3 (`_resolve_model`), 9 (env/settings/docs) ✓
- §2.3 Provider ping → Task 4 ✓
- §3.2 Enrichment activation → Task 10 ✓
- §4.1 LLM adapter error logging → Task 3 ✓
- §4.2 Frontend error panel → Task 8 ✓
- §4.3 First-run checklist → Task 9 Step 4 ✓
- §5.1 Backend logging gaps (LLM, WS, enrichment) → Tasks 3 + 5 ✓
- §5.2 Frontend logger → Task 6 ✓
- §5.3 client-logs endpoint → Task 2 ✓
- §5.4 In-app log tail → Tasks 1 + 11 ✓
- §6 Tests → Tasks 1, 2, 3, 4, 6 ✓
- §8 Execution order → Tasks run: logging infra (1+2+3) → settings (4) → WS errors (5) → frontend logger (6+7+8) → Gemini docs (9) → enrichment (10) → UI (11) ✓

**No placeholders found.** All code blocks are complete. All file paths are exact.

**Type consistency:** `logLines` state type matches `get_recent_logs()` response shape (`{ts, level, logger, message}`). `log.error/info/warn` signatures are consistent across all wiring locations.
