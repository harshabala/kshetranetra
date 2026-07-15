# Scenario Pack Platform Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use `subagent-driven-development` to execute each task with a spec review and code-quality review.

**Goal:** make curated scenarios versioned, sourced data packages consumed by one generic wargame engine.

**Architecture:** extend the current `GameSession`, `Scene`, and context builder with a versioned pack reference; use Postgres JSONB relations and optional vector retrieval rather than a graph database.

**Tech Stack:** FastAPI, SQLAlchemy, Alembic, PostgreSQL/PostGIS, Pydantic, TypeScript.

---

### Task 1: Versioned contracts and persistence

**Files:** `backend/app/models/game_session.py`, `backend/app/models/knowledge.py` (new), `backend/app/schemas/wargame.py`, `frontend/src/lib/wargame.ts`, `backend/alembic/versions/` (new), matching backend/frontend tests.

- [ ] Write failing schema tests for `ScenarioPackRef`, sourced entities/edges/rules, triggers, ladder state, and backward-compatible Scene v2 fields.
- [ ] Add `scenario_pack_slug` and `scenario_pack_version` to sessions and the knowledge tables required by the approved design.
- [ ] Create an Alembic migration with reversible downgrade and indexes for pack/dyad retrieval.
- [ ] Mirror optional Scene v2 types in TypeScript and add a contract fixture for legacy scenes.
- [ ] Run migration and contract tests; commit.

### Task 2: Pack loader, registry, and retrieval

**Files:** `backend/app/seed/knowledge/` (new), `backend/app/services/scenario_pack_loader.py` (new), `backend/app/services/knowledge_retriever.py` (new), `backend/app/services/wargame_context.py`, tests.

- [ ] Define JSON schemas for pack metadata, sources, actors, flashpoints, rules, triggers, and ladder overlays.
- [ ] Implement idempotent loading/upsert keyed by pack and stable slug; reject missing provenance or unsupported domains.
- [ ] Implement deterministic token-budgeted dyad retrieval with stable citations and confidence labels.
- [ ] Change `build_wargame_context` to accept an optional pack reference while preserving legacy preset behavior.
- [ ] Test repeat loads, ordering, source validation, and legacy-session compatibility; commit.

### Task 3: Generic pack selection and authoring safeguards

**Files:** `backend/app/routers/wargame.py`, `backend/app/services/wargame_presets.py`, `frontend/src/components/wargame/WargameHub.tsx`, `frontend/src/lib/api.ts`, admin validation route/page, tests.

- [ ] Expose only published packs to players and require a selected pack for curated starts.
- [ ] Validate pack availability, player side, requested capability, and source confidence before game start.
- [ ] Show curated pack metadata and freshness/confidence before starting; retain legacy preset support during migration.
- [ ] Add admin-only validation/preview APIs; never expose unpublished source drafts publicly.
- [ ] Cover ownership, validation failures, and published-pack start flow; commit.
