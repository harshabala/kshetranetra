# Phase 9 — Gemini Wiring, Enrichment Activation & Full-Stack Logging

**Date:** 2026-06-06  
**Status:** Approved for implementation  
**Goal:** Get the product running with a real LLM key for the first time, enable existing enrichment adapters, and add full-stack lifecycle logging so every action from browser open to simulation complete is visible.

---

## 1. Scope

Four discrete deliverables, in dependency order:

| # | Deliverable | Effort |
|---|-------------|--------|
| 1 | Gemini key wiring (litellm config + settings + docs) | Small |
| 2 | Enable World Bank + ACLED enrichment adapters | Small |
| 3 | First-run playbook (error surfacing + checklist) | Small |
| 4 | Full-stack lifecycle logging (backend gaps + frontend logger + log tail UI) | Medium |

No new external dependencies are introduced. No schema migrations required.

---

## 2. Gemini Key Wiring

### 2.1 How litellm reads Gemini credentials

litellm resolves Gemini calls via the `GEMINI_API_KEY` environment variable automatically when `LLM_PROVIDER=gemini`. The model string must be prefixed: `gemini/gemini-2.0-flash` (fast, free tier friendly) or `gemini/gemini-1.5-pro` (stronger structured output adherence).

### 2.2 File changes

**`backend/.env.example`** — add Gemini block:
```
# LLM Provider — choose one
# Option A: Gemini (Google AI Studio — free tier available)
LLM_PROVIDER=gemini
LLM_MODEL=gemini/gemini-2.0-flash
GEMINI_API_KEY=your_key_here

# Option B: OpenAI
# LLM_PROVIDER=openai
# LLM_MODEL=gpt-4o
# OPENAI_API_KEY=your_key_here

# Option C: Ollama (local)
# LLM_PROVIDER=ollama
# LLM_MODEL=ollama/llama3
```

**`.env.example`** (repo root) — mirror the same Gemini block.

**`backend/app/routers/settings.py`** (`GET /api/settings/llm`):
- Add `gemini` to the list of recognised provider strings (currently likely only `openai`, `anthropic`, `ollama`).
- Add `reachable: bool` field computed at request time via a lightweight provider ping (see §2.3).

**`frontend/src/app/settings/llm/page.tsx`**:
- Add Gemini to the provider dropdown with label "Gemini (Google AI Studio)".
- Add helper text: "Get a free key at aistudio.google.com" with external link.
- Display `reachable` status from `/api/settings/llm` as a green/red dot next to the current provider.

**`docs/LLM_SETUP.md`** — add Gemini section:
- Recommended model: `gemini/gemini-2.0-flash` for speed; `gemini/gemini-1.5-pro` for more reliable JSON schema adherence.
- Free tier limits: 15 RPM, 1M tokens/day — sufficient for development and demo use.
- Link to AI Studio key generation page.

### 2.3 Provider reachability ping

In `backend/app/routers/settings.py`, when `GET /api/settings/llm` is called, attempt a minimal litellm completion (1-token max, no retry) to verify the key is valid and the provider is reachable. Return `reachable: true/false` and `reachable_error: str | null`.

Cache the result in-process for 60 seconds so the frontend can poll without hammering the provider.

```python
import time
_reachability_cache: dict = {"ts": 0, "result": False, "error": None}

def check_provider_reachable(provider: str, model: str) -> tuple[bool, str | None]:
    now = time.time()
    if now - _reachability_cache["ts"] < 60:
        return _reachability_cache["result"], _reachability_cache["error"]
    try:
        import litellm
        litellm.completion(model=model, messages=[{"role": "user", "content": "hi"}], max_tokens=1)
        _reachability_cache.update({"ts": now, "result": True, "error": None})
        return True, None
    except Exception as e:
        _reachability_cache.update({"ts": now, "result": False, "error": str(e)})
        return False, str(e)
```

### 2.4 How the user sets the key

**At runtime (recommended for first test):**
```bash
export LLM_PROVIDER=gemini
export LLM_MODEL=gemini/gemini-2.0-flash
export GEMINI_API_KEY=your_actual_key_here
# then start the backend:
cd backend && uv run uvicorn app.main:app --reload --port 8000
```

**Via `.env` file (for Docker Compose):**
Copy `.env.example` to `.env` at repo root, fill in `GEMINI_API_KEY`, then `docker compose up`.

The coding agent must document both paths clearly in `docs/LLM_SETUP.md`.

---

## 3. Enrichment Adapter Activation

### 3.1 What's already built

- `backend/app/services/ingestion/world_bank.py` — GDP, defense budget, population per country; writes to `countries` SCD table
- `backend/app/services/ingestion/conflict_events.py` — ACLED/GDELT normalised conflict incidents; writes to `conflict_events` table
- `backend/app/services/ingestion/news.py` — RSS/NewsAPI context; writes to `news_articles` table
- `backend/app/services/enrichment_scheduler.py` — background scheduler; runs adapters on app startup and then every `ENRICHMENT_INTERVAL_HOURS`

### 3.2 File changes

**`docker-compose.yml`** — add to backend `environment` block:
```yaml
ENABLE_EXTERNAL_ENRICHMENT: "true"
ENRICHMENT_INTERVAL_HOURS: "24"
```

**`backend/.env.example`** — document both vars with defaults.

**`docs/LLM_SETUP.md`** — note:
- First startup with enrichment enabled adds 10–30s to boot as World Bank data is pulled.
- ACLED/GDELT endpoints are rate-limited; 24h interval is safe.
- To disable in development: set `ENABLE_EXTERNAL_ENRICHMENT=false` (default).

### 3.3 No code changes needed

The scheduler and adapters are already wired into `backend/app/main.py` lifespan. This is purely a configuration activation.

---

## 4. First-Run Error Surfacing

### 4.1 LLM adapter error visibility

**`backend/app/services/llm_adapter.py`**:
- Wrap all litellm calls in `try/except` that logs at `ERROR` level with: provider, model, error type, raw error message.
- On WebSocket simulation stream: when an LLM call fails, emit a `{"type": "error", "code": "llm_error", "message": "<human-readable>"}` event instead of silently stalling.
- Do not retry automatically — surface the error immediately so the user knows.

### 4.2 Frontend error display

**`frontend/src/components/LiveSimulationWorkspace.tsx`**:
- Handle `type: "error"` WebSocket events explicitly.
- Show a HUD-styled error panel (red border, `#ff0040`) with the message text.
- Include two action buttons: "Try Again" (resets workspace) and "Check Settings" (links to `/settings/llm`).
- Do not show a generic spinner or hang indefinitely.

### 4.3 First-run checklist (added to `docs/LLM_SETUP.md`)

```
FIRST RUN CHECKLIST
───────────────────
□ Backend terminal shows: "LLM provider: gemini  model: gemini/gemini-2.0-flash"
□ GET /api/settings/llm returns { reachable: true }
□ War Room top bar shows "SIM ENGINE: READY" (green)
□ Type scenario: "India-Pakistan border escalation, 2026"
□ Click Launch — enrichment steps appear (5–8 checkmarks)
□ Mission briefing text renders with forces summary
□ At least one simulation event appears on tactical map
□ Analyst chat responds to: "summarise the situation"

IF IT BREAKS — check in this order:
1. Wrong model string → use exactly: gemini/gemini-2.0-flash
2. Key not in environment → restart backend after export
3. Gemini free-tier rate limit → wait 60s, retry
4. JSON schema validation failure → switch to gemini/gemini-1.5-pro
```

---

## 5. Full-Stack Lifecycle Logging

### 5.1 Backend — fill logging gaps

**`backend/app/services/llm_adapter.py`** — log every LLM call:
```
INFO  [llm] call  provider=gemini model=gemini/gemini-2.0-flash prompt_tokens=1240 start
INFO  [llm] ok    provider=gemini model=gemini/gemini-2.0-flash tokens=1240 duration_ms=3200
ERROR [llm] fail  provider=gemini model=gemini/gemini-2.0-flash error="AuthenticationError: invalid key"
```

**`backend/app/routers/ws_simulation.py`** (and annotations/drawing WS routers) — log:
```
INFO  [ws] connect   client=<ip> run_id=<uuid>
INFO  [ws] emit      run_id=<uuid> type=simulation_event step=3
INFO  [ws] disconnect run_id=<uuid> reason=normal
```

**`backend/app/services/enrichment_scheduler.py`** — log each adapter run:
```
INFO  [enrichment] start  adapter=world_bank
INFO  [enrichment] done   adapter=world_bank rows_updated=15 duration_ms=4200
ERROR [enrichment] fail   adapter=acled error="ConnectionTimeout"
```

All backend logging uses the existing `logging_setup.py` infrastructure (structured JSON in production, human-readable in development). No new logging library needed.

### 5.2 Frontend — structured client logger

**New file: `frontend/src/lib/logger.ts`**

```typescript
type Level = 'debug' | 'info' | 'warn' | 'error';

interface LogEntry {
  ts: string;
  level: Level;
  module: string;
  message: string;
  data?: unknown;
}

const isDev = process.env.NODE_ENV === 'development';

function emit(level: Level, module: string, message: string, data?: unknown) {
  const entry: LogEntry = {
    ts: new Date().toISOString(),
    level,
    module,
    message,
    data,
  };

  // Always write to browser console with structured tag
  const tag = `[${entry.ts.slice(11, 23)}][${module}]`;
  const fn = level === 'error' ? console.error
    : level === 'warn' ? console.warn
    : isDev ? console.log
    : () => {};
  fn(tag, message, data ?? '');

  // Ship ERROR level to backend so server logs capture frontend crashes
  if (level === 'error' && typeof window !== 'undefined') {
    fetch('/api/client-logs', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(entry),
      keepalive: true, // fires even if page is unloading
    }).catch(() => {}); // never throw from logger
  }
}

export const log = {
  debug: (module: string, msg: string, data?: unknown) => emit('debug', module, msg, data),
  info:  (module: string, msg: string, data?: unknown) => emit('info',  module, msg, data),
  warn:  (module: string, msg: string, data?: unknown) => emit('warn',  module, msg, data),
  error: (module: string, msg: string, data?: unknown) => emit('error', module, msg, data),
};
```

**Wire into these locations (import `log` from `@/lib/logger`):**

| Location | Events to log |
|----------|--------------|
| `frontend/src/app/layout.tsx` | Page mount: `log.info('app', 'session start')` |
| `frontend/src/lib/auth.ts` | Login success/fail, logout, token expiry |
| `frontend/src/lib/api.ts` | Every API error response (4xx/5xx) |
| `frontend/src/components/LiveSimulationWorkspace.tsx` | WS connect, WS disconnect, each state transition (idle→launching→enriching→briefing→running→complete→error), LLM error events |
| `frontend/src/hooks/useGlobalAlerts.tsx` | WS connect/disconnect for alert channel |
| `frontend/src/hooks/useApiData.tsx` | Fetch errors |

### 5.3 Backend client-logs endpoint

**New file: `backend/app/routers/client_logs.py`**

```python
from fastapi import APIRouter, Request
import logging

router = APIRouter(prefix="/api/client-logs", tags=["logs"])
logger = logging.getLogger("client")

@router.post("", status_code=204)
async def receive_client_log(request: Request):
    """Accept frontend log entries and write them to the backend log stream."""
    try:
        body = await request.json()
        level = body.get("level", "info")
        module = body.get("module", "frontend")
        message = body.get("message", "")
        data = body.get("data")
        getattr(logger, level, logger.info)(
            f"[client:{module}] {message}",
            extra={"client_data": data}
        )
    except Exception:
        pass  # never error on log receipt
    return  # 204
```

- No auth required — must be reachable even when auth is broken.
- Register in `backend/app/main.py` as a public route (outside the `_api()` auth wrapper).
- Rate-limit to 60 requests/minute per IP to prevent log flooding (use existing `RateLimitMiddleware` pattern).

### 5.4 In-app log tail

**`backend/app/routers/admin.py`** — add `GET /api/admin/logs/recent`:
- Returns last 50 log lines from an in-process ring buffer (admin only).
- Ring buffer: a `collections.deque(maxlen=500)` populated by a custom `logging.Handler` added in `logging_setup.py`.
- Response: `{ "lines": [ { "ts", "level", "logger", "message" } ] }`

**`frontend/src/app/system/health/page.tsx`** — add "Live Log" collapsible panel:
- Polls `GET /api/admin/logs/recent` every 5 seconds (admin users only).
- Renders log lines in a dark `<pre>` block, colour-coded by level: green=info, amber=warn, red=error.
- "Clear" button resets the view (client-side only).
- Collapsed by default — expand with a toggle.

---

## 6. Testing

**Backend (add to existing test suite):**
- `test_settings.py` — `GET /api/settings/llm` includes `reachable` field; mock litellm so no real network call
- `test_client_logs.py` — `POST /api/client-logs` with valid payload returns 204; malformed body also returns 204 (never errors)
- `test_admin_logs.py` — `GET /api/admin/logs/recent` returns array; non-admin gets 403
- `test_llm_adapter.py` — litellm exception results in structured `ERROR` log entry (mock the logger)

**Frontend (add to Jest suite):**
- `logger.test.ts` — `log.error()` calls `fetch('/api/client-logs')`; `log.info()` does not; logger never throws
- `LiveSimulationWorkspace.test.tsx` — WS message with `type: "error"` renders error panel with "Try Again" button

**No new Playwright specs needed** — smoke path already covers the happy path.

---

## 7. Constraints & Out of Scope

- **No new npm packages** — logger is vanilla TypeScript, no external logging SDK.
- **No new Python packages** — ring buffer uses stdlib `collections.deque`.
- **SIPRI/IISS adapters** — out of scope for Phase 9. Evaluate after first real run reveals actual data gaps.
- **Log persistence** — in-memory ring buffer only; logs do not survive backend restart. Persistent log storage (file/ELK) is a Phase 10 concern.
- **Multiplayer** — out of scope.

---

## 8. Execution Order

1. **§5.1–5.3** (backend logging gaps + frontend logger + client-logs endpoint) — build first; everything else should log through it
2. **§2.3 + §2.2** (provider reachability ping + Gemini env/settings/docs wiring)
3. **§4** (LLM adapter error surfacing + frontend error panel)
4. **§3.2** (enrichment activation — config-only, no code)
5. **§5.4** (in-app log tail UI) — last, depends on backend ring buffer from step 1

**Commit cadence:** one commit per numbered section.
