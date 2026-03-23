# KshetraNetra — Architecture

See `docs/superpowers/specs/2026-03-22-kshetranetra-design.md` for the full design spec.

## Implementation Snapshot

Current implementation status as of `2026-03-22`:

- Backend supports scenario creation/listing/deletion, persisted playback lookup, run event retrieval, chat with branch creation, cached-state branch replay, Markdown and PDF report export, branch comparison, share-link generation, persisted map-layer APIs, cleanup cascades for scenario deletion, and partial semi-live enrichment inside `WorldStateBuilder` via World Bank country refreshes plus news/conflict context summarization.
- Frontend supports globe landing, globe-to-map transition flow, enrichment boot sequence, mission briefing, tactical workspace, scenario library, persisted playback, autoplay controls, speed switching, tactical-map event filtering/search, branch comparison UI, share-link actions, outcome summaries, scenario presets, scenario deletion controls, simulation profile controls, and a reusable toast layer.
- Forks reuse cached world state/config and replay prior branch history before continuing simulation.

## File Structure

Primary implemented additions beyond the original scaffold:

- `backend/app/services/playback.py` — playback grouping and map-safe location serialization
- `backend/app/services/report_exporter.py` — Markdown and PDF report assembly
- `backend/app/services/map_layer_extractor.py` — event-to-layer persistence
- `backend/app/services/ingestion/base.py` — ingestion source/result primitives
- `backend/app/services/ingestion/world_bank.py` — World Bank country metrics adapter
- `backend/app/services/ingestion/news.py` — RSS/NewsAPI-backed context retriever
- `backend/app/services/ingestion/conflict_events.py` — ACLED/GDELT-style conflict-event normalization
- `backend/app/services/ingestion/logging.py` — ingestion freshness helpers and pull recording
- `backend/app/services/world_state_builder.py` — seed-data assembly plus optional external enrichment wiring
- `backend/app/models/map_layer.py` — persisted force/supply/air-defense layer tables
- `backend/app/routers/map_layers.py` — run layer APIs
- `backend/app/routers/shared.py` — share-link APIs
- `backend/tests/test_world_state.py` — world-state enrichment coverage
- `backend/tests/test_ingestion_logging.py` — freshness helper coverage
- `backend/tests/test_api_runs.py` — playback/fork/report/share/compare API coverage
- `backend/tests/test_map_layers.py` — map-layer API coverage
- `backend/tests/test_map_layer_extractor.py` — map-layer extraction coverage
- `frontend/src/app/scenarios/page.tsx` — scenario library route
- `frontend/src/app/shared/[token]/page.tsx` — shared briefing route
- `frontend/src/components/EnrichmentLoader.tsx` — cinematic boot sequence UI
- `frontend/src/components/TacticalMap.tsx` — tactical HUD shell with telemetry and backend layer rendering
- `frontend/src/components/MissionBriefing.tsx` — mission briefing plus simulation profile controls
- `frontend/src/components/BranchComparison.tsx` — branch diff modal
- `frontend/src/components/OutcomeSummary.tsx` — end-of-run summary panel
- `frontend/src/components/ScenarioPresets.tsx` — preset scenario launcher
- `frontend/src/components/ScenarioDeleteDialog.tsx` — scenario cleanup confirmation modal
- `frontend/src/components/ToastCenter.tsx` — reusable global toast HUD
- `frontend/src/hooks/useToasts.tsx` — toast provider and helpers

## API Contracts

Implemented REST and WebSocket surface:

- `POST /api/scenarios` — create scenario from prompt
- `GET /api/scenarios` — list scenarios
- `GET /api/scenarios/{scenario_id}` — fetch scenario metadata
- `GET /api/scenarios/{scenario_id}/playback` — fetch latest persisted run plus grouped playback steps
- `DELETE /api/scenarios/{scenario_id}` — delete scenario plus associated run data
- `GET /api/runs/{run_id}` — fetch run metadata
- `GET /api/runs/{run_id}/events` — fetch raw persisted run events
- `GET /api/runs/{run_id}/report` — export Markdown report
- `GET /api/runs/{run_id}/report/pdf` — export PDF report
- `GET /api/runs/compare` — compare two runs
- `GET /api/runs/{run_id}/layers` — fetch all persisted tactical layers for a run
- `GET /api/runs/{run_id}/layers/{step_number}` — fetch persisted tactical layers for a step
- `POST /api/runs/{run_id}/chat` — chat against run context and optionally create a forked scenario branch
- `GET /api/runs/{run_id}/chat` — fetch run chat history
- `POST /api/runs/{run_id}/share` — create or reuse a share link
- `GET /api/shared/{token}` — fetch public read-only briefing payload
- `DELETE /api/scenarios/{scenario_id}` — delete scenario and cascade cleanup of associated artifacts
- `GET /api/settings/llm` — expose current provider/model configuration
- `GET /api/health` — health check
- `WS /ws/runs/{scenario_id}` — enrichment, briefing, live simulation event stream

## Key Decisions

1. LLM-first simulation — AI reasons about outcomes, math models added later
2. Provider-agnostic LLM via litellm — swap models without code changes
3. SCD Type 2 versioning — incremental data enrichment, no data loss
4. PostgreSQL only — PostGIS for geospatial, no Neo4j
5. globe.gl for 3D globe — plug-and-play, not custom WebGL
6. Persisted playback is reconstructed from stored simulation events rather than re-simulating on page load
7. Mid-simulation forks reuse cached world state and prior step history instead of restarting full enrichment
8. Tactical overlays now have dedicated persisted layer tables populated during simulation, while some event-derived overlay logic still remains in the frontend for complementary display
9. Runtime boot is migration-first for clean Postgres startup, with healthchecks and dependency ordering in Compose
10. Semi-live enrichment is intentionally safe-by-default: external refresh is gated behind settings/env flags so offline development and tests remain deterministic
11. Current local verification baseline is strong: backend tests, frontend typecheck, and frontend production build all pass; Docker smoke remains environment-blocked
