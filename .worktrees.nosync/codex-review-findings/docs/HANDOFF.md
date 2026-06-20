# KshetraNetra — Handoff Document

## Last Updated
2026-03-22

## Current State
MVP v5 — Feature-rich war simulation platform with 35+ features across 13 development waves. PR #1 is open at https://github.com/harshabala/KshetraNetra/pull/1

## What's Done (Waves 1–13)

### Core Simulation Engine
- Globe landing → prompt → enrichment → briefing → simulation → playback → chat → fork/branch
- 4 LLM agents: Scenario Parser, World State Builder, Simulation Runner, Research Agent
- Provider-agnostic LLM via litellm (Claude, OpenAI, Ollama)
- Operator tempo/intensity controls, mid-simulation forking

### Tactical Map
- Leaflet with dark/light tile switching (CartoDB + Terraink terrain)
- Heatmap overlay (leaflet.heat), force/supply/air-defense layers
- Collaborative annotations + drawing tools (polygon/line/rect/circle) via WebSocket
- Geospatial event search with haversine distance, radius slider (50-2000km)
- Event filtering, search, and vertical timeline with branch indicators

### Data Pipeline
- World Bank, GDELT/ACLED, news adapters
- SIPRI arms transfers + IISS Military Balance (8 countries, 100+ platforms)
- SCD Type 2 versioning, admin refresh API, background scheduler
- Persisted NewsArticle + ConflictEvent tables

### Arsenal Database (/inventory)
- Military equipment browser with Jane's Defence-style specs
- 100+ platforms across IND, CHN, PAK, USA, RUS, GBR, FRA, ISR
- Branch tabs (ARMY/NAVY/AIR FORCE), expandable spec panels, search/sort

### Export & Sharing
- PDF reports, Markdown, HTML replay files, shareable briefing links

### Analytics & Comparison
- Analytics dashboard, multi-scenario comparison, branch comparison

### UX
- Dark/light theme toggle (CSS custom properties, FOUC prevention)
- Onboarding overlay, Ctrl+K command palette, notification center
- Scenario templates (5 builtin + custom), cloning, deletion
- Mobile responsive, error boundaries, lazy loading, virtual scroll
- Scenario versioning / change history

### Admin
- Bulk delete with full FK cascade (fixed MapAnnotation bug)
- Ingestion status, system info, admin console page

## Verification
- Backend: `cd backend && .venv/bin/python -m pytest tests/ -v` → 145 tests
- Frontend: `cd frontend && ./node_modules/.bin/tsc --noEmit`
- Frontend build: `cd frontend && npm run build`

## Git State
- Repo: https://github.com/harshabala/KshetraNetra (private)
- PR #1: open, feature/kshetranetra-mvp → main
- Wave 13 changes (arsenal, geo search, perf, theme) need committing and pushing
- Git index may need rebuild: `rm -f .git/index && git reset && git add -A`

## Alembic Migration Chain
0001 (initial) → 0002 (map layers) → 0003 (share token) → 0004 (entity key) → 0005 (news/conflict) → 0006 (annotations) → 0007 (templates) → 0008 (drawings) → 0009 (changelog)

## Key File Locations
- Backend venv: `backend/.venv` (Python 3.12)
- Equipment specs: `backend/app/seed/equipment_specs.py`
- Ingestion adapters: `backend/app/services/ingestion/`
- Geo utils: `frontend/src/lib/geoUtils.ts`
- Theme system: `frontend/src/hooks/useTheme.ts`, `frontend/src/components/ThemeProvider.tsx`
- Error boundaries: `frontend/src/components/ErrorBoundary.tsx`

## Next Steps (Wave 14+)
1. **3D equipment renders** — Three.js or model-viewer for military platforms in arsenal
2. **Game-style map overlays** — Unit icons, movement arrows, territory control shading
3. **Dashboard widget customization** — Drag-and-drop analytics widgets
4. **Force comparison view** — Side-by-side country military strength
5. **Commit + push Wave 13** — Git index needs rebuild first (see above)
6. **Docker Compose smoke test** — Requires Docker Desktop

## Important Notes
- SQLite test conftest uses custom `SQLiteUUID` TypeDecorator
- Frontend build needs `NODE_OPTIONS='--max-old-space-size=4096'` (in package.json)
- tsc takes 90+ seconds on this codebase — agents may timeout
- Theme toggle auto-switches Leaflet tile layer via MutationObserver
- All enrichment adapters are off by default (`enable_external_enrichment=false`)
