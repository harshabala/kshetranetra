# KshetraNetra

> Turn-based geopolitical wargame: command a nation, decide each turn, and watch the crisis play out on a tactical map, with an LLM as game master.

*"Kshetra" (field/territory) + "Netra" (eye/vision)*

<!-- TODO: hero screenshot or GIF here, e.g. docs/screenshots/play-errant-missile.png
     (prompt -> first turn rendering on the map). Not captured yet. -->

![Next.js 15](https://img.shields.io/badge/Next.js_15-black?logo=next.js) ![FastAPI](https://img.shields.io/badge/FastAPI-009688?logo=fastapi&logoColor=white) ![Tests](https://img.shields.io/badge/tests-1003_backend_%2B_228_frontend-brightgreen) ![License](https://img.shields.io/badge/license-MIT-gray)

Each game ends with an after-action report. The game master is grounded in reference data on forces and capabilities (the Codex). It is a game for play and study, not a forecast.

## What it does

- **Pick a war and a side**: curated presets (Errant Missile, Taiwan Strait, Kashmir, …) or a custom prompt; the LLM controls every other belligerent.
- **Decide each turn**: 3–4 structured choices or free-text orders; the map, escalation ladder and domain panels (nuclear, cyber, naval) update from the game master's validated Scene.
- **Review and share**: after-action report built from a per-turn causal record, commander rating, replay and branch in My Wars, read-only share links.

---

## Play · Codex · My Wars · Settings

| Nav | Route | What you do |
|-----|-------|-------------|
| **Play** | `/play` | Pick a scenario, choose your side, fight turn-by-turn |
| **Codex** | `/codex` | Browse forces, nuclear, cyber, diplomacy, history — reference library |
| **My Wars** | `/my-wars` | Replay past wars, branch timelines, share read-only links |
| **Settings** | `/settings/simulation` | Configure LLM game master, image art, and video recap providers |

The **War Room** (`/war-room`) remains for free-form LLM simulation; the primary product loop is **Play**.

---

## Quick Start — Play Errant Missile

```bash
# 1. Configure: set DB_USER, DB_PASSWORD and JWT_SECRET (32+ chars) at minimum
cp .env.example .env

# 2. Start the stack
docker compose up

# 3. Automated API pre-check
./scripts/smoke-errant-missile.sh

# 4. Open the game
open http://localhost:3000/play
```

A real game needs an LLM provider: set it in `.env` (see [Configuration](#configuration)) or in **Settings → Simulation Engine** as an admin.

| Service | URL |
|---------|-----|
| **Play (game hub)** | http://localhost:3000/play |
| Frontend | http://localhost:3000 |
| Backend | http://localhost:8000 |
| API Docs | http://localhost:8000/docs |

**First playthrough (5 minutes to first turn):**

1. Sign in at `/login` — or **Continue as guest** in development
2. Go to **Play** → select **Errant Missile (BrahMos 2022)** → side **India**
3. Click **Start war** (or **Start tutorial** for a guided first 3 turns)
4. Each turn: read the situation → pick a choice or type a free-text order → watch the map and escalation meter update
5. When the war ends: review the **after-action report**, then check **My Wars** for replay/share

Full manual smoke checklist: [`docs/SMOKE_ERRANT_MISSILE.md`](docs/SMOKE_ERRANT_MISSILE.md)

---

## A game, step by step

1. **Pick a war** — curated presets (Errant Missile, Taiwan Strait, Kashmir, …) or a custom prompt
2. **Command one side** — India, Pakistan, China, etc.; the LLM controls all other belligerents
3. **Decide each turn** — 3–4 structured choices + optional free-text orders
4. **Watch it unfold** — tactical map highlights, escalation ladder, contextual domain panels (nuclear, cyber, naval)
5. **Finish strong** — after-action report, commander rating, optional cinematic recap
6. **Branch & share** — fork from any turn, replay in My Wars, share a read-only link

The **Codex** (`/codex`) holds 100+ reference pages (forces, treaties, chokepoints, etc.) — useful mid-game, not the primary entry point.

---

## Architecture

```mermaid
flowchart TB
    subgraph FE["Frontend: Next.js 15 + TypeScript + Tailwind"]
        Play["/play<br/>WargameHub + WargameShell"]
        Map["Tactical map<br/>Leaflet"]
        Panels["Domain panels<br/>nuclear, cyber, naval"]
        Wars["/my-wars<br/>replay, branch, share"]
        Codex["/codex<br/>reference library"]
    end

    subgraph BE["Backend: FastAPI + SQLAlchemy + litellm"]
        Router["wargame router<br/>start, decide, report, share"]
        GM["Wargame master<br/>turn engine"]
        Ground["Scene schema validation<br/>+ grounding checks"]
        Outcome["Outcome engine<br/>+ nuclear adjudicator"]
        Media["Image / video gen<br/>async, opt-in"]
    end

    LLM[("LLM provider via litellm<br/>Composer, Gemini, OpenRouter, Ollama, …")]
    DB[("PostgreSQL 16 + PostGIS<br/>game_sessions / game_turns<br/>seed datasets")]
    Redis[("Redis<br/>rate limits + job queue")]

    FE -- "REST + WebSocket" --> Router
    Router --> GM
    GM --> LLM
    GM --> Ground
    GM --> Outcome
    GM -. "queued, never blocks a turn" .-> Media
    Router --> DB
    Router --> Redis
```

Each turn is a `Scene` JSON object (situation, map highlights, active domains, escalation level, forces status, choices, outcome). The backend validates every model output against this schema before the frontend renders it; see [`docs/WARGAME_MASTER_PLAN.md`](docs/WARGAME_MASTER_PLAN.md) and [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md).

---

## Capability matrix

| Area | Route | Live data | Auth | Notes |
|------|-------|-----------|------|-------|
| **Play (wargame)** | `/play` | Yes | JWT | Turn-based game loop — primary product |
| **My Wars** | `/my-wars` | Yes | JWT | Replay, branch, share token |
| **Codex** | `/codex` | Partial | — | Reference library; seed fallback where noted |
| **Shared war** | `/shared/wargame/[token]` | Yes | Public | Read-only replay link |
| **Simulation settings** | `/settings/simulation` | Yes | JWT | LLM + image + video tabs |
| War Room | `/war-room` | Yes | JWT | Legacy free-form LLM simulation |
| Scenarios | `/scenarios` | Yes | JWT | Create, clone, playback |
| Tactical map | `/map` | Yes | JWT | Layers, drawings, heatmap |
| Analytics | `/analytics` | Yes | JWT | Tenant-scoped overview |
| Admin | `/admin` | Yes | Admin | Ingestion refresh, bulk ops |

---

## Features

### Wargame Engine
- Turn-based commander loop: situation → choices → resolve → next turn
- LLM game master with centralized prompt templates (`backend/app/prompts/`)
- Scene schema drives map highlights, domain panels, escalation, and async imagery
- Preset scenarios with seeded world state (`wargame_presets.json`)
- Nuclear release-authority gate, escalation adjudication, outcome scoring
- Branching, replay, shareable playthrough links

### Simulation Engine (War Room)
- Natural language scenario creation with AI parsing
- 4 LLM agents: Scenario Parser, World State Builder, Simulation Runner, Research Agent
- Provider-agnostic LLM via [litellm](https://github.com/BerriAI/litellm)
- Mid-simulation forking — ask "what if?" and branch into alternate timelines

### Tactical Map
- Interactive Leaflet map with dark tactical tiles
- Scene-driven highlights with intensity-coded markers
- Force position, supply line, and air defense zone layers
- Collaborative annotations and drawing tools

### Data & Codex
- 87 seed datasets: nuclear arsenals, forces, missiles, cyber, treaties, alliances
- World Bank / ACLED enrichment (optional background scheduler)
- 100+ Codex reference pages grouped by domain

### Export & Sharing
- After-action reports with commander stats
- PDF briefings, HTML replays (War Room runs)
- Shareable public war links (`/shared/wargame/{token}`)
- Opt-in cinematic recap reels (video generation)

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | Next.js 15, TypeScript, Tailwind CSS, Leaflet, globe.gl |
| Backend | Python 3.12, FastAPI, SQLAlchemy 2.0, litellm, reportlab |
| Database | PostgreSQL 16 + PostGIS, Alembic migrations |
| Infrastructure | Docker Compose locally; Fly.io config (`fly.toml`) for production, not deployed yet; healthchecks; migrations as a separate release step |
| LLM | Provider-agnostic — Composer, Claude, Gemini, OpenRouter, Ollama |
| Media | Image gen (OpenAI/Imagen/Flux/mock), video recap (Veo/mock) |

---

## Configuration

Simulation engine (game master) via environment or **Settings → Simulation Engine**:

```yaml
environment:
  LLM_PROVIDER: composer       # or gemini, openrouter, ollama, …
  LLM_MODEL: gemini-2.5-flash    # provider-specific
  GEMINI_API_KEY: ""             # when using Gemini
  IMAGE_PROVIDER: mock           # or openai, imagen, flux
  VIDEO_PROVIDER: mock           # or veo, fal
```

Provider settings are **global** and can only be changed by an **admin**
account (`PUT /api/settings/*`, model scans, probes); other users see
read-only status.

### Cost and abuse controls

| Variable | Default | Effect |
|----------|---------|--------|
| `DAILY_LLM_TURNS_PER_USER` | 200 | Per-user daily LLM calls (turns, War Room parse/steps/chat, batch runs) |
| `DAILY_IMAGE_GENS_PER_USER` / `VIDEO_MAX_PER_USER_PER_DAY` | 20 / 3 | Per-user daily media caps |
| `GLOBAL_DAILY_LLM_CALLS_CAP` | 400 | Service-wide daily breaker (0 disables) |
| `GLOBAL_DAILY_IMAGE_GENS_CAP` / `GLOBAL_DAILY_VIDEO_GENS_CAP` | 60 / 5 | Service-wide media breakers |
| `RATE_LIMIT_LLM_PER_MINUTE` | 12 | Per-user burst limit on LLM-spending routes and sockets |
| `MAX_TURNS_PER_WAR` | 30 | Hard ceiling on resolved turns in one war |
| `MAX_SIMULATION_STEPS` | 40 | Ceiling on War Room steps per run |
| `MAX_REQUEST_BODY_BYTES` | 1 MiB | Larger request bodies get 413 |

### Security behaviour

- Dev guest mode (`/api/auth/dev-guest`) is impossible in production: the
  backend refuses to boot with `DEV_GUEST_MODE=true` and ignores it at runtime.
  Each guest gets an isolated account; guest accounts cannot password-login.
- Logout, password change and password reset revoke previously issued tokens.
- Share links are read-only and revocable (`DELETE /api/wargame/{id}/share`).
- Cookie-authenticated writes from origins outside `CORS_ORIGINS` are rejected.
- WebSockets authenticate with single-use 30-second tickets
  (`POST /api/auth/ws-ticket`); JWTs are never put in socket URLs.
- Admin-set provider settings are stored in Postgres (keys encrypted with
  `SETTINGS_ENCRYPTION_KEY`) and shared by all workers.
- Provider base URLs are re-checked against private/metadata addresses before
  every call; trust local providers explicitly with `OUTBOUND_URL_ALLOWLIST`.
- Migrations run once per deploy (Fly `release_command`; compose `migrate`
  service), never on web-container start.

Production env vars and first-deploy steps: see **Deploy checklist** in
[`docs/STATUS.md`](docs/STATUS.md).

See [`docs/LLM_SETUP.md`](docs/LLM_SETUP.md), [`docs/IMAGE_SETUP.md`](docs/IMAGE_SETUP.md), [`docs/VIDEO_SETUP.md`](docs/VIDEO_SETUP.md).

---

## Development

### Backend
```bash
cd backend
uv sync --frozen --extra dev --extra prod   # Python 3.12 (.python-version); tests import rq/redis/boto3
.venv/bin/ruff check .                      # lint
.venv/bin/python -m pytest tests/ -q        # 1003 tests + 1 skipped (2026-12-13)
```

Backend tests set `TESTING=true` before importing the application and deliberately
ignore local `.env` files. This keeps collection deterministic when a developer's
ignored dotenv contains stale or frontend-only variables.

### Frontend
```bash
cd frontend
npm install
npm run dev                              # dev server on :3000
npm run typecheck && npm run lint        # type check (app + e2e) + lint (0 warnings allowed)
npm test                                 # 228 Jest tests
npm run test:e2e                         # Playwright; see docs/E2E_TEST_PLAN.md
npm run build                            # production build
```

### Smoke tests
```bash
./scripts/smoke-errant-missile.sh        # API pre-check (health + presets + settings)
./scripts/verify-stack.sh                # pytest + tsc (no Docker)
./scripts/docker-smoke.sh                # full Compose up/down (needs Docker + .env)
```

---

## Project Structure

```
├── backend/
│   ├── app/
│   │   ├── prompts/         # Centralized LLM prompt templates
│   │   ├── models/          # game_sessions, game_turns, scenarios, …
│   │   ├── routers/         # wargame, settings, shared, …
│   │   ├── services/        # wargame_master, image_gen, outcome_engine, …
│   │   └── seed/            # wargame_presets.json + 87 datasets
│   └── tests/               # 1003 pytest tests
├── frontend/
│   └── src/
│       ├── app/play/        # Wargame hub + shell
│       ├── app/my-wars/     # Session list + replay
│       ├── app/codex/       # Reference library
│       ├── components/wargame/  # Shell, decisions, AAR, imagery
│       └── hooks/useWargame.ts  # Client state machine
├── docs/
│   ├── WARGAME_MASTER_PLAN.md   # Implementation plan
│   └── SMOKE_ERRANT_MISSILE.md  # E2E smoke checklist
└── scripts/
    └── smoke-errant-missile.sh  # Automated API pre-check
```

---

## Status / roadmap

Work in progress. A large, tested codebase whose core loop has **not yet been proven with a real model end to end**. The plan of record is [`docs/plans/2026-11-13-north-star.md`](docs/plans/2026-11-13-north-star.md) (North Star: games played to the after-action report by someone who then starts a second game).

**Done**
- Turn engine, game shell, presets, Play · Codex · My Wars · Settings navigation
- Image/video pipelines and provider settings (admin-only)
- My Wars replay/branch/share, after-action report, commander stats, tutorial
- Per-turn time budget, retry and clean failure handling; grounding checks that reject and retry ungrounded turns; causal record behind the after-action report (all verified with scripted fake models, not a real one)
- Deterministic Playwright playthrough of a curated scenario to victory and AAR

**Not done yet**
- A recorded full game with a real model, and a ten-turn latency check against the turn budget
- Streaming the game master's output
- Placeholder admin pages; map/turn-transition polish
- A hosted instance people can play

Day-to-day status and known issues: [`docs/STATUS.md`](docs/STATUS.md). Security notes: [`SECURITY.md`](SECURITY.md).

---

## Credits

- **Components by [Rare UI](https://rareui.com)**: tactical WebGL fluid orb used for the escalation and nuclear release gate visualization (`fluid-orb`, Rare UI terms of use). Full list of third-party UI components: [`THIRD_PARTY.md`](THIRD_PARTY.md).
- **Libraries**: [litellm](https://github.com/BerriAI/litellm), [reportlab](https://www.reportlab.com/), [globe.gl](https://github.com/vasturiano/globe.gl), [Leaflet](https://leafletjs.com/), [leaflet.heat](https://github.com/Leaflet/Leaflet.heat).
- **Data** (fetched at runtime or used as references; no raw datasets are bundled): [World Bank Open Data](https://data.worldbank.org/), [ACLED](https://acleddata.com/), [GDELT](https://www.gdeltproject.org/); seed approximations inspired by public [SIPRI](https://www.sipri.org/) and [IISS](https://www.iiss.org/) summaries. Map tiles © [CARTO](https://carto.com/attribution/), © OpenStreetMap contributors, Esri. Licensing details per source: [`docs/DATA_SOURCES.md`](docs/DATA_SOURCES.md).

---

## License

[MIT](LICENSE) © 2026 Harsha Balakrishnan. Third-party components keep their own licenses; see [`THIRD_PARTY.md`](THIRD_PARTY.md) and [`docs/DATA_SOURCES.md`](docs/DATA_SOURCES.md).
