# KshetraNetra

> *"Kshetra" (field/territory) + "Netra" (eye/vision)*

**AI-powered geopolitical war simulation platform** — design conflict scenarios in natural language, watch them unfold on a tactical map in real-time, and analyze outcomes with AI-driven insights.

![Stack](https://img.shields.io/badge/Next.js_14-black?logo=next.js) ![Stack](https://img.shields.io/badge/FastAPI-009688?logo=fastapi&logoColor=white) ![Stack](https://img.shields.io/badge/PostgreSQL_16-336791?logo=postgresql&logoColor=white) ![Stack](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white) ![Stack](https://img.shields.io/badge/Python_3.12-3776AB?logo=python&logoColor=white) ![Tests](https://img.shields.io/badge/tests-142_passing-brightgreen)

---

## What It Does

1. **Describe a scenario** in plain English — *"India-China border escalation in Ladakh with Pakistan joining as a third front"*
2. **AI enriches** your scenario with real-world military data, geopolitical context, and recent news
3. **Watch the simulation unfold** step-by-step on an interactive tactical map with force movements, diplomatic events, and strategic decisions
4. **Chat with the AI** to ask questions, get analysis, or fork the simulation with "what if" scenarios
5. **Export and share** — PDF briefings, HTML replays, shareable links

## Quick Start

```bash
docker compose up
```

| Service | URL |
|---------|-----|
| Frontend | http://localhost:3000 |
| Backend | http://localhost:8000 |
| API Docs | http://localhost:8000/docs |

## Architecture

```
┌─────────────────────────────────────────────────────────┐
│  Frontend (Next.js 14 + TypeScript + Tailwind)          │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌───────────┐  │
│  │ Globe.gl  │ │ Leaflet  │ │ Chat     │ │ Analytics │  │
│  │ Landing   │ │ Tactical │ │ Panel    │ │ Dashboard │  │
│  └──────────┘ └──────────┘ └──────────┘ └───────────┘  │
└─────────────────────┬───────────────────────────────────┘
                      │ REST + WebSocket
┌─────────────────────┴───────────────────────────────────┐
│  Backend (FastAPI + SQLAlchemy + litellm)                │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌───────────┐  │
│  │ Scenario  │ │ World    │ │ Sim      │ │ Research  │  │
│  │ Parser    │ │ State    │ │ Runner   │ │ Agent     │  │
│  └──────────┘ └──────────┘ └──────────┘ └───────────┘  │
└─────────────────────┬───────────────────────────────────┘
                      │
┌─────────────────────┴───────────────────────────────────┐
│  PostgreSQL 16 + PostGIS                                │
│  SCD Type 2 versioning │ 9 Alembic migrations           │
└─────────────────────────────────────────────────────────┘
```

## Capability matrix

| Area | Route | Live data | Auth | Notes |
|------|-------|-----------|------|-------|
| War Room | `/war-room` | Yes | JWT | Full LLM simulation pipeline |
| Scenarios | `/scenarios` | Yes | JWT | Create, clone, playback |
| Tactical map | `/map` | Yes | JWT | Layers, drawings, heatmap |
| Intel / ORBAT | `/intel`, `/orbat` | Partial | JWT | Seed fallback when API empty (DEMO DATA badge) |
| Analytics | `/analytics` | Yes | JWT | Tenant-scoped overview |
| Shared briefing | `/shared/[token]` | Yes | Public | Read-only link |
| Admin | `/admin` | Yes | Admin | Ingestion refresh, bulk ops |
| Help | `/help` | — | — | Operator guide + matrix |
| Onboarding | `/onboarding` | — | JWT | Account → engine → War Room |
| System health | `/system/health` | Yes | JWT | API, DB, LLM, ingestion sample |

See also [http://localhost:3000/help](http://localhost:3000/help) when the frontend is running.

## Features

### Simulation Engine
- Natural language scenario creation with AI parsing
- 4 LLM agents: Scenario Parser, World State Builder, Simulation Runner, Research Agent
- Provider-agnostic LLM via [litellm](https://github.com/BerriAI/litellm) (Claude, OpenAI, Ollama, vLLM)
- Mid-simulation forking — ask "what if?" and branch into alternate timelines
- Operator tempo/intensity controls for simulation pacing

### Tactical Map
- Interactive Leaflet map with dark tactical tiles + Terraink terrain
- Heatmap overlay showing conflict event density
- Force position, supply line, and air defense zone layers (backend-driven)
- Collaborative annotations — pin notes on the map, synced in real-time
- Drawing tools — polygons, lines, rectangles, circles with color picker
- Event filtering, search, and type-based categorization

### Data Pipeline
- World Bank economic indicators (GDP, population, military spending)
- GDELT/ACLED conflict event feeds
- News context adapter (headline summarization)
- SIPRI arms transfers and IISS Military Balance data
- SCD Type 2 versioning — enrichment data is never lost, always versioned
- Admin refresh API with background scheduler

### Export & Sharing
- PDF briefings (HUD-styled dark theme via reportlab)
- Markdown reports
- Self-contained HTML replay files (offline, no dependencies)
- Shareable public briefing links

### Analytics
- Dashboard with event type breakdowns, status charts, country rankings
- Multi-scenario comparison (side-by-side analysis)
- Branch comparison (shared vs divergent events)

### UX
- Top Gun Maverick / Modern Warfare HUD aesthetic
- 3D globe landing page (globe.gl) with cinematic theater transition
- Ctrl+K command palette with fuzzy search
- Notification center with history
- 4-step guided onboarding
- Mobile-responsive layout
- Scenario templates (5 builtin + custom)

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | Next.js 14, TypeScript, Tailwind CSS, globe.gl, Leaflet, leaflet.heat |
| Backend | Python 3.12, FastAPI, SQLAlchemy 2.0, litellm, reportlab |
| Database | PostgreSQL 16 + PostGIS, Alembic migrations |
| Infrastructure | Docker Compose, healthchecks, migration-first startup |
| LLM | Provider-agnostic — Claude, OpenAI, Ollama, or any litellm-supported model |

## Configuration

LLM provider is configured via environment variables in `docker-compose.yml`:

```yaml
environment:
  LLM_PROVIDER: ollama          # or "anthropic", "openai"
  LLM_MODEL: llama3.1           # or "claude-sonnet-4-20250514", "gpt-4o"
  LLM_API_KEY: ""               # required for cloud providers
```

Data enrichment (disabled by default):
```yaml
  ENABLE_EXTERNAL_ENRICHMENT: "true"
  ENABLE_COUNTRY_METRICS_REFRESH: "true"
  ENABLE_NEWS_CONTEXT: "true"
  ENABLE_CONFLICT_CONTEXT: "true"
```

## Development

### Backend
```bash
cd backend
python3.12 -m venv .venv
.venv/bin/pip install -e ".[dev]"
.venv/bin/python -m pytest tests/ -v    # 142 tests
```

### Frontend
```bash
cd frontend
npm install
npm run dev                              # dev server on :3000
./node_modules/.bin/tsc --noEmit         # type check
npm run build                            # production build
```

## Project Structure

```
├── backend/
│   ├── app/
│   │   ├── models/          # SQLAlchemy models (12 tables)
│   │   ├── routers/         # FastAPI endpoints (11 routers)
│   │   ├── schemas/         # Pydantic request/response schemas
│   │   ├── services/        # Business logic + LLM agents
│   │   │   └── ingestion/   # External data adapters
│   │   ├── seed/            # Initial country + template data
│   │   └── ws/              # WebSocket handlers
│   ├── alembic/             # Database migrations
│   └── tests/               # 142 pytest tests
├── frontend/
│   └── src/
│       ├── app/             # Next.js pages (8 routes)
│       ├── components/      # React components (25+)
│       ├── hooks/           # Custom hooks (WebSocket, toasts, notifications)
│       └── lib/             # API client, types, utilities
├── docs/                    # Architecture, status, handoff docs
└── docker-compose.yml       # One-command startup
```

## License

Private — all rights reserved.
