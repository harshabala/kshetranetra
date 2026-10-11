# KshetraNetra — API Issues Review Report

**Prepared for:** Review agent handoff  
**Project path:** `/Users/harshabalakrishnan/Documents/Projects/KshetraNetra`  
**Report date:** 2026-06-08  
**Environment:** macOS darwin 25.5.0, Docker Compose dev stack  
**Containers:** `kshetranetra-db-1`, `kshetranetra-backend-1`, `kshetranetra-frontend-1`  
**Ports:** Backend `:8000`, Frontend `:3000`, Postgres `:5432`

---

## Executive summary

Investigation of Simulation Engine / LLM settings failures revealed **two independent failure classes**:

| # | Issue class | Severity | User-visible symptom | Backend actually healthy? |
|---|-------------|----------|----------------------|---------------------------|
| 1 | **Docker frontend API proxy misconfiguration** | **P0 — blocking** | `"Server error. Try again shortly."` on Save / Test / Scan | Yes — direct `:8000` calls succeeded |
| 2 | **Gemini per-model free-tier quota exhaustion** | **P1 — functional** | Instant LLM failure, `ENGINE NOT READY`, misleading `KEY VALID` | Yes — key valid; specific models return HTTP 429 `limit: 0` |
| 3 | **Aggressive model scanning → rate limits** | **P2 — operational** | `"Temporarily rate limited"` after repeated scans/tests | Yes — self-inflicted during debugging |
| 4 | **Misleading health semantics** | **P2 — UX** | `KEY VALID` + `ENGINE NOT READY` simultaneously | By design (reachability ≠ generation) but confusing |

**Critical insight:** Issues #1 and #2 were conflated by the UI. The screenshot showing `"Server error. Try again shortly."` while the model dropdown showed `Gemini 3 Pro Preview` was caused by **Issue #1** (proxy), not Gemini model selection. Once the proxy was fixed, saves returned real quota/rate-limit messages instead of generic 500s.

---

## System architecture (API routing)

### Request flow in browser (Docker dev)

```
Browser (localhost:3000)
  → fetch('/api/settings/llm')          # same-origin, API_BASE = ''
  → Next.js dev server (frontend container)
  → next.config.js rewrite:
      /api/:path* → ${BACKEND_URL}/api/:path*
  → FastAPI backend (backend container :8000)
```

### Request flow when hitting backend directly (bypasses proxy)

```
curl http://localhost:8000/api/settings/llm
  → host port mapping → backend container
  → FastAPI (works even when frontend proxy is broken)
```

### Key source files

| File | Role |
|------|------|
| `frontend/next.config.js` | Defines `/api/*` rewrite destination |
| `frontend/src/lib/api.ts` | Browser uses `API_BASE = ''`; SSR uses env URL |
| `frontend/src/lib/api-errors.ts` | Maps HTTP ≥500 → `"Server error. Try again shortly."` |
| `docker-compose.yml` | Frontend env vars (`BACKEND_URL`, `NEXT_PUBLIC_*`) |
| `backend/app/routers/settings.py` | LLM settings REST API |
| `backend/app/services/llm_catalog.py` | Model listing + per-model quota probes |
| `backend/app/services/llm_health.py` | Generation health vs reachability |
| `backend/app/services/llm_adapter.py` | litellm completion + quota failover |
| `backend/data/llm_runtime_config.json` | Persisted runtime LLM config (UI-managed keys) |

---

## Issue #1 — Docker frontend proxy (P0)

### Symptom

- Settings → Simulation Engine page shows red error: **`Server error. Try again shortly.`**
- Occurs on **Save settings**, **Test generation**, **Scan models** — appears model-agnostic ("every model gives server error")
- Fails in **~0.17s** (instant), not after a long LLM timeout
- Status panel may show `KEY VALID` from a prior partial/cached load while form actions fail

### Root cause

`docker-compose.yml` frontend service had:

```yaml
environment:
  NEXT_PUBLIC_API_URL: http://localhost:8000
  NEXT_PUBLIC_WS_URL: ws://localhost:8000
  # BACKEND_URL was MISSING
```

`next.config.js` resolves rewrite target as:

```js
const backendUrl = process.env.BACKEND_URL || process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';
```

Inside the **frontend Docker container**, `localhost:8000` refers to the frontend container itself, **not** the backend service. Next.js rewrites therefore attempted `ECONNREFUSED 127.0.0.1:8000`.

### Evidence

**Frontend container logs (pre-fix):**
```
Failed to proxy http://localhost:8000/api/settings/llm
Error: connect ECONNREFUSED 127.0.0.1:8000
  errno: -111,
  code: 'ECONNREFUSED',
  syscall: 'connect',
  address: '127.0.0.1',
  port: 8000
```

**Reproduction commands:**

| Call | Result pre-fix | Result post-fix |
|------|----------------|-----------------|
| `curl http://localhost:8000/api/settings/llm` | 200 OK | 200 OK |
| `curl http://localhost:3000/api/settings/llm` | **500 Internal Server Error** (~0.18s) | 200 OK (~1.6s) |
| `curl -X PUT http://localhost:3000/api/settings/llm ...` | **500** | 200 with JSON body |

**Frontend error mapping** (`frontend/src/lib/api-errors.ts:28`):
```ts
if (status >= 500) return new ApiError('Server error. Try again shortly.', 'UNKNOWN', status);
```

The Next.js proxy failure surfaces as HTTP 500 → generic message. **No backend exception is involved.**

### Fix applied

`docker-compose.yml` (frontend service):
```yaml
environment:
  BACKEND_URL: http://backend:8000          # server-side rewrite target (Docker DNS)
  NEXT_PUBLIC_API_URL: http://localhost:8000  # browser-direct if ever needed
  NEXT_PUBLIC_WS_URL: ws://localhost:8000
```

`docker-compose.prod.yml` also received `BACKEND_URL: http://backend:8000`.

**Verification post-fix:**
```bash
docker exec kshetranetra-frontend-1 printenv BACKEND_URL
# → http://backend:8000

curl -s -o /dev/null -w "%{http_code}\n" http://localhost:3000/api/settings/llm
# → 200
```

**Required operator action:** `docker compose up -d frontend` (or full stack recreate) after env change.

### Architectural note for review agent

- `NEXT_PUBLIC_*` vars are baked into client bundles and mean "host machine localhost" when ports are published — correct for WebSocket from browser to backend.
- `BACKEND_URL` is **server-only** and must use Docker service names (`backend`, not `localhost`) for Next.js rewrites running inside the frontend container.
- Running `npm run dev` **on the host** (e.g. `:3001`) with backend on `:8000` works without `BACKEND_URL` because host `localhost:8000` is valid. **Docker frontend is the broken case.**

### Residual risk

- Any deployment where Next.js performs server-side `/api` rewrites must set `BACKEND_URL` to an **internally routable** backend address.
- `NEXT_PUBLIC_API_URL` must not be used as the rewrite fallback in containerized SSR without documenting the localhost trap.

---

## Issue #2 — Gemini per-model quota exhaustion (P1)

### Symptom

- LLM requests fail **instantly** (not slow timeout)
- `ENGINE NOT READY` despite `KEY VALID`
- War Room / live simulations fail immediately
- Error mentions quota, rate limit, or `limit: 0`

### Root cause

Google Gemini free tier enforces quotas **per model**, not per API key globally. The saved runtime config initially used:

```json
"model": "gemini/gemini-2.0-flash"
```

Live probes against `generativelanguage.googleapis.com` returned **HTTP 429** with body indicating **free-tier limit: 0** for `gemini-2.0-flash` and related 2.0 variants.

**This is not inefficient request batching.** A minimal 4-token `generateContent` probe fails immediately.

### Model availability matrix (observed with user's key, 2026-06-08)

Key format detected: `gemini_express` (prefix `AQ.`)

| Model ID | Probe status | availability_pct | Notes |
|----------|--------------|------------------|-------|
| `gemini-2.0-flash` | `quota_exhausted` | 0% | **Previously configured — instant fail** |
| `gemini-2.0-flash-lite` | `quota_exhausted` | 0% | |
| `gemini-2.0-flash-001` | `quota_exhausted` | 0% | |
| `gemini-2.5-flash` | `available` | 100% | Recommended alternative |
| `gemini-2.5-flash-lite` | `available` | 100% | **Current saved config after fix** |
| `gemini-flash-latest` | `available` | 100% | |
| `gemini-3-flash-preview` | `available` | 100% | |
| `gemini-3.5-flash` | `available` | 100% | |
| `gemini-3-pro-preview` | `quota_exhausted` / untested in list | 0% | User selected in UI — no free quota |
| `gemini-2.5-pro` | `quota_exhausted` | 0% | |
| `gemini-pro-latest` | `quota_exhausted` | 0% | |
| TTS / image-only models | `error` (400) | 0% | Wrong modality for text probe |

### Evidence — direct backend test (pre model switch)

```bash
curl -X POST http://localhost:8000/api/settings/llm/test
```

Response excerpt:
```json
{
  "generation_ok": false,
  "generation_error": "Free-tier quota exhausted for this model (limit 0). Pick another model or enable billing. Try switching to gemini-2.5-flash-lite in Settings.",
  "engine_ready": false,
  "reachable": true
}
```

### Evidence — backend adapter works after model switch

```bash
docker exec kshetranetra-backend-1 python -c "
from app.services.llm_adapter import create_llm_adapter
a = create_llm_adapter()
r = a.complete([{'role':'user','content':'Say ok'}], system_prompt='Return JSON: {\"ok\":true}', max_tokens=16)
print(r)
"
# → {'ok': True}
```

### Fixes implemented (code)

1. **Model catalog & scanner** — `backend/app/services/llm_catalog.py`
   - Lists models via Google `v1beta/models`
   - Probes each with 4-token `generateContent`
   - Classifies: `available` | `quota_exhausted` | `rate_limited` | `error` | `unsupported`
   - Exposes `availability_pct` for UI bars

2. **Model picker UI** — `frontend/src/components/LLMModelPicker.tsx`
   - Dropdown from catalog
   - Scan button + availability visualization
   - Quota exhaustion banner with recommended model CTA

3. **Apply recommended endpoint** — `POST /api/settings/llm/models/apply-recommended`
   - Auto-selects first model passing minimal probe
   - Persists to `llm_runtime_config.json`
   - Returns updated status + catalog

4. **Runtime failover** — `backend/app/services/llm_adapter.py`
   - On quota/rate-limit error, calls `pick_best_available_model()` and retries once

5. **Model ID normalization** — `normalize_model_id()` strips `gemini/` prefix on save/read

6. **Default model in UI** — `gemini-2.5-flash` (was `gemini-2.0-flash` in docs/defaults)

### Current persisted config (post-fix)

File: `backend/data/llm_runtime_config.json`
```json
{
  "provider": "gemini",
  "model": "gemini-2.5-flash-lite",
  "api_key_primary": "AQ.Ab8…siTA",
  "api_key_secondary": "",
  "base_url": null
}
```

(API key truncated in this report.)

### Misleading UX coupling

`check_provider_reachable()` for Gemini only calls `GET /v1beta/models?key=...` — this validates the **key**, not the **selected model's generation quota**. Hence:

- `reachable: true` → UI shows **`KEY VALID`**
- `generation_ok: false` → **`ENGINE NOT READY`**

These can coexist legitimately when the key works but the chosen model has `limit: 0`.

---

## Issue #3 — Aggressive scanning → rate limits (P2)

### Symptom

After multiple scan/test cycles during debugging:
```json
{
  "generation_ok": false,
  "generation_error": "Temporarily rate limited. Retry shortly or use a different model."
}
```

### Root cause

`POST /api/settings/llm/models/scan` probes up to **20 models** sequentially (`_MAX_SCAN_MODELS = 20` in `llm_catalog.py`), each with an HTTP `generateContent` call (~18s timeout). Full scan took **40–53 seconds** per invocation.

`POST /api/settings/llm/test` originally included `catalog_payload(include_scan=True)` which triggered the same heavy scan on every test.

### Mitigation applied

- `POST /api/settings/llm/test` now defaults to `scan_all=false` — probes **current model only**
- `POST /api/settings/llm/models/scan` uses `scan_all=true` explicitly
- Scan results cached (`_SCAN_TTL = 120s`, list cache `_LIST_TTL = 300s`)

### Residual risk

- No client-side timeout on `fetch()` — long scans may hang UI with no progress indicator
- No request debouncing on Scan button
- Repeated scan clicks can still trip Google rate limits

### Recommended follow-ups for review agent

1. Add scan progress UI (model 3/20…)
2. Default scan to flash/lite subset only
3. Increase cache TTL for scan results
4. Add `AbortController` timeout with friendly message on frontend

---

## LLM Settings API reference

All routes mounted at `/api/settings` (public read — no JWT required per `backend/app/main.py`).

| Method | Path | Purpose | Typical latency | Notes |
|--------|------|---------|-----------------|-------|
| `GET` | `/llm` | Status snapshot | 1–2s | Uses cached generation status if probe not run recently |
| `PUT` | `/llm` | Save provider/model/keys | 1–40s | Runs `probe_llm_generation(bypass_cache=True)` on save |
| `POST` | `/llm/test` | Full generation test | 5–25s | `scan_all` query param optional (default false) |
| `GET` | `/llm/models?scan=false` | List models (no probe) | ~1s | |
| `GET` | `/llm/models?scan=true` | List + probe current model | ~2–5s | |
| `POST` | `/llm/models/scan` | Full availability scan | **40–60s** | Probes up to 20 models |
| `POST` | `/llm/models/apply-recommended` | Auto-switch model | **40–60s** | Includes full scan + generation probe |

### `PUT /llm` request body

```json
{
  "provider": "gemini",
  "model": "gemini-2.5-flash-lite",
  "api_key_primary": "optional — only if changing",
  "api_key_secondary": "optional",
  "clear_primary": false,
  "clear_secondary": false,
  "base_url": null
}
```

### Status response fields

| Field | Meaning |
|-------|---------|
| `reachable` | Provider list/ping succeeded (key valid for Gemini) |
| `generation_ok` | `true` / `false` / `null` (null = not probed in cache window) |
| `engine_ready` | `reachable && has_key && generation_ok` (except Ollama special case) |
| `config_source` | `"runtime"` (UI file) or `"env"` |
| `api_key_primary_masked` | e.g. `AQ.A••••siTA` |

---

## Issue #4 — Related API issues from same investigation arc

These were addressed earlier in the same workstream and may affect API behavior:

### A. CORS / network errors on non-standard frontend port

- **Symptom:** `Network error` when frontend on `:3001` called `NEXT_PUBLIC_API_URL` cross-origin
- **Fix:** Browser `API_BASE = ''` + Next rewrites to backend (same-origin `/api/*`)

### B. Guest mode simulation blocked

- **Symptom:** Live simulation refused in guest mode despite LLM configured
- **Fix:** `POST /api/auth/dev-guest` (dev only) + removed frontend guest launch block
- **Note:** bcrypt/passlib incompatibility in Docker caused initial `dev-guest` 500 — fixed via direct `bcrypt.hashpw`

### C. Simulation "provider reachable" but WS run fails

- **Symptom:** Misleading green status when generation actually fails
- **Fix:** `engine_ready` now requires successful generation probe (or Ollama reachability)

### D. Documentation drift

- `docs/LLM_SETUP.md` still references `gemini-2.0-flash` as recommended — **outdated** relative to observed quota matrix

---

## Error message decision tree (for review agent)

```
User clicks Save / Test / Scan
│
├─ "Server error. Try again shortly."
│   └─ HTTP ≥ 500 from Next.js proxy
│       └─ Check: docker logs kshetranetra-frontend-1 | grep ECONNREFUSED
│       └─ Fix: BACKEND_URL=http://backend:8000 in frontend container
│
├─ "Network error — check backend is running."
│   └─ fetch() threw (no HTTP response) — backend down or CORS/wrong URL
│
├─ "Free-tier quota exhausted... limit: 0"
│   └─ Gemini model has zero free-tier quota for this key
│       └─ Fix: switch to gemini-2.5-flash / gemini-2.5-flash-lite
│
├─ "Temporarily rate limited"
│   └─ HTTP 429 with retry hint — wait or scan less aggressively
│
└─ "Invalid or unauthorized API key"
    └─ HTTP 401/403 from provider — update key in settings
```

---

## Test results (recorded during investigation)

### Backend unit tests (Docker)

```bash
docker exec kshetranetra-backend-1 python -m pytest \
  tests/test_llm_catalog.py \
  tests/test_llm_health.py \
  tests/test_settings_llm.py \
  tests/test_llm_adapter.py -q
# → 21 passed
```

### Frontend typecheck

```bash
cd frontend && npx tsc --noEmit
# → clean (no errors)
```

### Manual API verification timeline

| Step | Endpoint | Via | Outcome |
|------|----------|-----|---------|
| 1 | `GET /api/settings/llm` | `:8000` | 200, `engine_ready: false`, model `gemini-2.0-flash` |
| 2 | `POST /api/settings/llm/models/scan` | `:8000` | 200, recommended `gemini-2.5-flash-lite` |
| 3 | `POST /api/settings/llm/test` | `:8000` | 200, `generation_ok: false` (quota on 2.0-flash) |
| 4 | `POST /api/settings/llm/models/apply-recommended` | `:8000` | 200, `engine_ready: true`, `generation_ok: true` |
| 5 | `GET /api/settings/llm` | `:3000` (pre-fix) | **500** ECONNREFUSED |
| 6 | `GET /api/settings/llm` | `:3000` (post-fix) | 200 |
| 7 | `PUT /api/settings/llm` (gemini-3-pro-preview) | `:3000` (post-fix) | 200, `generation_ok: false`, quota message (not 500) |

---

## Files changed in remediation (git uncommitted at time of report)

| File | Change summary |
|------|----------------|
| `docker-compose.yml` | Added `BACKEND_URL: http://backend:8000` |
| `docker-compose.prod.yml` | Added `BACKEND_URL` |
| `frontend/next.config.js` | Documented BACKEND_URL vs NEXT_PUBLIC_API_URL |
| `frontend/src/lib/api.ts` | LLM catalog types + `applyRecommendedLLMModel()` |
| `frontend/src/components/LLMModelPicker.tsx` | Model picker, quota bars, apply CTA |
| `frontend/src/app/settings/llm/page.tsx` | Integrated picker, scan, apply-recommended |
| `backend/app/services/llm_catalog.py` | Model list, probe, scan_all flag |
| `backend/app/services/llm_health.py` | Fast probe, better error messages |
| `backend/app/services/llm_adapter.py` | Quota failover to alternate model |
| `backend/app/services/llm_runtime_config.py` | Normalize model on read |
| `backend/app/routers/settings.py` | New endpoints: models, scan, apply-recommended, test |
| `backend/data/llm_runtime_config.json` | Model → `gemini-2.5-flash-lite` |

---

## Open items for review agent

### Must verify

- [ ] Confirm `BACKEND_URL` present in running frontend container after `docker compose up -d`
- [ ] Confirm Settings page Save/Test return 200 (not "Server error") through `:3000`
- [ ] Confirm `engine_ready: true` with `gemini-2.5-flash-lite` after rate-limit cooldown
- [ ] Run full backend test suite in CI/Docker

### Should improve

- [ ] Update `docs/LLM_SETUP.md` — replace `gemini-2.0-flash` default with `gemini-2.5-flash`
- [ ] Rename or clarify `KEY VALID` → `PROVIDER REACHABLE` in UI
- [ ] Add scan progress + debounce on Scan button
- [ ] Consider auto-prompt to apply recommended model on first load when current model is `quota_exhausted`
- [ ] Persist normalized model ID on first read (migration) if file still contains `gemini/` prefix
- [ ] Add integration test: frontend rewrite reaches backend in Docker (smoke test)

### Out of scope (mentioned by user, not in repo)

- **"Hermes Agent"** — separate application; no codebase found in workspace. If it shares the same Gemini key and hardcodes `gemini-2.0-flash`, it will exhibit identical quota failures.

---

## Operator recovery checklist

1. `cd /Users/harshabalakrishnan/Documents/Projects/KshetraNetra`
2. `docker compose up -d` (ensures `BACKEND_URL` is set)
3. Open `http://localhost:3000/settings/llm`
4. Hard refresh (Cmd+Shift+R)
5. Click **Scan models** — pick green/100% model (`gemini-2.5-flash-lite` or `gemini-2.5-flash`)
6. **Save settings** → should NOT show "Server error"
7. **Test generation** → expect `ENGINE READY`
8. If rate limited, wait 60s and retry Test (avoid repeated Scan clicks)

---

## Appendix A — Environment variable matrix

| Variable | Set in docker-compose? | Used by | Correct value (Docker dev) |
|----------|------------------------|---------|----------------------------|
| `BACKEND_URL` | Yes (post-fix) | `next.config.js` rewrites (server-side) | `http://backend:8000` |
| `NEXT_PUBLIC_API_URL` | Yes | SSR `api.ts`, client bundle | `http://localhost:8000` |
| `NEXT_PUBLIC_WS_URL` | Yes | WebSocket client | `ws://localhost:8000` |
| `GEMINI_API_KEY` | Backend env (optional) | Env fallback if no runtime file | User's key (runtime file takes precedence) |

---

## Appendix B — Gemini key format detection

From `llm_catalog.detect_key_format()`:

| Prefix | Detected format |
|--------|-----------------|
| `AIza` | `gemini_ai_studio` |
| `AQ.` | `gemini_express` |
| Other | `gemini_unknown` |

User's key: **gemini_express** (`AQ.` prefix).

---

## Appendix C — Screenshot analysis (user-provided, 2026-06-08)

Observed UI state at time of report:

- Status: `ENGINE NOT READY`, `KEY VALID`
- Saved runtime model (status line): `gemini-2.5-flash-lite`
- Dropdown selection: `Gemini 3 Pro Preview` (unsaved — Save failed)
- Error banner: `Server error. Try again shortly.`
- Key format line: `gemini_express`

**Diagnosis:** Save never persisted model change because Issue #1 (proxy 500) blocked all mutating API calls. Dropdown/state mismatch is a consequence, not a separate bug.

---

*End of report. This document is intended to be self-contained for an automated or human review agent continuing API reliability work on KshetraNetra.*