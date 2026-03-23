# KshetraNetra Handoff

## Last Updated
2026-03-22

## Source Of Truth
- Treat the local codebase as the source of truth.
- This file and [`/Users/harshabalakrishnan/Documents/KshetraNetra/docs/STATUS.md`](/Users/harshabalakrishnan/Documents/KshetraNetra/docs/STATUS.md) were reconciled against the repo and current verification results in this environment.

## Verified State
- Backend tests: `54 passed`
- Frontend typecheck: `tsc --noEmit` passed
- Frontend production build: `npm run build` passed
- Docker runtime smoke test: not run here because `docker` is not installed in this environment

## What Is Implemented
- Scenario creation, enrichment, mission briefing, live websocket simulation, persisted playback, chat, and scenario library
- Cached-state scenario branching via chat using `_scenario_config` and `_branch` metadata persisted in `world_state_snapshot`
- Branch comparison API and frontend comparison modal
- Markdown and PDF report export
- Shareable briefing links with public read-only shared briefing pages
- Futuristic HUD frontend pass across landing, simulation workspace, chat, loader, briefing, and library views
- Globe-to-map transition flow using globe zoom plus theater handoff
- Tactical map overlays from both:
  - frontend event-derived overlays
  - backend persisted map-layer tables and per-step layer API
- Map-layer extraction during simulation into:
  - `force_positions`
  - `supply_lines`
  - `air_defense_zones`
- Semi-live enrichment in `WorldStateBuilder`:
  - World Bank country-metric refresh with SCD-style country row updates
  - news-context summaries folded into `recent_context`
  - conflict-context summaries folded into `recent_context`
- Scenario preset cards on the landing page
- Outcome summary overlay after completed simulations
- Tactical-map event filtering and search controls
- Operator tempo/intensity controls that tune websocket start behavior and LLM run context
- Scenario deletion controls in both the scenario workspace and scenario library
- Reusable toast notification system for status, error, and share confirmations
- Scenario deletion backend endpoint with associated run/event/chat/map-layer cleanup
- DataIngestionLog helper for latest-log lookup, freshness checks, and pull recording
- `entity_key` support on `data_ingestion_log` for scoped freshness checks
- Runtime boot hardening for Compose:
  - DB/backend healthchecks
  - migration-first backend startup
  - initial Alembic schema revision chain

## Migration State
- [`/Users/harshabalakrishnan/Documents/KshetraNetra/backend/alembic/versions/20260322_0001_initial_schema.py`](/Users/harshabalakrishnan/Documents/KshetraNetra/backend/alembic/versions/20260322_0001_initial_schema.py)
- [`/Users/harshabalakrishnan/Documents/KshetraNetra/backend/alembic/versions/20260322_0002_add_map_layer_tables.py`](/Users/harshabalakrishnan/Documents/KshetraNetra/backend/alembic/versions/20260322_0002_add_map_layer_tables.py)
- [`/Users/harshabalakrishnan/Documents/KshetraNetra/backend/alembic/versions/20260322_0003_add_share_token_to_simulation_runs.py`](/Users/harshabalakrishnan/Documents/KshetraNetra/backend/alembic/versions/20260322_0003_add_share_token_to_simulation_runs.py)
- [`/Users/harshabalakrishnan/Documents/KshetraNetra/backend/alembic/versions/20260322_0004_add_entity_key_to_data_ingestion_log.py`](/Users/harshabalakrishnan/Documents/KshetraNetra/backend/alembic/versions/20260322_0004_add_entity_key_to_data_ingestion_log.py)

## Key Files
- Branching and playback:
  - [`/Users/harshabalakrishnan/Documents/KshetraNetra/backend/app/routers/chat.py`](/Users/harshabalakrishnan/Documents/KshetraNetra/backend/app/routers/chat.py)
  - [`/Users/harshabalakrishnan/Documents/KshetraNetra/backend/app/ws/simulation_ws.py`](/Users/harshabalakrishnan/Documents/KshetraNetra/backend/app/ws/simulation_ws.py)
  - [`/Users/harshabalakrishnan/Documents/KshetraNetra/backend/app/services/playback.py`](/Users/harshabalakrishnan/Documents/KshetraNetra/backend/app/services/playback.py)
- Reports, comparison, sharing:
  - [`/Users/harshabalakrishnan/Documents/KshetraNetra/backend/app/routers/runs.py`](/Users/harshabalakrishnan/Documents/KshetraNetra/backend/app/routers/runs.py)
  - [`/Users/harshabalakrishnan/Documents/KshetraNetra/backend/app/routers/shared.py`](/Users/harshabalakrishnan/Documents/KshetraNetra/backend/app/routers/shared.py)
  - [`/Users/harshabalakrishnan/Documents/KshetraNetra/backend/app/services/report_exporter.py`](/Users/harshabalakrishnan/Documents/KshetraNetra/backend/app/services/report_exporter.py)
- Ingestion logging:
  - [`/Users/harshabalakrishnan/Documents/KshetraNetra/backend/app/models/ingestion.py`](/Users/harshabalakrishnan/Documents/KshetraNetra/backend/app/models/ingestion.py)
  - [`/Users/harshabalakrishnan/Documents/KshetraNetra/backend/app/services/ingestion/logging.py`](/Users/harshabalakrishnan/Documents/KshetraNetra/backend/app/services/ingestion/logging.py)
  - [`/Users/harshabalakrishnan/Documents/KshetraNetra/backend/app/services/world_state_builder.py`](/Users/harshabalakrishnan/Documents/KshetraNetra/backend/app/services/world_state_builder.py)
- Map layers:
  - [`/Users/harshabalakrishnan/Documents/KshetraNetra/backend/app/models/map_layer.py`](/Users/harshabalakrishnan/Documents/KshetraNetra/backend/app/models/map_layer.py)
  - [`/Users/harshabalakrishnan/Documents/KshetraNetra/backend/app/routers/map_layers.py`](/Users/harshabalakrishnan/Documents/KshetraNetra/backend/app/routers/map_layers.py)
  - [`/Users/harshabalakrishnan/Documents/KshetraNetra/backend/app/services/map_layer_extractor.py`](/Users/harshabalakrishnan/Documents/KshetraNetra/backend/app/services/map_layer_extractor.py)
- Main frontend surfaces:
  - [`/Users/harshabalakrishnan/Documents/KshetraNetra/frontend/src/app/page.tsx`](/Users/harshabalakrishnan/Documents/KshetraNetra/frontend/src/app/page.tsx)
  - [`/Users/harshabalakrishnan/Documents/KshetraNetra/frontend/src/app/scenario/[id]/page.tsx`](/Users/harshabalakrishnan/Documents/KshetraNetra/frontend/src/app/scenario/[id]/page.tsx)
  - [`/Users/harshabalakrishnan/Documents/KshetraNetra/frontend/src/app/shared/[token]/page.tsx`](/Users/harshabalakrishnan/Documents/KshetraNetra/frontend/src/app/shared/[token]/page.tsx)
  - [`/Users/harshabalakrishnan/Documents/KshetraNetra/frontend/src/components/TacticalMap.tsx`](/Users/harshabalakrishnan/Documents/KshetraNetra/frontend/src/components/TacticalMap.tsx)
  - [`/Users/harshabalakrishnan/Documents/KshetraNetra/frontend/src/components/BranchComparison.tsx`](/Users/harshabalakrishnan/Documents/KshetraNetra/frontend/src/components/BranchComparison.tsx)
  - [`/Users/harshabalakrishnan/Documents/KshetraNetra/frontend/src/components/OutcomeSummary.tsx`](/Users/harshabalakrishnan/Documents/KshetraNetra/frontend/src/components/OutcomeSummary.tsx)
  - [`/Users/harshabalakrishnan/Documents/KshetraNetra/frontend/src/components/ScenarioPresets.tsx`](/Users/harshabalakrishnan/Documents/KshetraNetra/frontend/src/components/ScenarioPresets.tsx)
  - [`/Users/harshabalakrishnan/Documents/KshetraNetra/frontend/src/components/ScenarioDeleteDialog.tsx`](/Users/harshabalakrishnan/Documents/KshetraNetra/frontend/src/components/ScenarioDeleteDialog.tsx)
  - [`/Users/harshabalakrishnan/Documents/KshetraNetra/frontend/src/components/ToastCenter.tsx`](/Users/harshabalakrishnan/Documents/KshetraNetra/frontend/src/components/ToastCenter.tsx)
  - [`/Users/harshabalakrishnan/Documents/KshetraNetra/frontend/src/hooks/useToasts.tsx`](/Users/harshabalakrishnan/Documents/KshetraNetra/frontend/src/hooks/useToasts.tsx)

## Remaining Gaps
- End-to-end Docker Compose smoke validation is still outstanding because Docker is unavailable in this environment.
- The globe transition is implemented as a zoom-plus-handoff flow, not a single renderer/camera pipeline.
- Tactical overlays now have dedicated backend persistence, but some visual overlay behavior still coexists with the older event-derived frontend heuristics.
- Semi-live enrichment is off by default unless the relevant env flags are enabled.
- There is still no scheduled refresh job or admin refresh endpoint for external enrichment.
- News/conflict enrichment affects `recent_context`, but the raw articles/events are not yet persisted in dedicated tables for deterministic replay.

## Recommended Next Steps
1. Run `docker compose up` in a Docker-enabled environment and verify:
   - migration-first backend boot
   - frontend/backend/db healthchecks
   - end-to-end scenario creation and simulation
2. Reconcile any remaining overlap between frontend-derived overlays and backend layer data if a single map-layer source is desired.
3. Add a scheduled refresh job or admin-triggered refresh path for World Bank/news/conflict enrichment.
4. Persist retrieved news/conflict inputs if product wants deterministic replay of enrichment context.
