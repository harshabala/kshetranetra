# KshetraNetra — Status

## Last Updated
2026-03-22

## Current State
MVP v4 with analytics, heatmaps, comparison tools, onboarding, and performance optimizations. On top of v3 (admin refresh, news/conflict persistence, command palette, scenario cloning), this iteration adds: analytics dashboard with CSS charts, heatmap overlay on tactical map via leaflet.heat, multi-scenario comparison page with side-by-side analysis, guided first-run onboarding overlay, error boundaries for fault isolation, dynamic imports for heavy components, and virtual scrolling for large event lists.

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

## In Progress
- [ ] End-to-end Docker Compose runtime smoke validation in a Docker-enabled environment

## Known Issues
- Docker/Compose runtime smoke test requires Docker Desktop (unavailable in current env) — config is validated statically
- Globe-to-map handoff is improved, but it is still a zoom-plus-transition flow rather than a single renderer/camera pipeline
- Tactical overlays now exist in dedicated backend tables, but some frontend event-derived overlay heuristics still coexist with the persisted layer rendering path
- `npm run build` emits a non-fatal Google Fonts optimization warning when network access is restricted
- Scenario deletion is exposed in both the scenario workspace and library; there is no bulk-admin cleanup UI yet
- Background enrichment scheduler is implemented but requires `enable_external_enrichment=true` to activate

## Next Up
- End-to-end Docker Compose smoke test with Docker Desktop
- Bulk scenario archive/cleanup admin UI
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
- Use [`docs/HANDOFF.md`](./HANDOFF.md) as the primary pickup document for the next agent
