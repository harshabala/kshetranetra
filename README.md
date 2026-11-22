# KshetraNetra

> *"Kshetra" (field/territory) + "Netra" (eye/vision)*

**Turn-based geopolitical wargame** — command a nation, make decisions each turn, watch crises escalate on a tactical map, and finish with an after-action report. Powered by an LLM game master grounded in real-world military data.

![Stack](https://img.shields.io/badge/Next.js_15-black?logo=next.js) ![Stack](https://img.shields.io/badge/FastAPI-009688?logo=fastapi&logoColor=white) ![Stack](https://img.shields.io/badge/PostgreSQL_16-336791?logo=postgresql&logoColor=white) ![Stack](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white) ![Stack](https://img.shields.io/badge/Python_3.12-3776AB?logo=python&logoColor=white) ![Tests](https://img.shields.io/badge/tests-922_backend_%2B_213_frontend-brightgreen)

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
# 1. Start the stack
docker compose up

# 2. Automated API pre-check
./scripts/smoke-errant-missile.sh

# 3. Open the game
open http://localhost:3000/play
```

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

## What It Does

1. **Pick a war** — curated presets (Errant Missile, Taiwan Strait, Kashmir, …) or a custom prompt
2. **Command one side** — India, Pakistan, China, etc.; the LLM controls all other belligerents
3. **Decide each turn** — 3–4 structured choices + optional free-text orders
4. **Watch it unfold** — tactical map highlights, escalation ladder, contextual domain panels (nuclear, cyber, naval)
5. **Finish strong** — after-action report, commander rating, optional cinematic recap
6. **Branch & share** — fork from any turn, replay in My Wars, share a read-only link

The **Codex** (`/codex`) holds 100+ reference pages (forces, treaties, chokepoints, etc.) — useful mid-game, not the primary entry point.

---

## Architecture

```
┌─────────────────────────────────────────────────────────┐
│  Frontend (Next.js 15 + TypeScript + Tailwind)          │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌───────────┐  │
│  │ /play    │ │ Tactical │ │ Domain   │ │ /my-wars  │  │
│  │ Wargame  │ │ Map      │ │ Panels   │ │ Replay    │  │
│  └──────────┘ └──────────┘ └──────────┘ └───────────┘  │
└─────────────────────┬───────────────────────────────────┘
                      │ REST + WebSocket
┌─────────────────────┴───────────────────────────────────┐
│  Backend (FastAPI + SQLAlchemy + litellm)                │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌───────────┐  │
│  │ Wargame  │ │ World    │ │ Image/   │ │ Outcome   │  │
│  │ Master   │ │ State    │ │ Video    │ │ Engine    │  │
│  └──────────┘ └──────────┘ └──────────┘ └───────────┘  │
└─────────────────────┬───────────────────────────────────┘
                      │
┌─────────────────────┴───────────────────────────────────┐
│  PostgreSQL 16 + PostGIS                                │
│  game_sessions / game_turns │ 87 seed datasets           │
└─────────────────────────────────────────────────────────┘
```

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
| Infrastructure | Docker Compose locally, Fly.io in production; healthchecks; migrations as a separate release step |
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
.venv/bin/python -m pytest tests/ -q        # 922 passed, 1 skipped (2026-10-19)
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
npm test                                 # 213 Jest tests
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
│   └── tests/               # 922 pytest tests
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

## Acknowledgements and Credits

- **Components by [Rare UI](https://rareui.com)**: Tactical WebGL fluid orb escalation and nuclear release gate visualization components (`fluid-orb`).

---

## License

Private — all rights reserved. No open-source license file is included in this repository.
