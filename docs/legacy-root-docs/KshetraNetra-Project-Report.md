# KshetraNetra — Complete Project Report

**Generated:** June 6, 2026  
**Repository:** [github.com/harshabala/KshetraNetra](https://github.com/harshabala/KshetraNetra) (private)  
**Current branch:** `main` (synced with `origin/main`)  
**Latest commit:** `3408c81` — *fix(phase-9): address code-review findings for logging and engine readiness*  
**Project started:** March 22, 2026 (`d3b0d17` — design specification)  
**Total commits:** 99  

---

## Executive Summary

**KshetraNetra** (*Kshetra* = field/territory, *Netra* = eye/vision) is an AI-powered geopolitical war simulation platform. Users describe conflict scenarios in natural language; the system enriches them with real-world data, runs step-by-step LLM-driven simulations on a tactical map, and supports analyst chat, forking, export, and sharing.

Over ~2.5 months of development, the project evolved from a 14-task MVP plan into a full-stack platform with:

- **70+ frontend pages**, **50+ backend API routers**, **200+ React components**
- **Real-time WebSocket simulation** with enrichment, briefing, and live map layers
- **Production hardening** (JWT auth, HttpOnly cookies, rate limits, Nginx TLS, CI/CD)
- **Phase 8 completion** (domain CRUD, Lanchester math, batch runs, real-time platform)
- **Phase 9 completion** (Gemini LLM wiring, enrichment activation, full-stack logging)

**Current test status (June 6, 2026):**
- Backend: **200 pytest** passing (`uv run pytest tests/ -q`)
- Frontend: **74 Jest** passing (`npm test -- --runInBand --forceExit`)
- E2E: Playwright smoke specs in GitHub Actions CI

**Not yet validated by the team:** live Gemini E2E War Room run with a real API key, Docker Compose runtime smoke with production `.env`, and 5 user-research sessions.

---

## Timeline at a Glance

| Period | Milestone | Key outcome |
|--------|-----------|-------------|
| Mar 22, 2026 | Project inception | Design spec, MVP plan (14 tasks), Docker scaffold |
| Mar 22, 2026 | MVP core | DB schema, FastAPI, LLM adapter, simulation WS, Next.js HUD UI |
| Mar–Apr 2026 | Strategic expansion | 100+ tasks: 50+ routers, 40+ components, 70+ pages, seed data |
| Apr 2026 | Stabilization & auth | TypeScript fixes, JWT enforcement, tenant isolation, v3.4–v3.5 |
| Apr–Jun 2026 | sdd-1 War Room hero | `LiveSimulationWorkspace` — flagship prompt-to-simulation flow |
| Jun 2026 | Phases 4–7 | DB domains, Jest tests, production hardening, CI/E2E |
| Jun 6, 2026 | Phase 8 | Alembic reconciliation, admin CRUD, Lanchester, batch runs, real-time platform |
| Jun 6, 2026 | Phase 9 + review fixes | Gemini, logging, enrichment, code-review remediation |

---

## Phase 1 — Foundation & MVP (March 22, 2026)

### Design & Planning
- Design specification with API contracts, LLM schemas, and library references
- MVP implementation plan (14 tasks)
- Sci-fi UI library references documented

### Infrastructure Scaffold
- **Docker Compose** stack: PostgreSQL 16, FastAPI backend, Next.js 14 frontend
- Project structure: `backend/`, `frontend/`, `docs/`, `scripts/`
- `.env.example` templates for root and backend
- Migration-first backend startup, healthchecks, dependency ordering

### Database
- **PostgreSQL** with **SCD Type 2** versioning for historical replay
- **Alembic** migrations (initial chain through map layers, share tokens, news/conflict tables)
- Models: scenarios, simulation runs/events, users, map layers, annotations, ingestion logs

### Backend Core
| Component | Path | Purpose |
|-----------|------|---------|
| FastAPI app | `backend/app/main.py` | REST + WebSocket routing |
| LLM adapter | `backend/app/services/llm_adapter.py` | Provider-agnostic via **litellm** |
| Scenario parser | `backend/app/services/scenario_parser.py` | LLM-driven prompt extraction |
| World state builder | `backend/app/services/world_state_builder.py` | Seed data + SCD-aware queries |
| Simulation runner | `backend/app/services/simulation_runner.py` | Step-by-step LLM execution |
| Simulation WebSocket | `backend/app/ws/simulation_ws.py` | Real-time streaming |
| Research agent | Chat endpoints | Mid-simulation Q&A |
| Settings router | `backend/app/routers/settings.py` | LLM provider display |

### Frontend Core
- **Next.js 14** + TypeScript + Tailwind HUD theme
- **Globe.gl** landing page with continent outlines and command prompt
- **Leaflet** tactical map with event markers
- Enrichment loader UI, mission briefing, chat panel, timeline scrubber
- Scenario library, settings page, playback controls
- Seed data for 15+ countries

### MVP Completion (`26f2f78`)
- Full-stack war simulation platform v4
- Comprehensive README with architecture and setup guide

---

## Phase 2 — Strategic Expansion (Waves 1–14)

A massive expansion added domain-specific intelligence modules, visualization components, and seed data.

### Backend (50+ API routers)
- Sanctions, historical conflicts, diplomacy, nuclear forces, cyber ops
- Military bases, exercises, treaties, equipment inventory
- Strategic calculators (Lanchester, force comparison, alliances)
- Country profiling, escalation ladders, ingestion adapters
- Admin refresh API, enrichment scheduler, analytics overview
- Map-layer API (ForcePosition, SupplyLine, AirDefenseZone)
- Scenario cloning, branching, shareable briefings, PDF/HTML export
- Branch comparison (`GET /runs/compare`)
- Changelog / versioning (`ScenarioChangeLog`)

### Frontend (70+ pages, 200+ components)
Representative modules and routes:

| Module | Route(s) | Highlights |
|--------|----------|------------|
| War Room | `/war-room` | Live simulation hero experience |
| Arsenal / Inventory | `/inventory`, `/force-browser` | 100+ equipment specs, 8 countries |
| Sanctions | `/sanctions` | Regime tracking, impact gauges |
| Events / Intel | `/events`, `/intel-brief` | 40 real geopolitical events, threat assessment |
| Space | `/space` | 30 military satellites, orbital tracker |
| Nuclear | `/nuclear`, `/nuclear-forces`, `/nuclear-c2` | Triad breakdown, NC2 integration |
| Diplomacy | `/diplomacy`, `/alliances` | Bilateral matrix, alliance networks |
| Scenario Builder | `/scenario-builder`, `/decision-game` | 6-step wizard, decision trees |
| Simulation suite | `/simulation`, `/aar` | ORBAT, logistics, EW, mission planner |
| Analytics | `/analytics` | Stat cards, charts, country rankings |
| Compare | `/compare` | Multi-scenario side-by-side |
| Admin | `/admin`, `/admin/domains`, `/admin/scenarios` | Refresh, CRUD, bulk ops |

### UX & Performance
- **Ctrl+K command palette** (9 commands, fuzzy search)
- **Onboarding overlay** (4-step guided tour)
- **Error boundaries** on Globe, TacticalMap, ChatPanel, etc.
- **Dynamic imports** for TacticalMap and EventTimeline
- **Virtual scroll** in EventFeed (500+ events)
- **Heatmap overlay** (leaflet.heat, 40+ country centroids)
- **Terraink.app** tactical map tiles
- **Mobile-responsive** Tailwind breakpoints
- **Toast notification** system
- Collaborative **drawing tools** on tactical map (polygon, polyline, rectangle, circle)
- **WebSocket broadcast** for drawings and annotations

### Waves 13–14
- Arsenal database, geo search, performance, theme toggle
- Military bases, ORBAT comparison, alliance network, 3D viewer components
- Gemini Phase 7 features: difficulty analyzer, country cards, causality graph, sound effects

---

## Phase 3 — Stabilization, Security & Auth (April–June 2026)

### TypeScript & Build Stabilization
- Resolved TS2802/spread errors across War Room and domain pages
- `tsc --noEmit` clean; `next build` passes with `NODE_OPTIONS='--max-old-space-size=4096'`
- Removed dead dependencies (@arwes/*, augmented-ui)
- Pydantic V2 migration (all `ConfigDict`, zero deprecation warnings)
- Copy seed data to frontend build paths; wire missing API exports

### Authentication System
- Full register/login/logout with JWT
- **HttpOnly cookie** `kshetra_token` (primary session storage)
- localStorage token retained **only** for WebSocket query-param auth (cookies don't cross WS)
- `AuthManager` in `frontend/src/lib/auth.ts`
- `useAuth` hook for login state
- War Room auth gate with clear messaging when not logged in

### Security Hardening (April 15, 2026 review)
| Issue | Fix |
|-------|-----|
| Core APIs unprotected | JWT required on all `/api/*` except auth + public shared links |
| Hardcoded JWT secret | `JWT_SECRET` env required — app refuses to start without it |
| Hardcoded DB credentials | `DB_USER` / `DB_PASSWORD` required |
| XSS via localStorage JWT | Mitigated with HttpOnly cookies |
| WebSocket unauthenticated | JWT via `?token=` on simulation and annotation WS |
| No tenant isolation | Scenarios/runs filtered by `user_id`; admins bypass |
| `authFetchApi` broken | Fixed Authorization header passthrough |

### API Wiring (Phase 2)
- **120+ pages** wired to backend via `useApiData`
- 14 intentional exceptions (login, landing, war-room, health, etc.)
- Demo data badges where seed fallback is used

### Test Infrastructure
- SQLite in-memory test DB with `SQLiteUUID` TypeDecorator
- Session-scoped `client` fixture (no import-time TestClient)
- WebSocket tests pass JWT and owned scenarios
- pytest: grew from 54 → 142 → 168 → **200** tests

---

## Phase 4 — DB-Backed Domains (June 2026)

- Domain routers with **seed fallbacks** when DB empty
- Editable DB tables for sanctions, bases, exercises, treaties, forces
- **Admin CRUD** for bases, exercises, treaties
- **Equipment** DB model + inventory admin CRUD
- **Admin domain editor UI** at `/admin/domains`
- **Reseed endpoint:** `POST /api/admin/reseed-domains` + button on `/system/health`
- Nuclear DB router (gap-closure item)

---

## Phase 5 — Frontend Tests (Phase 6, June 2026)

- **Jest + React Testing Library** unit tests
- `ts-jest` config with `watchman: false` (avoids hung `next/jest`)
- **74 frontend tests** across 15 suites
- 60%+ coverage threshold in CI
- Tests for: PageWrapper, EnvSetupWizard, ApiErrorBanner, Badge, logger, api-errors, redirect, etc.

---

## Phase 6 — Production Hardening (Phase 7, June 2026)

| Feature | Implementation |
|---------|----------------|
| Structured JSON logging | `backend/app/logging_setup.py` — prod/staging JSON formatter |
| Security headers | Middleware in FastAPI |
| Rate limiting | `backend/app/middleware/rate_limit.py` — in-memory + optional Redis |
| Request ID tracing | `X-Request-ID` header |
| Enhanced health | `GET /api/health` returns `online`, database status |
| Production compose | `docker-compose.prod.yml` — 2 uvicorn workers, `npm start` |
| Sentry | Optional via `SENTRY_DSN` + `pip install -e ".[prod]"` |
| Nginx TLS | `nginx/` config — HTTP→HTTPS redirect, proxy `/api/` and `/ws/` |
| Fly.io deploy | `docs/DEPLOY.md` workflow |
| CI pipeline | GitHub Actions: pytest + tsc + Jest + Playwright smoke |

---

## Phase 7 — sdd-1: War Room Hero Experience

The flagship **LiveSimulationWorkspace** (`frontend/src/components/LiveSimulationWorkspace.tsx`) was built via subagent-driven development with full spec + code review loops.

### Flow
1. User enters scenario prompt (with quick-start example chips)
2. `createScenario` → WebSocket connects
3. Enrichment steps stream → `EnrichmentLoader` cinematic UI
4. Mission briefing with tempo/intensity controls
5. Live tactical map + AI analyst chat
6. Fork, clone, PDF/HTML export, outcome panel

### Quality items resolved in review
- Auth gate and token key consistency (`AuthManager` vs `api.ts`)
- `useCallback` declaration order (TDZ fix)
- Monolithic orchestrator split
- Keyboard shortcuts (⌘⏎ launch, Esc/⌘R reset)
- Connection warnings, loading/error/empty/complete states
- SIM ENGINE readiness indicator in top bar

### Nuclear section polish (sdd-2)
- Flagship HUD on `/nuclear`, `/nuclear-forces`, `/nuclear-c2`
- "Launch War Room with this posture" CTAs with pre-filled prompts

### LLM prep (sdd-3)
- Non-blocking "Simulation Engine not configured" panel
- `docs/LLM_SETUP.md` with Claude, OpenAI, Gemini, Ollama setup
- Dynamic engine readiness wired to `GET /api/settings/llm`

---

## Phase 8 — Full Platform Completion (June 6, 2026)

**Branch:** `feature/phase-8-completion` → merged to `main` at `baaf976`

### Database & Migrations
- Alembic **single head** reconciliation → `20260606_0002`
- Linear migration chain (removed duplicate users table migration)
- Equipment table + batch_runs migrations

### Domain Admin
- Admin CRUD: bases, exercises, treaties, forces, equipment
- `POST /api/admin/reseed-domains`
- `/admin/domains` editor UI
- Bulk scenario manager at `/admin/scenarios`

### Simulation Depth
- **Lanchester attrition** math plug-in (`math_models.py` + runner integration)
- **Monte Carlo batch runs:** `/api/batch-runs`, `/scenarios/[id]/batch`

### Real-Time Platform
- Global alert WebSocket: `/ws/alerts` + `GlobalAlertBanner`
- Live dashboard counters: `/api/analytics/live` + `LiveCounters`
- Desktop push notifications: `/settings/notifications`
- Live force movement animation on `TacticalMap` (liveMode)

### Auth & Infra
- HttpOnly cookie JWT storage (cookie primary, Bearer fallback)
- Nginx TLS termination in prod compose
- Redis-backed rate limits (`REDIS_URL` optional)
- Fly.io deploy workflow

### UX Polish (P5)
- Unified HUD design tokens across ops pages
- Expanded `/help` matrix (41 capability rows)
- `SimulationHistoryPanel` + War Room keyboard shortcuts
- Mobile hamburger nav in `GlobalSidebar` (<md viewports)
- `EnvSetupWizard` on `/system/health`

### CI
- Playwright smoke in GitHub Actions (`e2e/smoke.spec.ts`, `e2e/auth.spec.ts`)

**Verification at Phase 8 merge:** 185 backend + 69 frontend tests passing.

---

## Phase 9 — Gemini, Enrichment & Full-Stack Logging (June 6, 2026)

**Branch:** `feature/phase-9-gemini-logging` → merged to `main` at `489e188`  
**Review fixes:** `3408c81` (committed directly to `main`, pushed)

### Goal
Real LLM end-to-end via Gemini, enable enrichment adapters, and full-stack lifecycle logging.

### Backend — Logging Infrastructure

| File | Change |
|------|--------|
| `backend/app/logging_setup.py` | `RingBufferHandler` (500-entry deque), `get_recent_logs()`, JSON formatter for prod |
| `backend/app/routers/admin.py` | `GET /api/admin/logs/recent` (admin-only) |
| `backend/app/routers/client_logs.py` | Public `POST /api/client-logs` — always returns 204, never errors |
| `backend/app/main.py` | `client_logs` router mounted **outside** JWT-protected `_api()` |
| `backend/app/middleware/rate_limit.py` | `/api/client-logs` exempt from API rate limit (review fix) |

### Backend — Gemini & LLM

| File | Change |
|------|--------|
| `backend/app/services/llm_adapter.py` | `_resolve_model()` adds `gemini/` prefix; structured INFO/ERROR logs on complete/stream |
| `backend/app/routers/settings.py` | `check_provider_reachable()` for ollama/anthropic/openai/gemini; `engine_ready` field |
| `backend/.env.example` | Gemini env vars documented |
| `docker-compose.yml` | Enrichment env vars enabled by default |

### Backend — Simulation & Enrichment

| File | Change |
|------|--------|
| `backend/app/ws/simulation_ws.py` | `_friendly_error()` maps exceptions to WS `type:"error"` events; connect/disconnect logs |
| `backend/app/services/enrichment_scheduler.py` | Per-adapter start/done/fail structured logs |

### Frontend — Logging

| File | Change |
|------|--------|
| `frontend/src/lib/logger.ts` | Structured client logger; ships **errors** to backend via `POST /api/client-logs` |
| `frontend/src/lib/auth.ts` | Login success, logout, token-expired logging |
| `frontend/src/lib/api.ts` | warn/error logging on fetch failures |
| `frontend/src/components/SessionLogger.tsx` | Session start log on layout mount |
| `frontend/src/hooks/useApiData.ts` | Fetch failure logging |
| `frontend/src/hooks/useGlobalAlerts.tsx` | WS connect/disconnect/error logging |
| `frontend/src/components/LiveSimulationWorkspace.tsx` | State transition logs, LLM error panel |

### Frontend — Settings & Health

| File | Change |
|------|--------|
| `frontend/src/app/settings/llm/page.tsx` | Gemini provider option, reachability dot, `engine_ready` display |
| `frontend/src/app/system/health/page.tsx` | Admin live log tail (5s poll), `engine_ready` checks, API status `online` fix |
| `frontend/src/app/onboarding/page.tsx` | Uses `engine_ready` for engine step |

### War Room Error Panel
- Handles WebSocket `type: "error"` events from simulation
- Friendly messages for timeout, parse error, API error
- "Try Again" + "Check Settings" actions
- `log.error('war-room', 'llm error received', …)` for backend correlation

### Tests Added (Phase 9)
- `backend/tests/test_admin_logs.py` — admin-only recent logs
- `backend/tests/test_client_logs.py` — POST only, 204 always, no auth required
- `backend/tests/test_llm_adapter.py` — Gemini prefix, structured logging, retry on bad JSON
- `backend/tests/test_settings_llm.py` — reachability, `engine_ready`, Gemini recognition
- `frontend/src/lib/__tests__/logger.test.ts` — error shipping, no throw, console output

### Documentation
- `docs/LLM_SETUP.md` — first-run checklist, Gemini setup, enrichment vars, troubleshooting
- `docs/STATUS.md` — Phase 8/9 completion notes
- `docs/IMPLEMENTATION_TRACKER.md` — P0–P5 checklist updated

**Verification at Phase 9 merge:** 199 backend + 74 frontend tests passing.

---

## Code Review Fixes (June 6, 2026 — `3408c81`)

A formal code review of Phase 9 (`baaf976` → `489e188`) identified four critical issues. All were fixed and pushed to `main`:

| # | Issue | Fix |
|---|-------|-----|
| 1 | Health page checked `status === 'ok'` but API returns `"online"` | `system/health/page.tsx` — use `online` |
| 2 | Client logger used relative `/api/client-logs` — fails when frontend (:3000) and API (:8000) differ | `logger.ts` — use `NEXT_PUBLIC_API_URL` |
| 3 | Rate limiter could 429 client error log shipping | `rate_limit.py` — exempt `/api/client-logs` |
| 4 | Ollama showed "KEY REQUIRED" despite being reachable | Added `engine_ready` on settings endpoint; all consumers updated |

### Review verdict
**Ready to merge: Yes** — Phase 9 deliverables complete; critical bugs remediated.

### Remaining non-blocking items (not yet implemented)
- 60s TTL cache on provider reachability ping
- Admin log poll backoff on repeated auth failures
- Hardcoded hex colors in War Room error panel → design tokens

---

## Security Posture (Current)

| Control | Status |
|---------|--------|
| JWT required on `/api/*` | Enforced |
| Public endpoints | `GET /api/health`, `POST /api/auth/*`, `GET /api/shared/{token}`, `POST /api/client-logs` |
| Admin endpoints | `role=admin` required |
| Tenant isolation | `user_id` filtering on scenarios/runs |
| WebSocket auth | JWT via query param |
| Secrets in env | `JWT_SECRET`, `DB_USER`, `DB_PASSWORD`, `LLM_API_KEY` — never committed |
| HttpOnly cookies | Primary session storage |
| Rate limiting | Auth 20/min, API 300/min; Redis optional |
| CORS | Configurable via `CORS_ORIGINS` |

---

## Test & CI Summary

| Layer | Count | Command |
|-------|-------|---------|
| Backend pytest | **200** | `cd backend && uv run pytest tests/ -q` |
| Frontend Jest | **74** | `cd frontend && npm test -- --runInBand --forceExit` |
| TypeScript | Clean | `cd frontend && npm run typecheck` |
| Playwright E2E | Smoke + auth | CI job in GitHub Actions |
| Full stack verify | Script | `./scripts/verify-stack.sh` |

---

## Environment Variables (Required & Optional)

### Required (backend won't start without)
```env
JWT_SECRET=<generate with secrets.token_urlsafe(32)>
DB_USER=<postgres user>
DB_PASSWORD=<postgres password>
```

### Simulation engine
```env
LLM_PROVIDER=gemini          # or anthropic, openai, ollama
LLM_MODEL=gemini-2.0-flash
LLM_API_KEY=AIza...          # not needed for local Ollama
```

### Enrichment (enabled in docker-compose by default)
```env
ENABLE_EXTERNAL_ENRICHMENT=true
ENABLE_COUNTRY_METRICS_REFRESH=true
ENABLE_CONFLICT_CONTEXT=true
CONFLICT_CONTEXT_SOURCE=acled
```

### Production / ops
```env
ENVIRONMENT=production
CORS_ORIGINS=http://localhost:3000
REDIS_URL=redis://redis:6379   # optional, for multi-instance rate limits
SENTRY_DSN=                    # optional
NEXT_PUBLIC_API_URL=http://localhost:8000
NEXT_PUBLIC_WS_URL=ws://localhost:8000
```

---

## What's Complete vs. Not Started

### Done (P0–P4 from Implementation Tracker)
- Alembic single head, Docker smoke script, manual E2E docs
- Full-stack logging, Gemini provider, enrichment in compose
- Phase 2 API wiring, Phase 4 domain CRUD, admin reseed, equipment DB
- Lanchester math, Monte Carlo batch runs
- Global alert WS, live counters, push notifications, map animation
- GitHub Actions CI, Jest tests, HttpOnly cookies, Nginx TLS, Redis rate limits
- Fly.io workflow, bulk scenario admin, design tokens, help matrix, mobile nav
- Playwright E2E in CI

### Not started / pending user action
| Item | Notes |
|------|-------|
| Real LLM E2E validation | Code ready; user must set `LLM_API_KEY` and run War Room |
| Docker Compose runtime smoke | `scripts/docker-smoke.sh` — needs Docker Desktop + `.env` |
| User research (5 sessions) | `docs/USER_RESEARCH.md` template ready |
| Multi-user same scenario | Not started |
| SIPRI/IISS live refresh | Adapters exist; off by default |
| Wave 14+ (3D map, widgets) | Not started |

---

## Key File Reference

| Area | Path |
|------|------|
| Backend entry | `backend/app/main.py` |
| LLM adapter | `backend/app/services/llm_adapter.py` |
| Simulation WS | `backend/app/ws/simulation_ws.py` |
| Logging setup | `backend/app/logging_setup.py` |
| Settings / reachability | `backend/app/routers/settings.py` |
| Client logs | `backend/app/routers/client_logs.py` |
| Admin logs | `backend/app/routers/admin.py` |
| Enrichment scheduler | `backend/app/services/enrichment_scheduler.py` |
| War Room UI | `frontend/src/components/LiveSimulationWorkspace.tsx` |
| Client logger | `frontend/src/lib/logger.ts` |
| Auth | `frontend/src/lib/auth.ts`, `frontend/src/hooks/useAuth.ts` |
| Health page | `frontend/src/app/system/health/page.tsx` |
| LLM settings | `frontend/src/app/settings/llm/page.tsx` |

---

## Documentation Index

| Doc | Purpose |
|-----|---------|
| `docs/STATUS.md` | Living status, completed modules, known issues |
| `docs/IMPLEMENTATION_TRACKER.md` | P0–P5 checklist with test counts |
| `docs/HANDOFF.md` | Agent pickup document, auth model, env vars |
| `docs/LLM_SETUP.md` | LLM provider setup, enrichment, troubleshooting |
| `docs/DEPLOY.md` | Fly.io and production deployment |
| `docs/E2E_TEST_PLAN.md` | Manual E2E verification steps |
| `docs/ARCHITECTURE.md` | System architecture |
| `docs/API_DOCS.md` | API reference |
| `docs/USER_RESEARCH.md` | User research session template |
| `README.md` | Quick start, capability matrix |

---

## Git Branch State

| Branch | Status |
|--------|--------|
| `main` | **Current** — all Phase 8 + 9 + review fixes (`3408c81`) |
| `origin/main` | Synced with local `main` |
| `feature/phase-9-gemini-logging` | Exists on GitHub; work merged into `main` |
| `feature/phase-8-completion` | Exists on GitHub; work merged into `main` |
| Other feature branches | Historical (`phase-4`, `phase-6`, `phase-7`, `sdd-gap-closure`, etc.) |

---

## How to Verify Everything Works

```bash
# Clone / enter project
cd ~/Documents/Projects/KshetraNetra

# Copy env and set secrets
cp .env.example .env
# Edit: JWT_SECRET, DB_USER, DB_PASSWORD, LLM_API_KEY

# Start stack
docker compose up --build

# Backend tests
cd backend && uv run pytest tests/ -q

# Frontend tests + types
cd frontend && npm run typecheck && npm test -- --runInBand --forceExit

# Full verify script
./scripts/verify-stack.sh

# Manual E2E (with real LLM key)
# 1. Open http://localhost:3000/settings/llm — confirm ENGINE READY + green reachability dot
# 2. Open http://localhost:3000/war-room — enter scenario, confirm enrichment + simulation stream
# 3. Admin: http://localhost:3000/system/health — expand Live Log panel
```

---

## Commit History — Recent (Phase 8 → 9 → Review)

```
3408c81 fix(phase-9): address code-review findings for logging and engine readiness
489e188 docs: Phase 9 complete — Gemini, enrichment, full-stack logging
2816f59 feat(logging): collapsible live log tail on /system/health (admin only)
174543b feat(enrichment): enable World Bank + ACLED adapters in docker-compose
be571d2 feat(gemini): wire Gemini provider — env, settings page, LLM_SETUP docs
0a91334 feat(war-room): log state transitions; handle error WS events with error panel
ddf852c feat(logging): wire frontend logger into api, auth, layout, hooks
c54758c feat(logging): frontend structured logger with /api/client-logs shipping
6a425a3 feat(ws): emit structured error event on LLM failure; log WS lifecycle
1416996 feat(settings): provider reachability ping + Gemini recognition
1463448 feat(logging): structured LLM + enrichment logs; fix Gemini model resolution
31dd772 feat(logging): public /api/client-logs endpoint
c507fc2 feat(logging): ring buffer handler + admin logs/recent endpoint
baaf976 docs: update tracker and status for phase 8 completion
… (Phase 8 tasks: Lanchester, batch runs, alerts, cookies, nginx, Playwright, etc.)
```

---

*This report was auto-generated from git history, `docs/STATUS.md`, `docs/IMPLEMENTATION_TRACKER.md`, `docs/LLM_SETUP.md`, `docs/HANDOFF.md`, and the Phase 9 code review session on June 6, 2026.*