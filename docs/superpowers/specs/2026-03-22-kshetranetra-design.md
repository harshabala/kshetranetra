# KshetraNetra — Design Specification

## 1. Overview

KshetraNetra is an LLM-powered geopolitical war simulation platform. Users describe conflict scenarios in natural language, the system enriches them with real-world data, and an AI engine simulates the conflict step-by-step on an interactive tactical map.

**Core interaction:** User types a scenario prompt → AI builds the world state → simulation plays out on a map → user can ask questions and fork scenarios mid-simulation.

**Target users:** Initially the founder (PM/strategist), scaling to defense analysts, think tanks, and researchers.

**Business model:** B2C/B2B — validate personally, then offer to others.

---

## 2. Architecture

### Stack

| Layer | Technology | Purpose |
|-------|-----------|---------|
| Frontend | Next.js (TypeScript) | Globe, map, chat, dashboards |
| Backend | Python (FastAPI) | LLM orchestration, simulation, data enrichment |
| Database | PostgreSQL + PostGIS | Core data, geospatial queries, simulation storage |
| Communication | REST + WebSocket | API calls + real-time simulation streaming |
| LLM | Provider-agnostic (Claude, OpenAI, Ollama) | Scenario parsing, simulation, research |
| Deployment | Docker Compose | Two services, single `docker compose up` |

### System Layers

```
[Browser] → Globe → Prompt → Map Playback → Chat
    ↓
[Frontend — Next.js]
  • 3D Globe (React Three Fiber)
  • Tactical Map (Mapbox GL / Leaflet + toggleable HUD layers)
  • Scenario Chat (prompt input, mid-sim questions)
  • Dashboards (analytics, reports, timeline playback)
    ↓ REST / WebSocket
[Backend — Python FastAPI]
  • LLM Orchestrator (provider-agnostic adapter)
  • Simulation Engine (LLM-first, math model plug-in slots)
  • Data Enrichment (world state builder, incremental pulls)
  • Scenario Manager (save, load, compare, export)
    ↓
[Data Layer]
  • PostgreSQL + PostGIS (countries, forces, geography)
  • Simulation Store (saved runs, events, results)
  • Cache / Embeddings (LLM cache, vector search — future)
    ↓
[External Feeds — Semi-Live]
  • SIPRI / IISS (military data)
  • World Bank / OECD (economic indicators)
  • News RSS / APIs (geopolitical context)
  • OpenStreetMap / Natural Earth / GeoJSON (geographic data)
```

### Key Architecture Decisions

- **LLM-first simulation:** AI reasons about outcomes. Deterministic math models (Lanchester, logistics calculations) added later where needed via plug-in slots.
- **Provider-agnostic:** Single `ProviderAdapter` interface — `complete(messages, schema) → structured_output`. Supports Claude (Anthropic SDK), OpenAI, and any OpenAI-compatible API (Ollama, vLLM, LiteLLM).
- **PostgreSQL only for MVP:** No Neo4j. PostGIS handles geospatial. Relationships modeled in relational tables.
- **Semi-live data:** Background periodic pulls from open-source feeds (daily/weekly), not real-time per query.
- **Two services, one compose file:** Next.js and FastAPI each use the right language for their job. `docker compose up` runs both.

---

## 3. User Flow

### Phase 1: Launch — Globe Landing
App opens to a dark, cinematic spinning globe with continent outlines rendered as subtle wireframe/shaded lines. "KSHETRANETRA" title top-center with system status (world state date, data freshness) top-right. Recent scenarios listed top-left. A command prompt bar sits at the bottom.

### Phase 2: Scenario Prompt
User types a natural language scenario: *"Galwan Valley escalation. China mobilizes Eastern Theater Command. Pakistan activates LOC forces in solidarity."* The globe begins zooming into the relevant region as the AI processes.

### Phase 3: Auto-Enrichment
The system boots up in a step-by-step loading sequence:
- Scenario parsed — actors identified
- Military inventory loaded (from cache or fresh pull)
- Alliance graph loaded
- Geopolitical context fetched (recent news)
- Geographic analysis (terrain, chokepoints, bases)
- Mission briefing compiled

Each step shows a checkmark, spinner, or pending state with timing. Feels like a system initializing.

### Phase 4: Mission Briefing
Before simulation runs, a structured briefing is presented:
- Forces summary per side (troop counts, key equipment)
- Key theaters identified
- Initial advantage assessment
- Time resolution picker (hour-by-hour or day-by-day)
- User can modify parameters
- "Execute Simulation" button to begin

### Phase 5: Simulation Playback
Split-screen main workspace:
- **Left: Tactical map** with layer toggles (Strategic, Forces, Supply, Air Defense, Naval), color-coded event markers, force movement arrows, event feed below the map
- **Right: AI chat panel** for asking questions, getting explanations, and injecting "what if" changes that fork the scenario
- **Bottom: Timeline scrubber** with playback controls (play, pause, rewind, fast-forward, speed control), event dots on the timeline

### Phase 6: Outcomes & Actions
- View results (analytics dashboard)
- Export report (PDF / Markdown briefing)
- Save & compare (library of scenario runs)
- Re-run / Fork (modify and simulate again)

---

## 4. Data Model

### Core Entities

#### `countries`
| Column | Type | Description |
|--------|------|-------------|
| id | UUID | Primary key |
| name | VARCHAR | Country name |
| iso_code | CHAR(3) | ISO 3166-1 alpha-3 |
| region | VARCHAR | Geographic region |
| gdp_usd | DECIMAL | GDP in USD |
| defense_budget_usd | DECIMAL | Annual defense spending |
| political_alignment | VARCHAR | e.g., "non-aligned", "NATO", "SCO" |
| population | BIGINT | Total population |
| valid_from | TIMESTAMP | SCD: when record became active |
| valid_to | TIMESTAMP | SCD: NULL = still current |
| is_current | BOOLEAN | SCD: fast filter for latest |
| source | VARCHAR | "sipri", "world_bank", "manual" |

#### `military_inventory`
| Column | Type | Description |
|--------|------|-------------|
| id | UUID | Primary key |
| country_id | UUID | FK → countries |
| domain | ENUM | army, navy, air, cyber, space |
| category | VARCHAR | tank, fighter, submarine, etc. |
| equipment_name | VARCHAR | e.g., "T-90 Bhishma", "Rafale" |
| count | INTEGER | Number in service |
| quality_score | FLOAT | Relative capability rating |
| valid_from | TIMESTAMP | SCD field |
| valid_to | TIMESTAMP | SCD field |
| is_current | BOOLEAN | SCD field |
| source | VARCHAR | Data provenance |

#### `country_relationships`
| Column | Type | Description |
|--------|------|-------------|
| id | UUID | Primary key |
| country_a_id | UUID | FK → countries |
| country_b_id | UUID | FK → countries |
| rel_type | ENUM | alliance, hostile, neutral, trade |
| strength | FLOAT 0-100 | Relationship strength |
| hostility_score | FLOAT 0-100 | Hostility level |
| dependency_type | VARCHAR | economic, military, energy, etc. |
| valid_from | TIMESTAMP | SCD field |
| valid_to | TIMESTAMP | SCD field |
| is_current | BOOLEAN | SCD field |
| source | VARCHAR | Data provenance |

### Versioning Strategy — SCD Type 2

All core entity tables use Slowly Changing Dimensions Type 2:
- `valid_from` — when this record version became active
- `valid_to` — NULL means still current; set when superseded
- `is_current` — boolean for fast queries on latest state
- `source` — provenance tracking ("sipri", "iiss", "news_enrichment", "manual")

**Incremental enrichment flow:**
1. First pull: all records saved with `valid_from = now`, `is_current = true`
2. Subsequent pulls: diff against current records. Only changed values create new rows (old row gets `valid_to = now`, `is_current = false`; new row inserted)
3. Time-travel queries: `WHERE valid_from <= @date AND (valid_to > @date OR valid_to IS NULL)`

### Simulation Entities

#### `scenarios`
| Column | Type | Description |
|--------|------|-------------|
| id | UUID | Primary key |
| user_id | UUID | Pre-baked for future multi-tenancy |
| prompt_text | TEXT | Original user prompt |
| world_state_snapshot | JSONB | Frozen world state at scenario creation |
| time_resolution | ENUM | hour, day |
| status | ENUM | draft, enriching, ready, running, complete |
| created_at | TIMESTAMP | |

#### `simulation_runs`
| Column | Type | Description |
|--------|------|-------------|
| id | UUID | Primary key |
| scenario_id | UUID | FK → scenarios |
| run_number | INTEGER | 1, 2, 3... (re-runs/forks) |
| total_steps | INTEGER | Number of time steps simulated |
| outcome_summary | JSONB | Final outcome data |
| llm_provider | VARCHAR | Which model was used |
| started_at | TIMESTAMP | |
| completed_at | TIMESTAMP | |

#### `simulation_events`
| Column | Type | Description |
|--------|------|-------------|
| id | UUID | Primary key |
| run_id | UUID | FK → simulation_runs |
| step_number | INTEGER | Ordered time step |
| event_type | ENUM | movement, combat, diplomatic, supply, cyber, escalation |
| description | TEXT | Human-readable event description |
| location | GEOGRAPHY | PostGIS point for map rendering |
| data | JSONB | Structured event details (forces, casualties, etc.) |
| timestamp | TIMESTAMP | |

### Interaction Entities

#### `chat_messages`
| Column | Type | Description |
|--------|------|-------------|
| id | UUID | Primary key |
| run_id | UUID | FK → simulation_runs |
| role | ENUM | user, assistant |
| content | TEXT | Message text |
| triggered_fork | BOOLEAN | Did this message cause a scenario change? |
| fork_run_id | UUID | FK → simulation_runs (the forked run) |
| created_at | TIMESTAMP | |

#### `scenario_change_log`
| Column | Type | Description |
|--------|------|-------------|
| id | UUID | Primary key |
| run_id | UUID | FK → simulation_runs |
| change_type | VARCHAR | force_added, alliance_shifted, trigger_modified, timeline_branched |
| before_state | JSONB | What changed (before) |
| after_state | JSONB | What changed (after) |
| triggered_by | VARCHAR | user_chat, auto_enrichment, manual |
| chat_message_id | UUID | FK → chat_messages (which question caused it) |
| created_at | TIMESTAMP | |

#### `user_notes`
| Column | Type | Description |
|--------|------|-------------|
| id | UUID | Primary key |
| scenario_id | UUID | FK → scenarios (nullable) |
| run_id | UUID | FK → simulation_runs (nullable) |
| step_number | INTEGER | Optionally pin to a simulation step |
| content | TEXT | Note text |
| created_at | TIMESTAMP | |

### Data Ingestion Tracking

#### `data_ingestion_log`
| Column | Type | Description |
|--------|------|-------------|
| id | UUID | Primary key |
| source | VARCHAR | "sipri", "world_bank", "rss_feed" |
| entity_type | VARCHAR | "country", "military_inventory", etc. |
| last_pulled_at | TIMESTAMP | Skip if pulled recently |
| records_updated | INTEGER | Delta count (0 = no changes) |
| status | ENUM | success, partial, failed |

---

## 5. LLM Orchestration

### Agent Architecture

Four specialized agents, all routing through a single `ProviderAdapter`:

#### Scenario Parser
- **Input:** Raw user prompt (natural language)
- **Output:** Structured `ScenarioConfig` (JSON)
- **Extracts:** Countries involved, trigger event, conflict type, geographic scope, implied alliances, time frame
- **Implementation:** Single LLM call with structured output schema

#### World State Builder
- **Input:** `ScenarioConfig` (list of countries, geographic scope)
- **Output:** `WorldState` object (complete snapshot)
- **Process:**
  1. Check database for cached data on involved countries
  2. Check `data_ingestion_log` for staleness
  3. Pull missing/stale data from external APIs
  4. Diff and update using SCD logic
  5. Build force assessment per side
  6. Compile geographic intelligence (terrain, chokepoints, bases)
  7. Freeze as `world_state_snapshot` JSONB on the scenario

#### Simulation Runner
- **Input:** `WorldState` + `ScenarioConfig`
- **Output:** Stream of `SimulationEvent` objects
- **Loop per time step:**
  1. **Assess** — LLM reviews current world state, forces, recent events
  2. **Decide** — Each side takes actions (move, attack, defend, negotiate) based on military doctrine reasoning
  3. **Resolve** — Outcomes calculated: combat results, supply impact, casualties
  4. **Emit Event** — Generate structured event with location, type, description, data
- **Streaming:** Events pushed to frontend via WebSocket in near-real-time
- **System prompt:** Instructs the LLM to act as a military strategist, consider terrain, logistics, morale, alliances, and output structured events
- **Future plug-in:** Math model slot where deterministic calculations can override or augment LLM reasoning for specific resolution types

#### Research Agent
- **Input:** Current simulation state + user question
- **Output:** Answer text and/or `ScenarioFork` trigger
- **Capabilities:**
  - Answer factual questions about the simulation
  - Web search for additional context
  - Modify scenario parameters
  - Fork the simulation from any point (creates new `simulation_run`)
  - Re-trigger Simulation Runner with modified state

### Provider Adapter

Single interface all agents use:

```
ProviderAdapter.complete(messages, schema) → structured_output
```

Supported backends:
- Claude (Anthropic SDK)
- OpenAI (OpenAI SDK)
- Ollama / vLLM / LiteLLM (OpenAI-compatible API)

Configuration in settings. Swap models without changing agent code. MVP ships with Claude and Ollama support.

---

## 6. Frontend Design System

### Design Language: Tactical HUD

Inspired by Top Gun: Maverick mission planning interfaces and modern defense command centers. Dark, cinematic, data-dense but readable.

### Color Palette

| Color | Hex | Usage |
|-------|-----|-------|
| Background | #0A0A0F | App background |
| Surface | #111827 | Panels, sidebars |
| Card | #1A1A2E | Cards, elevated surfaces |
| Friendly/OK | #00FF88 | Success states, friendly forces, system online |
| Info/Allied | #0088FF | Information, allied forces, selected states |
| Warning | #FF6600 | Warnings, caution states |
| Hostile/Critical | #FF0044 | Enemy forces, combat events, critical alerts |
| Highlight | #FFCC00 | Highlights, active enrichment, user attention |
| Neutral | #9966FF | Neutral forces, diplomatic events |

### Typography

| Role | Font | Weight | Tracking |
|------|------|--------|----------|
| Headings | Inter | 700 | -0.5px |
| Body text | Inter | 400 | Normal |
| Data/Labels/Status | JetBrains Mono | 400 | +1px |

### Globe

The landing globe renders continent outlines/coastlines as subtle wireframe or shaded lines on a dark sphere — not a solid blank ball. Faint latitude/longitude grid lines. Ambient glow. Slow rotation. The globe zooms and transitions into the flat tactical map when a scenario is processed.

### MVP Screens

1. **Globe Landing** — Spinning wireframe globe + command prompt + recent scenarios + system status
2. **Enrichment Loader** — Step-by-step boot sequence with checkmarks, spinners, timing
3. **Mission Briefing** — Force summary, key theaters, initial assessment, time resolution picker, "Execute Simulation"
4. **Simulation View** — Map (with layer toggles) + event feed + AI chat panel + timeline scrubber
5. **Results Dashboard** — Outcome summary, force losses chart, key events timeline
6. **Settings** — LLM provider configuration, data refresh controls, preferences

### Post-MVP Screens

- Scenario Library (browse, search, compare saved runs)
- Comparison View (side-by-side runs)
- Report Export (PDF/Markdown briefing generator)
- Data Explorer (browse world state data)
- Admin / Multi-user (auth, teams, sharing)

---

## 7. Agent-Agnostic Documentation System

This project is designed to be worked on by multiple AI coding agents (Claude, Cursor, GPT, Copilot) due to token limits. The following documentation structure serves as the single source of truth:

| File | Purpose |
|------|---------|
| `CLAUDE.md` | Project brief — what it is, stack, how to run, conventions. First file any agent reads. |
| `docs/IMPLEMENTATION_PLAN.md` | Master plan with tasks, status, dependencies, acceptance criteria |
| `docs/STATUS.md` | Living shift handoff log — what's done, in progress, blocked, next |
| `docs/ARCHITECTURE.md` | File structure, data models, API contracts, key decisions and rationale |
| `docs/CONVENTIONS.md` | Coding style, naming patterns, folder structure rules |

**Rule:** Before starting work, read `STATUS.md`. After finishing work, update `STATUS.md`.

---

## 8. MVP Scope

### In Scope
- Globe landing with wireframe continents + command prompt
- Scenario parsing via LLM
- World state enrichment with incremental data storage (SCD Type 2)
- LLM-driven day-by-day simulation with structured event output
- Tactical map with strategic view + event markers
- Timeline scrubber with playback controls
- AI chat panel for questions and scenario forking
- Scenario save/load
- Chat history and scenario change log persistence
- Settings page for LLM provider configuration
- Single-user (user_id pre-baked for future multi-tenancy)

### Out of Scope (Post-MVP)
- Deterministic math models (Lanchester, logistics equations)
- Monte Carlo batch runs
- Report export (PDF/Markdown)
- Scenario comparison view
- Authentication and multi-user
- Advanced map layers (air defense coverage, supply line visualization)
- Real-time news ingestion pipeline
- 3D terrain visualization
- Mobile responsive design

---

## 9. Risks & Mitigations

| Risk | Mitigation |
|------|-----------|
| LLM simulation output inconsistency | Use structured output schemas, strong system prompts, temperature control |
| LLM costs during development | Ollama with local models for dev; cloud LLMs for production |
| Open-source military data gaps | Start with well-documented sources (GlobalFirepower, Wikipedia OOB); add SIPRI/IISS later |
| Globe + map performance | React Three Fiber for globe, separate 2D map library for simulation view — don't try to do both in 3D |
| Scope creep | Strict MVP boundary. Ship globe + prompt + enrichment + simulation + map + chat first. Everything else is post-MVP. |
