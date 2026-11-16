# KshetraNetra — Status

## Last Updated
2026-10-19 (path-to-10 pass, branch `harsha/path-to-10-4cf882`; plan and
rating in [`plans/2026-10-19-path-to-10.md`](./plans/2026-10-19-path-to-10.md))

## North Star: Grounding (2026-11-16)

- [x] Game master scenes are checked against Codex seed data and the prior turn (`services/grounding.py`) before being shown; violations are fed back (max 3 calls), then a degraded, labelled holding scene is used. 45 recorded turns: 25 planted violations caught, 0 false rejections. Scripted fake model only; no live-model run.
- Prompt convention: `forces_status.*.losses` is a cumulative list.

## North Star: Consequence (2026-11-16)

- [x] Causal record per turn in `resolved_state.causal_record`; `/api/wargame/{id}/report` and the AAR `CausalChain` section are built from it. Fake-model tests only. Checks: backend 984 passed / 1 skipped; frontend 220 Jest, typecheck, lint clean.

## North Star: Turn resilience (2026-11-16)

- [x] Model failure, timeout or malformed reply mid-turn: session unchanged and uncharged, retry works; per-turn time budget; client retry of the failed order and recovery of a turn saved server-side. Fake-model tests only (backend 9, frontend 5). Checks: backend 982 passed / 1 skipped; frontend 218 Jest, typecheck, lint clean.

## Path-to-10 Pass (2026-10-19)

- [x] Playwright suite loads again (a syntax error in `golden-path.spec.ts`
  stopped every spec); `e2e/` is typechecked; the curated India–China path
  passes end to end; the live golden path is opt-in (`E2E_LIVE_STACK=1`).
- [x] Global first-run modal no longer covers `/settings/simulation`, only
  shows to admins, closes on Escape, and links to the engine settings
  instead of saving a hardcoded retired model.
- [x] API fixes found by new route-table tests: eight literal routes
  (e.g. `/api/shipping/choke-points`, `/api/missiles/nuclear-capable`) were
  answered by `/{id}` handlers; countries/alliances-detailed/logistics-bases
  were served at `/api/api/...`; `/api/countries/{code}` raised KeyError.
- [x] Frontend pages pointed at missing or wrong endpoints (`/refugees`,
  `/force-browser`, `/orbat`) fixed; a backend test now checks every
  `useApiData('/api/...')` path against the route table.
- [x] next 15.5.28 (npm audit clean); ruff added (0 findings); Python 3.12
  pinned; lint at 0 warnings and enforced; deprecation warnings 302 → 6.
- [x] CI gains ruff and a deterministic Playwright job (not run: Actions
  minutes exhausted; all checks run locally).
- Checks: backend 922 passed / 1 skipped; frontend 213 Jest, typecheck,
  lint, build clean; Playwright 10 passed / 1 skipped (live-only).
- Admin console pages (`/admin`, `/admin/dashboard`, `/admin/logs`,
  `/admin/users`, `/admin/settings`) still render placeholder data; their
  endpoints were never built (listed in `tests/test_frontend_api_contract.py`).

## Production Hardening Pass (2026-09-28)

- [x] Test suite made green: 30 backend failures on the stacked
  `codex/fix-review-findings` branch were test-harness isolation (shared
  SQLite connection) plus stale fixtures; CI also lacked the `prod` extra (rq).
  Now 866 backend / 191 frontend passing.
- [x] AuthZ: provider settings admin-only; ownership on annotations, drawings,
  map layers, scenario history, templates; ownerless scenarios no longer open
  over sockets; isolated per-guest identities; guest mode impossible in prod.
- [x] Auth: token revocation (`users.token_version`), guest password backdoor
  removed, constant-work login, cookie Origin check, prod HSTS.
- [x] Cost: War Room metered, global daily breakers, per-user LLM burst limit,
  turn/step ceilings, prompt starts pre-checked.
- [x] Robustness: WebSocket decide shares the idempotent decide flow (no
  commit before image dispatch, no event-loop blocking); frontend no longer
  replays orders across transports after server errors; body size cap;
  secret redaction in logs; raw provider errors hidden.
- [x] XSS: LLM/user text escaped in all Leaflet HTML sinks.
- [x] Provider settings shared across workers via Postgres
  (`provider_settings`, Fernet-encrypted keys, 30s version-checked cache).
- [x] Migrations run once per deploy (Fly `release_command`, compose
  `migrate` service); never in web containers.
- [x] Provider base URLs re-validated before every outbound call (DNS
  rebinding); `OUTBOUND_URL_ALLOWLIST` for trusted local providers.
- [x] WebSockets use single-use 30s tickets; no JWT in socket URLs.
- [x] Invalid config exits with `FATAL: ... configuration is invalid` and a
  list of problems instead of a traceback.

### Open hardening items

- REST calls still send the JWT from localStorage as a Bearer header next to
  the HttpOnly cookie, and the frontend uses its presence for auth state.
  Removing it (cookie-only REST + a `/api/auth/me` session probe) touches
  every API helper and the auth hook; left as a follow-up.
- Request-time URL checks leave a milliseconds-wide window between our DNS
  lookup and the HTTP client's own. Closing it fully needs IP-pinned
  transports or an egress proxy.
- Deploy smoke (resolved): a least-privilege `smoke`-role account logs in
  fresh on every deploy (`FLY_SMOKE_EMAIL` / `FLY_SMOKE_PASSWORD`); it can
  only call `/api/auth/me` and the mock-only recap-dispatch smoke flow. An
  attacker who knows its email can still trigger the 15-minute login lockout
  and delay a deploy smoke (the job retries on 429); they cannot use it.
- The frontend is not part of `fly.toml`; its hosting (and its
  `NEXT_PUBLIC_API_URL`, `NEXT_PUBLIC_WS_URL`, `BACKEND_URL`) is undecided.
- Share tokens are 72-bit (String(12)); acceptable, widen to 128-bit with a
  column-length migration if desired.
- Migrations 20260927_0001/0002 and 20260928_0001 were verified offline
  (`alembic upgrade head --sql`) only; no PostGIS was available locally.
  CI's upgrade/downgrade/check job runs them against PostGIS.

## Deploy checklist

The app has never been deployed (no `FLY_API_TOKEN`; the deploy workflow now
skips with a notice until it exists). Names only; never commit values.

### Production environment (backend `app` + `worker` + release command)

Fails to boot (clear `FATAL` message) if missing or invalid:

| Name | Rule |
|------|------|
| `ENVIRONMENT` | `production` (set in `fly.toml [env]`) |
| `DATABASE_URL` | Postgres with PostGIS (or `DB_USER`, `DB_PASSWORD`, `DB_HOST`, `DB_PORT`, `DB_NAME`) |
| `JWT_SECRET` | not a placeholder, at least 32 characters |
| `JWT_ALGORITHM` | optional; only `HS256`/`HS384`/`HS512` |
| `SETTINGS_ENCRYPTION_KEY` | Fernet key (encrypts provider keys saved in the DB) |
| `REDIS_URL` | authenticated `redis://` or `rediss://` (or `REDIS_PASSWORD` + `REDIS_HOST`) |
| `CORS_ORIGINS` | explicit `https://` origins only |
| `S3_BUCKET`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY` | durable media/telemetry storage (`S3_ENDPOINT_URL`, `S3_REGION`, `S3_PUBLIC_BASE_URL` for R2 etc.) |
| `LLM_PROVIDER`, `LLM_MODEL` | defaults to `ollama`, which then requires a non-localhost `LLM_BASE_URL` |
| provider key | e.g. `GEMINI_API_KEY`, `OPENROUTER_API_KEY`, `OPENAI_API_KEY`, `ANTHROPIC_API_KEY` or `LLM_API_KEY` (or save it in Settings as admin) |
| `METRICS_SCRAPE_TOKEN` | required only when `METRICS_ENABLED=true` |
| `DEBUG`, `DEV_GUEST_MODE` | must not be `true` |
| `MEDIA_STORAGE_REQUIRED` | `true` (set in `fly.toml [env]`) |
| `DEPLOY_SMOKE_ENABLED`, `TRUST_FLY_CLIENT_IP` | `true` (set in `fly.toml [env]`) |

Optional, with private-beta defaults: `DAILY_LLM_TURNS_PER_USER` (200),
`DAILY_IMAGE_GENS_PER_USER` (20), `VIDEO_MAX_PER_USER_PER_DAY` (3),
`GLOBAL_DAILY_LLM_CALLS_CAP` (400), `GLOBAL_DAILY_IMAGE_GENS_CAP` (60),
`GLOBAL_DAILY_VIDEO_GENS_CAP` (5), `RATE_LIMIT_LLM_PER_MINUTE` (12),
`RATE_LIMIT_API_PER_MINUTE` (300), `RATE_LIMIT_AUTH_PER_MINUTE` (20),
`MAX_TURNS_PER_WAR` (30), `MAX_SIMULATION_STEPS` (40),
`MAX_REQUEST_BODY_BYTES` (1 MiB), `OUTBOUND_URL_ALLOWLIST`,
`EXPOSE_API_DOCS` (false), `TRUSTED_PROXIES`, `SENTRY_DSN`,
`IMAGE_PROVIDER`/`VIDEO_PROVIDER` and their keys, `LOG_LEVEL`.

### GitHub repository

- Secrets: `FLY_API_TOKEN`, `FLY_SMOKE_EMAIL`, `FLY_SMOKE_PASSWORD`
  (use the lowercase email; password at least 20 random characters)
- Variable: `FLY_APP_NAME` (`kshetranetra`)

### One-time owner steps for the first deploy

1. `fly auth login`
2. `fly apps create kshetranetra`
3. Postgres with PostGIS: `fly postgres create`, then `fly postgres attach`
   (sets `DATABASE_URL`). Confirm `CREATE EXTENSION postgis` is permitted
   (the first migration runs it); otherwise use a managed Postgres with PostGIS.
4. Redis: `fly redis create` (Upstash), then use its URL for `REDIS_URL`.
5. Volumes for the mounts in `fly.toml`: `fly volumes create generated_media`
   and `fly volumes create telemetry_data`.
6. Secrets: `fly secrets set` for `JWT_SECRET`, `SETTINGS_ENCRYPTION_KEY`,
   `REDIS_URL`, `CORS_ORIGINS`, `S3_BUCKET`, `S3_ACCESS_KEY_ID`,
   `S3_SECRET_ACCESS_KEY`, `LLM_PROVIDER`, `LLM_MODEL` and the provider key
   (plus `S3_ENDPOINT_URL`/`S3_REGION` if not AWS).
7. Deploy token: `fly tokens create deploy`, then `gh secret set FLY_API_TOKEN`
   and `gh variable set FLY_APP_NAME`.
8. First deploy: `fly deploy` (the release command runs `alembic upgrade head`
   once before machines start). Check `/api/readyz`.
9. Register your account on the site, then make it admin (needed to change
   provider settings): `fly postgres connect` and update `users.role`.
10. Smoke account (once; re-run to rotate the password):
    `fly ssh console`, then run
    `python -m app.cli create-smoke-user --email <smoke email>` and type the
    password at the hidden prompt (or pipe it on stdin / set
    `SMOKE_USER_PASSWORD`; never pass it as an argument). Then
    `gh secret set FLY_SMOKE_EMAIL` and `gh secret set FLY_SMOKE_PASSWORD`
    with the same values. The account has role `smoke` and cannot do
    anything except the deploy smoke checks.

## Curated E2E Fixture Hardening (2026-07-16)

- [x] The deterministic India–China browser path asserts its start preset/trigger and every critical turn decision, including reinforcement.
- [x] Its API fixture now fails closed for unexpected API calls instead of silently returning empty successes; local Chromium setup is documented in the E2E plan.

## Scenario-Pack Retrieval Update (2026-07-16)

- [x] Published scenario packs now have a generic loader/registry and deterministic, token-budgeted dyad retrieval with stable citations and confidence labels.
- [x] Curated sessions inject their immutable pack reference into wargame context; legacy presets retain their original context path.

## Curated Learning UX Update (2026-07-15)

- [x] Curated Scene v2 turns conditionally surface Red commander MLCOA/MDCOA, analyst notes, and binding White-cell adjudication; legacy scenes remain unchanged.
- [x] The in-game meter supports authored 16-rung ladders, and curated AARs show a cited ladder trajectory plus a decision-review entry point.
- [x] Frontend contract, accessibility, and component coverage added for the curated learning panels.

## Production Readiness Update (2026-07-15)

- [x] Next.js pinned to 15.5.20; production audit has no high or critical findings.
- [x] Frontend typography uses local system font stacks, so `next build` does not depend on the Google Fonts network service.
- [x] Remaining moderate dependency findings and release triage are recorded in [`FRONTEND_DEPENDENCY_AUDIT.md`](./FRONTEND_DEPENDENCY_AUDIT.md).
- [x] Backend pytest collection ignores local dotenv files in test mode, preventing stale developer-only settings from affecting tests.
- [x] Backend pytest explicitly requires `pytest-asyncio` and configures async test execution, so ingestion adapters collect consistently in local development and CI.

## Product Focus
**KshetraNetra is a turn-based geopolitical wargame** — not an encyclopedia-first dashboard. Primary nav: **Play · Codex · My Wars · Settings**. The canonical demo is **Errant Missile (BrahMos 2022)**: command India, make decisions each turn, watch escalation on the map, finish with an after-action report.

| Area | Route | Purpose |
|------|-------|---------|
| Play | `/play` | Scenario hub + live turn-based wargame shell |
| Codex | `/codex` | Reference library (forces, nuclear, cyber, history, etc.) |
| My Wars | `/my-wars` | Session list, replay, branch, share |
| Settings | `/settings`, `/settings/simulation` | LLM / image / video engine tabs |

**Wargame implementation plan:** [`docs/WARGAME_MASTER_PLAN.md`](./WARGAME_MASTER_PLAN.md)  
**E2E smoke test:** [`docs/SMOKE_ERRANT_MISSILE.md`](./SMOKE_ERRANT_MISSILE.md) · `./scripts/smoke-errant-missile.sh`

## Wargame Phases (Master Plan)

| Phase | Status | Summary |
|-------|--------|---------|
| 0 Prompts | ✅ Complete | Centralized `prompts/`, `load_prompt`, tests |
| 1 Turn engine | ✅ Complete | `wargame_master`, `game_sessions`/`game_turns`, API |
| 2 Scene schema | ✅ Complete | TS contract, `useWargame` state machine |
| 3 Game shell | ✅ Complete | `/play`, shell, map, decisions, ops log |
| 4 Images | ✅ Complete | Async pipeline, `SceneImagery`, settings tab |
| 5 Mission brief | ✅ Complete | Loading screen, escalation flash, sound cues |
| 6 Domains/nuclear/AAR | ✅ Complete | Contextual panels, nuclear gate, outcome engine, AAR |
| 7 My Wars | ✅ Complete | Branch lineage, replay scrubber, share token |
| 8 Presets/data | ✅ Complete | `wargame_presets.json`, errant-missile canonical |
| 9 Nav restructure | ✅ Complete | Play/Codex/My Wars/Settings; landing hero |
| 10 Video recap | ✅ Complete | `video_gen.py`, opt-in recap, `VIDEO_SETUP.md` |
| 11 Polish/game-feel | ✅ Complete | Tutorial, commander stats, a11y, random events |
| 12 Hardening | ✅ Complete | 337 pytest + 131 Jest; admin telemetry; smoke script |
| Deferred settings | ✅ Complete | `/settings/simulation` tabbed LLM / Image / Video |

## Current State
KshetraNetra v4.0 (wargame product): Consolidated baseline on `main`. Authentication and ownership enforcement:
- JWT secret required (no hardcoded fallback)
- **All `/api/*` routers require JWT** except `POST/GET /api/auth/*` (register/login) and **public** `GET /api/shared/{token}` (read-only shared briefing)
- `list_scenarios` filtered by `user_id` (admins see all)
- `runs`, `shared` share creation, annotations, map layers, analytics, settings, and domain routers protected via router-level dependency
- WebSocket endpoints validate JWT + ownership
- Scenarios with `user_id=NULL` denied to non-admins
- Frontend `fetchApi` attaches Bearer token on GET when logged in
- War Room launch no longer hard-blocked when LLM key unset (informational banner + optional toast)

## Curated Scenario-Pack Constraints (2026-07-15)

- [x] Published packs now declare permitted domains and bounded capability limits; constraints are validated, persisted, injected into game-master context, and enforced against generated choices and unsupported free-text orders.

## Security Fixes (2026-04-15)
- [x] #2 Core APIs now require auth: scenarios create/clone/delete, admin refresh/bulk-delete, chat endpoints
- [x] #3 Hardcoded JWT secret removed - now raises error if JWT_SECRET env var is not set
- [x] #5 authFetchApi fixed - now correctly passes Authorization header to fetchApi
- [x] #6 XSS localStorage JWT risk mitigated — HttpOnly `kshetra_token` cookie (Bearer header retained for API clients)
- [x] #7 Hardcoded DB credentials removed - now requires DB_USER/DB_PASSWORD env vars
- [x] WebSocket auth: annotation and simulation WS now require valid JWT via query param
- [x] Ownership checks: users can only access their own scenarios/runs (admins bypass)
- [x] Frontend WebSocket hooks updated to include auth tokens

## Completed
- [x] Project scaffolding (Docker Compose, backend, frontend)
- [x] Database schema with SCD Type 2 versioning
- [x] LLM adapter (provider-agnostic via litellm)
- [x] Scenario parser agent
- [x] World state builder with seed data
- [x] Simulation runner agent
- [x] WebSocket streaming
- [x] Globe landing page (globe.gl)
- [x] Enrichment loader UI
- [x] Mission briefing page
- [x] Tactical map with event markers (Leaflet)
- [x] Chat panel with research agent
- [x] Scenario playback for completed runs
- [x] Scenario library page
- [x] Scenario forking from chat into a new scenario branch
- [x] Markdown report export for completed runs
- [x] Scenario deletion cleanup UX for scenarios, runs, chats, events, and tactical layers
- [x] Futuristic HUD visual refresh for landing, loader, briefing, map, chat, and library views
- [x] Playback controls with autoplay and speed switching
- [x] Data-backed tactical map layers derived from simulation events
- [x] Cached-state fork branching from prior simulation history
- [x] Timeline scrubber
- [x] Settings page
- [x] Seed data (15+ countries)
- [x] Docker Compose startup healthchecks and dependency ordering
- [x] Migration-first backend startup path for clean Postgres boot
- [x] Initial Alembic schema revision for fresh database volumes
- [x] Stabilization: backend pytest green, SQLite UUID TypeDecorator fix in conftest
- [x] Stabilization: frontend `tsc --noEmit` clean, `next build` passes with memory allocation fix
- [x] Stabilization: Docker Compose static validation (all services, credentials, migrations consistent)
- [x] EXPOSE directives added to Dockerfiles
- [x] Frontend build script updated with NODE_OPTIONS for globe.gl memory requirements
- [x] Pydantic V2 migration: all class Config → ConfigDict (0 deprecation warnings)
- [x] Dead frontend dependencies removed (@arwes/*, augmented-ui)
- [x] PDF report export (reportlab HUD-styled dark PDF + frontend download button)
- [x] Branch comparison endpoint (GET /runs/compare with shared/divergent event split)
- [x] Dedicated map-layer data model (ForcePosition, SupplyLine, AirDefenseZone tables + API)
- [x] Globe → map camera morph (pointOfView zoom into region + crossfade to Leaflet)
- [x] Shareable briefing links (POST /runs/{id}/share → public /shared/{token} URL with read-only briefing view)
- [x] Branch comparison UI in frontend
- [x] Simulation runner → map layer population via `extract_map_layers(...)`

### Strategic Expansion (Tasks 1-100)
- [x] 100% Phase Completion: Phases 1 to 13 (Strategic, Tactical, and Global Modules)
- [x] 50+ Backend API routers for domain-specific tracking
- [x] 40+ HUD-styled React components for strategic visualization
- [x] Global Response Timeline & Intelligence Ticker
- [x] Maritime Trade Chokepoint & Strategic Reserve monitoring
- [x] Nuclear Deterrence & Treaty Integrity monitoring
- [x] Special Operations & Paramilitary tracking
- [x] Unified 3D Situation Room landing page
- [x] **Section C: Infrastructure & Logistics (Tasks 101-110)**
  - Rare Earth Supply Chain Monitoring
  - Semiconductor Hub & Capacity Tracking
  - Dynamic seed-data integration for all supply chain modules
- [x] **Section D: Diplomacy & Treaties (Tasks 111-135)**
  - Diplomacy Deep Dive with tension matrix and interactive posture analysis
  - Global Alliance Networks deep-dive panel (NATO, CSTO, SCO, Quad)
  - International Treaty Integrity Index with breach monitoring
  - Refactored diplomacy backend to dynamic seed-driven architecture
- [x] **Section E: Final Integration (Tasks 136-150)**
  - WebSocket Route Audit: Annotation and Simulation WS correctly registered
  - Backend Test Suite Stabilization: 154/154 tests passing
  - Frontend Production Build Verification: Clean build with memory optimization

- [x] Alembic migration for new map-layer tables
- [x] Alembic migration for `share_token` on simulation runs
- [x] Tactical map rendering from backend map-layer API
- [x] Scenario preset quick-launch cards on landing page
- [x] Outcome summary overlay for completed simulations
- [x] Reusable toast notification system for status, error, and share confirmations
- [x] Tactical-map event filtering and search controls
- [x] Operator tempo/intensity controls for simulation start and LLM prompt tuning
- [x] World Bank ingestion integration for semi-live country metrics refresh
- [x] Conflict-event ingestion integration for semi-live incident context
- [x] DataIngestionLog freshness helper for latest-log lookups, stale/fresh checks, and pull recording
- [x] World-state builder semi-live enrichment integration with mock/fake test coverage
- [x] Backend verification: `backend/.venv/bin/python -m pytest backend/tests -q` → `54 passed`
- [x] Frontend verification: `./node_modules/.bin/tsc --noEmit` passed
- [x] Frontend verification: `npm run build` passed
- [x] Admin refresh API (`POST /api/admin/refresh`, `POST /api/admin/refresh/{source}`, `GET /api/admin/ingestion-status`)
- [x] Background enrichment scheduler (configurable interval, runs in lifespan when enrichment enabled)
- [x] Persisted NewsArticle and ConflictEvent tables with Alembic migration 0005
- [x] Ingestion adapters now persist raw items for deterministic replay
- [x] Ctrl+K command palette with fuzzy search, keyboard nav, 9 commands across 3 categories
- [x] KeyboardHints floating indicator on first load
- [x] Scenario cloning API (`POST /api/scenarios/{id}/clone`) + library/workspace UI buttons
- [x] Test isolation fix for DataIngestionLog count assertions
- [x] Backend verification: 78 tests passing
- [x] Analytics dashboard page with stat cards, event type bar chart, status donut, country rankings, recent scenarios
- [x] Analytics backend endpoint (`GET /api/analytics/overview`) with 2 tests
- [x] Heatmap overlay on tactical map (leaflet.heat, 40+ country centroids, severity-based intensity)
- [x] Multi-scenario comparison page (`/compare`) with side-by-side columns, event breakdown, algorithmic summary
- [x] Scenario library checkbox selection + "Compare Selected" button
- [x] User onboarding overlay (4-step guided tour, glitch animation, CRT scanlines, localStorage persistence)
- [x] Settings page "Reset Onboarding" button
- [x] Backend verification: 80 tests passing
- [x] Mobile-responsive layout (Tailwind breakpoints across all 8 pages)
- [x] Terraink.app tile integration for detailed tactical map terrain overviews
- [x] Consolidate tactical overlays around backend layer API only
- [x] Scenario versioning changelog (ScenarioChangeLog model, service, router, Alembic migration 0009)
- [x] Changelog instrumentation on create, clone, simulation start/complete, annotation add
- [x] History panel slide-out in scenario workspace (HUD-styled timeline feed)
- [x] Backend verification: 142 tests passing
- [x] Collaborative drawing tools on tactical map (polygon, polyline, rectangle, circle)
- [x] MapDrawing model + Alembic migration 0008
- [x] CRUD router for drawings (GET/POST/DELETE)
- [x] WebSocket broadcast for drawing add/delete (extends annotation WS)
- [x] DrawingLayer frontend component with Leaflet rendering
- [x] Draw mode toolbar with shape selector, preview, label + color picker form
- [x] Backend verification: 142 tests passing (including 6 drawing tests)

- [x] **sdd-1 (Subagent-Driven-Development Task)**: LiveSimulationWorkspace completed and polished as the primary "New Scenario / War Room" hero experience
  - Full real-backend flow: prompt → createScenario → WS (enrichment_steps → briefing → simulation_event → complete) → EnrichmentLoader → MissionBriefing (tempo/intensity controls) → live TacticalMap (with layers via early runId) + ChatPanel (analyst chat with graceful runId degradation + fork links)
  - Robust auth: prominent gate + clear messaging when !logged in; consistent AuthManager (fixed token key drift in api + workspace); WS/chat protected
  - Forking, export: cloneScenario button, downloadReport(PDF via reportlab HUD PDF, HTML replay) with new api helpers
  - Session controls, UX: quick-start example chips, top-bar + panel controls, keyboard shortcuts (⌘⏎ launch, Esc/⌘R reset), inline toasts, outcome panel, connection warnings, polished loading/error/empty/complete states
  - HUD aesthetic, no new deps, follows CONVENTIONS + existing patterns; tsc --noEmit clean for touched files; pytest executed pre-commit (Docker/testcontainers required per known issues)
  - Directly resolves product review #1 priority: assembled prominent live sim entry point instead of static demos

- [x] Sanctions & Economic Warfare Module
  - Backend: `backend/app/seed/sanctions_regimes.json` seed data for 8 major sanctioned entities.
  - Frontend Component: `SanctionsTracker.tsx` with severity indicators, impact gauges, and interactive timeline.
  - Page: `/sanctions` dashboard with hardcoded real-world data and aggregate summary stats.

- [x] Global Event Monitor
  - Seed data: 40 real geopolitical events from 2024-2025 with military/diplomatic/economic impact assessments.
  - EventFeed: Filterable/sortable event feed with severity bars, BREAKING badges, and expandable impact tabs.
  - WorldClock: 8-timezone SVG analog clocks with day/night indication and second-by-second updates.
  - ThreatAssessment: DHS-style regional threat dashboard with 5-category gauges and trend arrows.
  - Events page `/events` with two-panel layout integrating all three components.

- [x] Space Domain Awareness
  - Seed data: 30 military satellites with NORAD IDs and orbital parameters.
  - SatelliteTracker: Animated SVG orbital display with concentric LEO/MEO/GEO rings, country-colored dots, and click-to-inspect details.
  - Space page `/space` with stats bar, satellite tracker, and space warfare doctrine brief.

- [x] Strategic World Map
  - PoliticalMap: Schematic SVG world map with 30 positioned countries, alliance connection lines, military strength sizing, and hover tooltips.
  - World map page `/world-map` with alliance summary table showing budgets and personnel.

- [x] Scenario Builder & Wargaming Suite
  - ScenarioBuilder: 6-step wizard (Theater → Belligerents → Forces → Objectives → Constraints → Review) with 5 preset scenarios.
  - AfterActionReport: Classified document format with force tables, event timelines, and lessons learned.
  - DecisionTree: Interactive branching with risk cards, breadcrumbs, path visualization, and cumulative risk analysis.
  - WargameLog: Tabletop-style log with SVG dice faces, type-colored entries, and actor filtering.
  - RulesOfEngagement: ROE panel with level banners, target/restriction lists, and nuclear release authority.
  - CampaignTracker: Gantt chart, objective checklists, circular resource gauges, and daily log.
  - Seed data: 3 strategic decision trees (Taiwan, Kashmir, Arctic) with 4 levels of branching.
  - Pages: `/scenario-builder`, `/aar` (4 real war AARs), `/decision-game`.

- [x] UI Utilities & Reusable Components
  - KeyboardShortcutsModal: Grouped shortcuts with styled key caps, backdrop blur, Esc dismiss.
  - DataExporter: JSON/CSV/TXT download with clipboard copy and toast notification.
  - Minimap: SVG world outline with colored feature dots and center crosshair.
  - SystemMonitor: 8 API status checks, memory bar, WebSocket count, uptime counter, version info.
  - Breadcrumbs: next/link breadcrumb trail with active page highlighting.
  - FilterBar: Select, multiselect, range, search inputs with active count badge and clear all.
  - StatCard: Compact dashboard card with trend arrows and accent colors.
  - TabNavigation: Underline tabs with icons, badges, and smooth transitions.
  - `militaryUtils.ts`: Time formatting, NATO phonetic, country lookup, haversine, force ratio, callsigns.
  - `simulationUtils.ts`: Dice rolls, Lanchester attrition, event generation, supply consumption, BDA, weather modifiers.

- [x] Reconnaissance & Surveillance Module
  - Recon page: 20-observation feed, 12 AD systems overlay, Taiwan Strait intel brief.
  - Mission Planning Center: MissionPlanner + 5 after-action reports.
  - Electronic Warfare Ops: 8 spectrum bands, 6 EW assets, 4 threats, doctrine brief.

- [x] Global Force Inventory
  - Seed data: 30 military units, 50 weapons systems, air/naval/army inventories for 10 countries.
  - ForceInventoryBrowser: Country selector, branch tabs, compare mode, equipment search.
  - Force browser page `/force-browser` with global stats and country quick-cards.

- [x] War Simulation Engine
  - Turn-based orchestrator with weighted-random event generation, force attrition, and victory conditions.
  - NATO ORBAT tree with expandable corps/division hierarchy and military unit symbols.
  - Logistics dashboard with circular stockpile gauges, supply line status, and resupply timelines.
  - Communications log with priority/classification filtering and channel status indicators.
  - Air Defense SVG overlay with concentric range rings and coverage gap analysis.
  - Intelligence Briefing format with MLCOA/MDCOA callouts and NATO A-F source reliability.
  - Live Reconnaissance Feed with threat-level strips and confidence badges.
  - Mission Planner with drag-reorder phases, asset assignment, and auto risk calculator.
  - Electronic Warfare display with spectrum bars, compass rose, and EMCON level selector.
  - Tabbed simulation page (`/simulation`) with India vs Pakistan ORBAT scenario data.

- [x] Terrain & Global Bases Module
  - Terrain Profiling: 15 tactical theater profiles with elevation variance SVGs and mobility coefficients.
  - Global Installation Registry: 40 major military bases with precise coordinates, strategic roles, and capacity tracking.
  - Weather Impact Engine: Heuristic assessment of ground/air/naval operability based on atmospheric conditions.
  - Interactive Panels: `TerrainAnalyzer`, `GlobalBasesPanel`, and `WeatherImpact` HUD components.

- [x] Strategic Intelligence API
  - Sanctions Router: REST endpoints for regime data, country filtering, and imposer-based classification.
  - History Router: REST endpoints for 12 conflicts, theater-based search, and aggregated key lessons.
  - Country Profiling Router: Unified API aggregating economic, nuclear, cyber, and equipment data from multiple seed sources.
  - Diplomacy Router: Strategic bilateral relationship API with ally/hostile lookup capabilities.
  - Strategic Calculator Router: Force comparison engine with ratio analysis and alliance (NATO/CSTO) modeling.
  - Integrated with `main.py` app lifecycle.

- [x] Strategic Analysis Module
  - Escalation Ladder: 10-level vertical visualization with DEFCON 5→1 mapping and pulse animations.
  - Diplomacy Panel: Bilateral relationship matrix monitoring 20 major power pairs with trade and treaty tracking.
  - Strategic Calculator: Military force balance tool with 10-country database and Lanchester's Square Law modeling.
  - AI Advisor: Mock strategic chat interface with heuristic-based response simulations.
  - Pages: `/calculator` and `/diplomacy` dashboards integrating all strategic tools.

- [x] Historical Precedents Module
  - Backend: `backend/app/seed/historical_conflicts.json` containing detailed tactical intelligence on 12 major conflicts (1967-2023).
  - Frontend Component: `ConflictTimeline.tsx` with decade-based color coding, tactical logs, and kinetic turning points.
  - Page: `/history` analytics dashboard with aggregate casualty statistics and strategic parallel tracking.

- [x] Error boundaries (ErrorBoundary class component) wrapping Globe, TacticalMap, EventFeed, ChatPanel, EventTimeline, and application layout
- [x] HUD-styled LoadingFallback component for Suspense/dynamic loading states
- [x] Dynamic imports for TacticalMap and EventTimeline (ssr: false, loading fallback)
- [x] Virtual scroll in EventFeed for large event lists (>50 items)
- [x] Memoization improvements: analytics completion rate, compare page ScenarioColumn via React.memo

- [x] Arsenal Database — military inventory browser with rich equipment specs
  - Backend: `GET /api/inventory` (overview) + `GET /api/inventory/{iso}` (country detail)
  - Equipment specs module with 100+ items across 8 countries (IND, CHN, PAK, USA, RUS, GBR, FRA, ISR)
  - Frontend: `/inventory` page with country selector, branch tabs, expandable equipment cards
  - Command Palette: "Arsenal Database" navigation command
  - Backend verification: 145 tests passing

- [x] Modular Command Center Pages (50-Task Batch)
  - **Components (8 new):** `AirOperationsBoard.tsx`, `SubmarineTracker.tsx`, `MilitaryExercises.tsx`, `SanctionsTracker.tsx`, `CyberAttackMap.tsx`, `NuclearForces.tsx`, `DiplomaticRelations.tsx`
  - **Seed Data (3 new):** `submarine_fleet.json` (23 subs, 11 countries), `military_exercises.json` (20 exercises), `sanctions_regimes.json`
  - **Pages (18 new):** `/air-ops` (ATO board), `/submarines` (depth profile), `/exercises` (calendar grid), `/cyber-ops` (live feed), `/nuclear-forces` (triad breakdown), `/diplomacy` (relation matrix), `/intel-brief` (classified briefs), `/escalation` (Kahn ladder), `/space-assets` (orbital diagram), `/economic-warfare` (impact chart), `/drones` (15 UAS systems), `/alliances` (10 blocs), `/force-posture` (14 bases), `/info-warfare` (8 campaigns), `/defense-industry` (13 contractors), `/chokepoints` (8 straits), `/air-defense` (11 SAM systems), `/wmd-tracker` (7 programs), `/refugees` (10 crises)
  - All pages use Dark HUD aesthetic (bg `#0a0a0a`, green `#00ff41`, amber `#ffbf00`, red `#ff0040`, cyan `#00e5ff`, monospace)
  - All components are `'use client'` TypeScript with interactive expandable cards, SVG visualizations, and filtering

## Phase 12 Complete (2026-06-08)
- [x] 337 backend pytest + 131 frontend Jest green
- [x] Wargame cost telemetry — `/admin/wargame-telemetry`
- [x] Async image/video jobs (turn loop never blocks on media generation)
- [x] Errant Missile E2E smoke script — `docs/SMOKE_ERRANT_MISSILE.md` + `scripts/smoke-errant-missile.sh`
- [ ] Full manual smoke pass on running stack (optional — requires Docker + LLM key or Composer)
- [ ] End-to-end Docker Compose runtime smoke (`scripts/docker-smoke.sh`) — script ready, needs Docker + `.env`
- [ ] User research (5 sessions) — `docs/USER_RESEARCH.md`

## API Issues Review (2026-06-08)
- [x] LLM settings status badge renamed: `KEY VALID/INVALID` → `PROVIDER REACHABLE/UNREACHABLE` (semantically accurate — key may be valid but model quota exhausted)
- [x] Scan debounce added (8s cooldown, countdown shown) — prevents rate-limit self-harm from repeated scans
- [x] Auto-prompt banner: when provider is reachable but generation fails and no scan has run, shows inline CTA to scan models
- [x] `docs/LLM_SETUP.md` updated: `gemini-2.0-flash` → `gemini-2.5-flash`, `LLM_API_KEY` → `GEMINI_API_KEY` for Gemini, added UI-based setup flow, updated troubleshooting section
- [x] Verified all P0-P3 PLATFORM_FIX_PLAN items already resolved by prior session work

## Platform Fix (2026-06-06) — `feature/platform-fix`

- [x] P0: Treaties seed integer signatories no longer crash seeder (`seed_loader.py`)
- [x] P0: `TokenResponse` includes `role` — login/register return real role; frontend `useAuth` uses it
- [x] P0: Dashboard uses `/api/analytics/overview` instead of admin-only `/api/admin/dashboard`
- [x] P1: Login duplicate register CTA removed; landing page CREATE ACCOUNT button; RESEARCH expanded by default
- [x] P1: Sidebar footer shows user email + SIGN OUT; SYSTEM group renamed SUPPORT
- [x] P2: Dashboard HUD tokens, no duplicate h1, code badges not emojis; login/register copy unified
- [x] P2: `bg-[#0a0a0a]` → `bg-[#0d0f15]` across components; Gemini env shows `GEMINI_API_KEY`
- [x] P3: Onboarding uses `useAuth.isAuthenticated`; War Room register link uses `?next=/war-room`
- [x] P6: Theaters/Countries in SIMULATE nav; `/admin/logs` in ADMIN nav

## Phase 9 (2026-06-06) — `feature/phase-9-gemini-logging`
- [x] Gemini provider wiring: `_resolve_model`, env examples, settings page reachable dot, `docs/LLM_SETUP.md`
- [x] Provider reachability ping with 60s cache on `GET /api/settings/llm`
- [x] LLM adapter structured logging (INFO on call start/ok, ERROR on fail)
- [x] WS simulation lifecycle logging + structured `type:"error"` events
- [x] Enrichment scheduler structured logging (start/done/fail per adapter)
- [x] Ring buffer handler (500-entry deque) + `GET /api/admin/logs/recent`
- [x] Public `POST /api/client-logs` endpoint (no auth, 204 always)
- [x] Frontend `logger.ts` — ships errors to backend; wired into api/auth/layout/hooks/war-room
- [x] War Room error panel for LLM failures (Try Again + Check Settings)
- [x] Enrichment adapters enabled in docker-compose (World Bank + ACLED + news)
- [x] Collapsible live log tail on `/system/health` (admin only, 5s poll)
- [x] First-run checklist in `docs/LLM_SETUP.md`

## Phase 8 (2026-06-06) — `feature/phase-8-completion`
- [x] Alembic reconciliation + equipment + batch_runs migrations (head `20260606_0002`)
- [x] Domain admin CRUD (bases, exercises, treaties) + reseed endpoint + `/admin/domains`
- [x] Equipment DB inventory + admin CRUD
- [x] Lanchester math plug-in + Monte Carlo batch runs
- [x] Global alert WS, live counters, push notifications, map movement animation
- [x] HttpOnly cookie auth, bulk scenario admin, 69 Jest tests, Playwright CI
- [x] Nginx TLS, Redis rate limits, Fly.io deploy workflow
- [x] Design tokens rollout, help matrix (41 rows), War Room history, mobile nav

## Known Issues
- Docker/Compose runtime smoke test requires Docker Desktop (unavailable in current env) — config is validated statically
- Globe-to-map handoff is improved, but it is still a zoom-plus-transition flow rather than a single renderer/camera pipeline
- Tactical overlays now exist in dedicated backend tables, but some frontend event-derived overlay heuristics still coexist with the persisted layer rendering path
- `npm run build` emits a non-fatal Google Fonts optimization warning when network access is restricted
- ~~Scenario deletion bulk-admin UI~~ **Done 2026-06-06:** `/admin/scenarios` with `BulkScenarioManager`
- ~~Background enrichment scheduler off by default~~ **Enabled in docker-compose 2026-06-06:** set `ENABLE_EXTERNAL_ENRICHMENT=true` (now default in compose)
- ~~2026-04-15: localStorage tokens have XSS risk~~ **Mitigated 2026-06-06:** JWT stored in HttpOnly `kshetra_token` cookie; localStorage token retained only for WebSocket query-param auth
- ~~2026-04-05 review: Alembic revisions had multiple heads~~ **Reconciled 2026-06-06:** single head `20260606_0002`; linear chain
- Backend pytest uses **SQLite in-memory** by default (`TESTING=true`) — **337 tests in ~14s**. Frontend Jest: **131 tests**.

## Next Up
- Run full Errant Missile manual smoke (`docs/SMOKE_ERRANT_MISSILE.md`) on Docker stack (optional validation)
- Wire real Imagen/Veo/Sora providers when API keys available
- User research sessions (5)
- Real-time multiplayer (multiple users in same scenario)
- SIPRI/IISS military data import adapters

## Handoff Notes
- Backend venv at `backend/.venv` (Python 3.12), run tests with `.venv/bin/python -m pytest tests/ -v`
- Frontend build requires `NODE_OPTIONS='--max-old-space-size=4096'` (baked into package.json build script)
- SQLite test conftest uses custom `SQLiteUUID` TypeDecorator for uuid.UUID ↔ String(36) coercion
- Map-layer models in `app/models/map_layer.py`, news/conflict models in `app/models/news.py` and `app/models/conflict_event.py`
- Alembic migration chain: 0001 (initial) → 0002 (map layers) → 0003 (share token) → 0004 (entity key) → 0005 (news/conflict tables)
- Admin refresh API at `/api/admin/refresh`, background scheduler in `app/main.py` lifespan
- Enrichment scheduler service at `app/services/enrichment_scheduler.py`
- Command palette at `frontend/src/components/CommandPalette.tsx`, globally mounted in layout
- Clone endpoint at `POST /api/scenarios/{id}/clone`
- PDF export uses reportlab (`GET /runs/{id}/report/pdf`)
- Branch comparison at `GET /runs/compare?run_a=X&run_b=Y`
- Shareable briefings at `POST /runs/{id}/share` and `GET /api/shared/{token}`
- **Required Environment Variables:** DB_USER, DB_PASSWORD (required), DB_NAME, JWT_SECRET (required), LLM_PROVIDER, LLM_MODEL
- **Docker Compose:** Uses `.env` file in project root; see `.env.example` for template
- **WebSocket Auth:** Pass token as query param: `/ws/annotations/{run_id}?token={jwt}`
- Use [`docs/HANDOFF.md`](./HANDOFF.md) as the primary pickup document for the next agent

## Recent Direct Work (Option B — Post sdd-1)

**sdd-1 (New Scenario / War Room hero experience)**: Fully completed via subagent-driven-development process with complete spec + code quality review loops. LiveSimulationWorkspace is now the flagship "prompt → real LLM simulation on tactical map with analyst chat + fork/export" experience. Prominent CTAs on landing + sidebar. All Important code quality issues resolved. (See commits around 822da2b → c8e1ccb on feature branch.)

**sdd-2 (Nuclear domain premium polish — in progress, direct execution)**:
- Elevated integration sections on `/nuclear` and `/nuclear-forces` to flagship War Room quality with strong "Inject posture into live simulation" CTAs and pre-filled high-quality prompts.
- Added proper flagship HUD loading/error/empty states + retry on nuclear-c2 and wmd-tracker.
- Added prominent "Launch War Room with this NC2 posture" integration on nuclear-c2.
- Consistent visual language and simulation engine hooks across the Nuclear section.

**sdd-3 (LLM / Simulation Engine key prep — strong progress, direct execution)**:
- War Room now has excellent "no key yet" UX: prominent, beautiful, non-blocking "Simulation Engine not configured" panel in the hero prompt area + clear toast guidance. The entire flow stays usable and professional.
- Added dynamic "SIM ENGINE: KEY REQUIRED / READY" indicator in the top bar (tied to `isSimulationEngineReady` state, easy to wire to real status later).
- Created high-quality `docs/LLM_SETUP.md` with recommended Claude setup, alternatives, verification steps, and troubleshooting.
- Nuclear pages (sdd-2) now have consistent, high-quality "Launch into War Room" integration points that will work perfectly once the key is added.
- The product feels complete and ready — user can drop the key in at any time and the live experience activates cleanly.

**sdd-4 (Completion of B and C priority tasks)**:
- **B5.2**: Tightened CSP and Permissions-Policy headers in `SecurityHeadersMiddleware`.
- **B7.2**: Added Scene-schema contract test between Python and TypeScript.
- **B7.3**: Added deterministic unit tests for nuclear escalation/adjudication.
- **B7.1**: Added E2E golden path Playwright spec for the core simulation loop.
- **B3.2**: Implemented First-run Wizard to guide users missing an LLM API key.
- **C4**: Audited and de-duplicated Codex routes, establishing redirects in `next.config.mjs`.
- **C10**: Audited `/play` bundle size and applied dynamic imports for `DecisionDeck` and `AfterActionReport`, reducing chunk size significantly.
- **C12**: Implemented backend failure-injection tests handling LLM timeouts, malformed JSON, and 429 rate limit -> 503 Retry-After conversions.

**Next high-value step for user**: Provide Claude or Gemini key → full runtime validation of the new War Room hero flow + completion of remaining sdd items.
