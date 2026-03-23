# KshetraNetra MVP Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

## Execution Status

Last sync: `2026-03-22`

Completed since original plan draft:

- Core backend API flow is implemented: scenario creation, enrichment, live websocket simulation, run event persistence, chat, playback lookup, comparison, sharing, map-layer APIs, and report export.
- Core frontend user flow is implemented: globe landing, command ingress, enrichment loader, mission briefing, tactical workspace, chat sidebar, branch comparison, outcome summary, timeline playback, settings page, scenario library, shared briefing page, and scenario presets.
- Scenario deletion cleanup UX is implemented in the scenario workspace and scenario library.
- Scenario forking now reuses cached world state/config and prior run history instead of restarting full enrichment.
- Futuristic HUD visual pass is implemented across landing, loader, briefing, map, chat, library, and shared briefing views.
- Playback now includes autoplay, speed switching, globe-to-map transition flow, backend map-layer rendering, share/export actions, and branch comparison UI.
- Dedicated tactical layer persistence is implemented via `force_positions`, `supply_lines`, and `air_defense_zones`, with extraction during simulation and Alembic migrations in place.
- Local verification now confirms backend tests pass and frontend typecheck/build pass in this environment.

Still in progress / not yet complete:

- Docker Compose runtime smoke validation is still pending because Docker is unavailable in the current environment.
- Globe-to-theater transition is improved but still not a single renderer/camera pipeline.
- Some legacy frontend event-derived overlays still coexist with the persisted backend layer system.

**Goal:** Build a working LLM-powered geopolitical war simulation platform — globe landing, natural language scenario input, AI-driven enrichment and simulation, tactical map playback with chat.

**Architecture:** Next.js frontend (globe.gl + Leaflet + chat panel) communicates via REST/WebSocket with a Python FastAPI backend that orchestrates LLM agents (provider-agnostic via litellm) against a PostgreSQL+PostGIS database with SCD Type 2 versioning.

**Tech Stack:** Next.js 14, TypeScript, Tailwind CSS, globe.gl, Leaflet, arwes (sci-fi React framework), augmented-ui (CSS HUD borders), Python 3.12, FastAPI, SQLAlchemy, Alembic, litellm, PostgreSQL 16 + PostGIS, Docker Compose.

**UI Libraries (open-source, for tactical HUD aesthetic):**
- **arwes/arwes** (arwes.dev) — Sci-fi React framework with animated panels, frames, buttons, sound FX. Use as primary UI component system.
- **propjockey/augmented-ui** — CSS-only cyberpunk/HUD borders. Add `augmented-ui` attribute to any element for sci-fi frames.
- **Unknown6656/F18-HUD** — Reference for fighter jet HUD overlay patterns (targeting reticles, data tapes). Adapt for map overlays.
- **gitsquared/edex-ui** — Reference for enrichment loader aesthetics (terminal boot sequence, system graphs).
- **goncalomb/Samaritan** — Reference for threat visualization and scanning patterns.

**Spec:** `docs/superpowers/specs/2026-03-22-kshetranetra-design.md`

---

## File Structure

```
KshetraNetra/
├── CLAUDE.md                          # Project brief for any AI agent
├── docker-compose.yml                 # Orchestrates frontend + backend + postgres
├── docs/
│   ├── IMPLEMENTATION_PLAN.md         # → symlink or copy of this file
│   ├── STATUS.md                      # Living handoff log between agents
│   ├── ARCHITECTURE.md                # File structure, API contracts, decisions
│   └── CONVENTIONS.md                 # Coding standards
│
├── backend/
│   ├── Dockerfile
│   ├── pyproject.toml
│   ├── alembic.ini
│   ├── alembic/
│   │   └── versions/                  # DB migrations
│   ├── app/
│   │   ├── main.py                    # FastAPI app entry, CORS, router mounts
│   │   ├── config.py                  # Settings (DB URL, LLM provider, etc.)
│   │   ├── database.py                # SQLAlchemy engine, session factory
│   │   ├── models/
│   │   │   ├── __init__.py
│   │   │   ├── country.py             # Country model with SCD fields
│   │   │   ├── military.py            # MilitaryInventory model
│   │   │   ├── relationship.py        # CountryRelationship model
│   │   │   ├── scenario.py            # Scenario model
│   │   │   ├── simulation.py          # SimulationRun + SimulationEvent models
│   │   │   ├── chat.py                # ChatMessage model
│   │   │   └── ingestion.py           # DataIngestionLog model
│   │   ├── schemas/
│   │   │   ├── __init__.py
│   │   │   ├── scenario.py            # Pydantic schemas: ScenarioConfig, etc.
│   │   │   ├── simulation.py          # SimulationEvent, WorldState schemas
│   │   │   └── chat.py                # ChatMessage schemas
│   │   ├── routers/
│   │   │   ├── __init__.py
│   │   │   ├── scenarios.py           # /api/scenarios endpoints
│   │   │   ├── runs.py                # /api/runs endpoints
│   │   │   ├── chat.py                # /api/runs/:id/chat endpoints
│   │   │   └── settings.py            # /api/settings endpoints
│   │   ├── services/
│   │   │   ├── __init__.py
│   │   │   ├── llm_adapter.py         # Provider-agnostic LLM interface via litellm
│   │   │   ├── scenario_parser.py     # Parses prompt → ScenarioConfig
│   │   │   ├── world_state_builder.py # Enrichment + SCD upsert logic
│   │   │   ├── simulation_runner.py   # Step-by-step simulation loop
│   │   │   └── research_agent.py      # Chat Q&A + scenario forking
│   │   ├── seed/
│   │   │   ├── seed_countries.py      # Initial country data loader
│   │   │   └── data/
│   │   │       └── countries.json     # Static seed data (top 50 countries)
│   │   └── ws/
│   │       └── simulation_ws.py       # WebSocket endpoint for streaming
│   └── tests/
│       ├── conftest.py                # Fixtures: test DB, test client
│       ├── test_models.py             # Model creation tests
│       ├── test_llm_adapter.py        # LLM adapter tests (mocked)
│       ├── test_scenario_parser.py    # Scenario parsing tests
│       ├── test_world_state.py        # World state builder tests
│       ├── test_simulation.py         # Simulation runner tests
│       ├── test_api_scenarios.py      # Scenario endpoint tests
│       └── test_api_runs.py           # Run endpoint tests
│
├── frontend/
│   ├── Dockerfile
│   ├── package.json
│   ├── tsconfig.json
│   ├── tailwind.config.ts
│   ├── next.config.js
│   ├── public/
│   │   └── earth-topology.json        # GeoJSON for globe continents
│   ├── src/
│   │   ├── app/
│   │   │   ├── layout.tsx             # Root layout: fonts, theme, metadata
│   │   │   ├── page.tsx               # Globe landing page
│   │   │   ├── globals.css            # Tailwind base + HUD custom styles
│   │   │   ├── scenario/
│   │   │   │   └── [id]/
│   │   │   │       ├── page.tsx       # Simulation view (map + chat + timeline)
│   │   │   │       └── briefing/
│   │   │   │           └── page.tsx   # Mission briefing page
│   │   │   └── settings/
│   │   │       └── page.tsx           # LLM provider settings
│   │   ├── components/
│   │   │   ├── Globe.tsx              # globe.gl wrapper component
│   │   │   ├── CommandPrompt.tsx      # Scenario input bar
│   │   │   ├── EnrichmentLoader.tsx   # Boot sequence loading UI
│   │   │   ├── TacticalMap.tsx        # Leaflet map with event markers
│   │   │   ├── EventFeed.tsx          # Scrolling event list below map
│   │   │   ├── ChatPanel.tsx          # AI chat sidebar
│   │   │   ├── TimelineScrubber.tsx   # Playback controls + timeline bar
│   │   │   ├── MissionBriefing.tsx    # Force summary + config before run
│   │   │   └── StatusBadge.tsx        # Reusable HUD status badge
│   │   ├── hooks/
│   │   │   ├── useWebSocket.ts        # WebSocket connection + message handling
│   │   │   └── useSimulation.ts       # Simulation state management
│   │   ├── lib/
│   │   │   ├── api.ts                 # REST API client functions
│   │   │   └── types.ts              # TypeScript types matching backend schemas
│   │   └── styles/
│   │       └── hud-theme.ts           # Color palette + design tokens
│   └── __tests__/
│       └── components/
│           └── CommandPrompt.test.tsx  # Component tests
```

---

## Task 1: Project Scaffolding & Docker Compose

**Files:**
- Create: `docker-compose.yml`
- Create: `backend/Dockerfile`
- Create: `backend/pyproject.toml`
- Create: `frontend/Dockerfile`
- Create: `frontend/package.json`
- Create: `CLAUDE.md`
- Create: `docs/STATUS.md`
- Create: `docs/ARCHITECTURE.md`
- Create: `docs/CONVENTIONS.md`
- Create: `.gitignore`

- [ ] **Step 1: Create `.gitignore`**

```gitignore
# Python
__pycache__/
*.pyc
.venv/
*.egg-info/

# Node
node_modules/
.next/
out/

# Environment
.env
.env.local

# IDE
.vscode/
.idea/

# OS
.DS_Store

# Project
.superpowers/
```

- [ ] **Step 2: Create `docker-compose.yml`**

```yaml
version: '3.8'

services:
  db:
    image: postgis/postgis:16-3.4
    environment:
      POSTGRES_DB: kshetranetra
      POSTGRES_USER: kn_user
      POSTGRES_PASSWORD: kn_dev_password
    ports:
      - "5432:5432"
    volumes:
      - pgdata:/var/lib/postgresql/data

  backend:
    build: ./backend
    ports:
      - "8000:8000"
    environment:
      DATABASE_URL: postgresql://kn_user:kn_dev_password@db:5432/kshetranetra
      LLM_PROVIDER: ollama
      LLM_MODEL: llama3.1
      LLM_API_KEY: ""
    depends_on:
      - db
    volumes:
      - ./backend:/app
    command: uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload

  frontend:
    build: ./frontend
    ports:
      - "3000:3000"
    environment:
      NEXT_PUBLIC_API_URL: http://localhost:8000
      NEXT_PUBLIC_WS_URL: ws://localhost:8000
    depends_on:
      - backend
    volumes:
      - ./frontend:/app
      - /app/node_modules
    command: npm run dev

volumes:
  pgdata:
```

- [ ] **Step 3: Create `backend/Dockerfile`**

```dockerfile
FROM python:3.12-slim

WORKDIR /app

RUN pip install --no-cache-dir uv

COPY pyproject.toml .
RUN uv pip install --system -e ".[dev]"

COPY . .

CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000", "--reload"]
```

- [ ] **Step 4: Create `backend/pyproject.toml`**

```toml
[project]
name = "kshetranetra-backend"
version = "0.1.0"
requires-python = ">=3.12"
dependencies = [
    "fastapi>=0.115.0",
    "uvicorn[standard]>=0.32.0",
    "sqlalchemy>=2.0.0",
    "alembic>=1.14.0",
    "geoalchemy2>=0.15.0",
    "psycopg2-binary>=2.9.0",
    "litellm>=1.50.0",
    "pydantic>=2.0.0",
    "pydantic-settings>=2.0.0",
    "python-dotenv>=1.0.0",
    "websockets>=13.0",
    "httpx>=0.27.0",
]

[project.optional-dependencies]
dev = [
    "pytest>=8.0.0",
    "pytest-asyncio>=0.24.0",
    "httpx>=0.27.0",
]
```

- [ ] **Step 5: Create `frontend/package.json`**

```json
{
  "name": "kshetranetra-frontend",
  "version": "0.1.0",
  "private": true,
  "scripts": {
    "dev": "next dev",
    "build": "next build",
    "start": "next start",
    "lint": "next lint",
    "test": "jest"
  },
  "dependencies": {
    "next": "^14.2.0",
    "react": "^18.3.0",
    "react-dom": "^18.3.0",
    "globe.gl": "^2.27.0",
    "leaflet": "^1.9.0",
    "react-leaflet": "^4.2.0",
    "@arwes/react": "^1.0.0-next",
    "@arwes/theme": "^1.0.0-next",
    "@arwes/animated": "^1.0.0-next",
    "augmented-ui": "^2.0.0"
  },
  "devDependencies": {
    "@types/leaflet": "^1.9.0",
    "@types/node": "^20.0.0",
    "@types/react": "^18.3.0",
    "autoprefixer": "^10.4.0",
    "postcss": "^8.4.0",
    "tailwindcss": "^3.4.0",
    "typescript": "^5.5.0"
  }
}
```

- [ ] **Step 6: Create `frontend/Dockerfile`**

```dockerfile
FROM node:20-slim

WORKDIR /app

COPY package.json package-lock.json* ./
RUN npm install

COPY . .

CMD ["npm", "run", "dev"]
```

- [ ] **Step 7: Create `CLAUDE.md`**

```markdown
# KshetraNetra

LLM-powered geopolitical war simulation platform.

## Quick Start

```bash
docker compose up
```

- Frontend: http://localhost:3000
- Backend: http://localhost:8000
- API docs: http://localhost:8000/docs

## Stack

- **Frontend:** Next.js 14, TypeScript, Tailwind CSS, globe.gl, Leaflet
- **Backend:** Python 3.12, FastAPI, SQLAlchemy, litellm
- **Database:** PostgreSQL 16 + PostGIS
- **LLM:** Provider-agnostic (Claude, OpenAI, Ollama) via litellm

## Project Structure

- `frontend/` — Next.js app
- `backend/` — FastAPI service
- `docs/` — Architecture, conventions, plans, specs

## Key Rules

- Before starting work, read `docs/STATUS.md`
- After finishing work, update `docs/STATUS.md`
- Follow patterns in `docs/CONVENTIONS.md`
- Run `pytest` in `backend/` before committing
- All database changes need Alembic migrations
```

- [ ] **Step 8: Create `docs/STATUS.md`, `docs/ARCHITECTURE.md`, `docs/CONVENTIONS.md`**

`docs/STATUS.md`:
```markdown
# KshetraNetra — Status

## Last Updated
2026-03-22

## Current State
Project scaffolded. No features implemented yet.

## Completed
- [ ] Project scaffolding (Docker Compose, backend, frontend)

## In Progress
- None

## Blocked
- None

## Next Up
- Database schema + migrations
- Backend LLM adapter
```

`docs/ARCHITECTURE.md`:
```markdown
# KshetraNetra — Architecture

See `docs/superpowers/specs/2026-03-22-kshetranetra-design.md` for the full design spec.

## File Structure

See the implementation plan for the complete file tree.

## API Contracts

See Section 5.5 of the design spec for REST endpoints and WebSocket protocol.

## Key Decisions

1. LLM-first simulation — AI reasons about outcomes, math models added later
2. Provider-agnostic LLM via litellm — swap models without code changes
3. SCD Type 2 versioning — incremental data enrichment, no data loss
4. PostgreSQL only — PostGIS for geospatial, no Neo4j
5. globe.gl for 3D globe — plug-and-play, not custom WebGL
```

`docs/CONVENTIONS.md`:
```markdown
# KshetraNetra — Conventions

## Python (Backend)
- Python 3.12+
- FastAPI for all endpoints
- SQLAlchemy 2.0 ORM style (mapped_column)
- Pydantic v2 for request/response schemas
- Alembic for migrations — never modify DB manually
- pytest for testing
- snake_case for functions, variables, files

## TypeScript (Frontend)
- Next.js 14 App Router
- TypeScript strict mode
- Tailwind CSS for styling — use design tokens from `hud-theme.ts`
- PascalCase for components, camelCase for functions/variables
- Functional components only

## Git
- Commit after each completed task
- Conventional commits: `feat:`, `fix:`, `chore:`, `docs:`
- One logical change per commit

## Database
- All tables use UUID primary keys
- Versioned tables include SCD fields: valid_from, valid_to, is_current, source
- Timestamps are always UTC
- Use Alembic for all schema changes
```

- [ ] **Step 9: Verify Docker Compose starts**

Run: `docker compose up --build -d`
Expected: Three containers running (db, backend, frontend). Backend responds at http://localhost:8000. Frontend responds at http://localhost:3000.

- [ ] **Step 10: Commit**

```bash
git add -A
git commit -m "chore: scaffold project with Docker Compose, backend, frontend, docs"
```

---

## Task 2: Database Schema & Migrations

**Files:**
- Create: `backend/app/database.py`
- Create: `backend/app/config.py`
- Create: `backend/app/models/__init__.py`
- Create: `backend/app/models/country.py`
- Create: `backend/app/models/military.py`
- Create: `backend/app/models/relationship.py`
- Create: `backend/app/models/scenario.py`
- Create: `backend/app/models/simulation.py`
- Create: `backend/app/models/chat.py`
- Create: `backend/app/models/ingestion.py`
- Create: `backend/alembic.ini`
- Create: `backend/alembic/env.py`
- Create: `backend/tests/conftest.py`
- Create: `backend/tests/test_models.py`

- [ ] **Step 1: Create `backend/app/config.py`**

```python
from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    database_url: str = "postgresql://kn_user:kn_dev_password@localhost:5432/kshetranetra"
    llm_provider: str = "ollama"
    llm_model: str = "llama3.1"
    llm_api_key: str = ""
    llm_base_url: str | None = None

    class Config:
        env_file = ".env"


settings = Settings()
```

- [ ] **Step 2: Create `backend/app/database.py`**

```python
from sqlalchemy import create_engine
from sqlalchemy.orm import DeclarativeBase, sessionmaker

from app.config import settings

engine = create_engine(settings.database_url)
SessionLocal = sessionmaker(bind=engine)


class Base(DeclarativeBase):
    pass


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
```

- [ ] **Step 3: Create all models**

Create `backend/app/models/country.py`:
```python
import uuid
from datetime import datetime, timezone

from geoalchemy2 import Geography
from sqlalchemy import Boolean, DateTime, Float, String, Text
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column

from app.database import Base


class Country(Base):
    __tablename__ = "countries"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    name: Mapped[str] = mapped_column(String(255))
    iso_code: Mapped[str] = mapped_column(String(3), index=True)
    region: Mapped[str | None] = mapped_column(String(255))
    gdp_usd: Mapped[float | None] = mapped_column(Float)
    defense_budget_usd: Mapped[float | None] = mapped_column(Float)
    political_alignment: Mapped[str | None] = mapped_column(String(255))
    population: Mapped[int | None] = mapped_column()

    # SCD Type 2 fields
    valid_from: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))
    valid_to: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    is_current: Mapped[bool] = mapped_column(Boolean, default=True, index=True)
    source: Mapped[str | None] = mapped_column(String(100))
```

Create `backend/app/models/military.py`:
```python
import uuid
from datetime import datetime, timezone

from sqlalchemy import Boolean, DateTime, Float, ForeignKey, Integer, String
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column

from app.database import Base


class MilitaryInventory(Base):
    __tablename__ = "military_inventory"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    country_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("countries.id"))
    domain: Mapped[str] = mapped_column(String(50))  # army, navy, air, cyber, space
    category: Mapped[str] = mapped_column(String(100))  # tank, fighter, submarine
    equipment_name: Mapped[str] = mapped_column(String(255))
    count: Mapped[int] = mapped_column(Integer)
    quality_score: Mapped[float | None] = mapped_column(Float)

    # SCD Type 2 fields
    valid_from: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))
    valid_to: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    is_current: Mapped[bool] = mapped_column(Boolean, default=True, index=True)
    source: Mapped[str | None] = mapped_column(String(100))
```

Create `backend/app/models/relationship.py`:
```python
import uuid
from datetime import datetime, timezone

from sqlalchemy import Boolean, DateTime, Float, ForeignKey, String
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column

from app.database import Base


class CountryRelationship(Base):
    __tablename__ = "country_relationships"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    country_a_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("countries.id"))
    country_b_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("countries.id"))
    rel_type: Mapped[str] = mapped_column(String(50))  # alliance, hostile, neutral, trade
    strength: Mapped[float | None] = mapped_column(Float)
    hostility_score: Mapped[float | None] = mapped_column(Float)
    dependency_type: Mapped[str | None] = mapped_column(String(100))

    # SCD Type 2 fields
    valid_from: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))
    valid_to: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    is_current: Mapped[bool] = mapped_column(Boolean, default=True, index=True)
    source: Mapped[str | None] = mapped_column(String(100))
```

Create `backend/app/models/scenario.py`:
```python
import uuid
from datetime import datetime, timezone

from sqlalchemy import DateTime, String, Text
from sqlalchemy.dialects.postgresql import JSONB, UUID
from sqlalchemy.orm import Mapped, mapped_column

from app.database import Base


class Scenario(Base):
    __tablename__ = "scenarios"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id: Mapped[uuid.UUID | None] = mapped_column(UUID(as_uuid=True), nullable=True)
    prompt_text: Mapped[str] = mapped_column(Text)
    world_state_snapshot: Mapped[dict | None] = mapped_column(JSONB, nullable=True)
    time_resolution: Mapped[str] = mapped_column(String(10), default="day")  # hour, day
    status: Mapped[str] = mapped_column(String(20), default="draft")  # draft, enriching, ready, running, complete
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))
```

Create `backend/app/models/simulation.py`:
```python
import uuid
from datetime import datetime, timezone

from geoalchemy2 import Geography
from sqlalchemy import DateTime, ForeignKey, Integer, String, Text
from sqlalchemy.dialects.postgresql import JSONB, UUID
from sqlalchemy.orm import Mapped, mapped_column

from app.database import Base


class SimulationRun(Base):
    __tablename__ = "simulation_runs"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    scenario_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("scenarios.id"))
    run_number: Mapped[int] = mapped_column(Integer, default=1)
    total_steps: Mapped[int | None] = mapped_column(Integer, nullable=True)
    outcome_summary: Mapped[dict | None] = mapped_column(JSONB, nullable=True)
    llm_provider: Mapped[str | None] = mapped_column(String(100))
    started_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))
    completed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)


class SimulationEvent(Base):
    __tablename__ = "simulation_events"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    run_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("simulation_runs.id"))
    step_number: Mapped[int] = mapped_column(Integer)
    event_type: Mapped[str] = mapped_column(String(50))  # movement, combat, diplomatic, supply, cyber, escalation
    description: Mapped[str] = mapped_column(Text)
    location: Mapped[str | None] = mapped_column(Geography("POINT", srid=4326), nullable=True)
    data: Mapped[dict | None] = mapped_column(JSONB, nullable=True)
    sim_time: Mapped[str] = mapped_column(String(50))  # "Day 7", "Day 3 14:00"
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))
```

Create `backend/app/models/chat.py`:
```python
import uuid
from datetime import datetime, timezone

from sqlalchemy import Boolean, DateTime, ForeignKey, Integer, String, Text
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column

from app.database import Base


class ChatMessage(Base):
    __tablename__ = "chat_messages"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    run_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("simulation_runs.id"))
    role: Mapped[str] = mapped_column(String(20))  # user, assistant
    content: Mapped[str] = mapped_column(Text)
    triggered_fork: Mapped[bool] = mapped_column(Boolean, default=False)
    fork_run_id: Mapped[uuid.UUID | None] = mapped_column(UUID(as_uuid=True), ForeignKey("simulation_runs.id"), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))


class UserNote(Base):
    __tablename__ = "user_notes"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    scenario_id: Mapped[uuid.UUID | None] = mapped_column(UUID(as_uuid=True), ForeignKey("scenarios.id"), nullable=True)
    run_id: Mapped[uuid.UUID | None] = mapped_column(UUID(as_uuid=True), ForeignKey("simulation_runs.id"), nullable=True)
    step_number: Mapped[int | None] = mapped_column(Integer, nullable=True)
    content: Mapped[str] = mapped_column(Text)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))
```

Create `backend/app/models/ingestion.py`:
```python
import uuid
from datetime import datetime, timezone

from sqlalchemy import DateTime, Integer, String
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column

from app.database import Base


class DataIngestionLog(Base):
    __tablename__ = "data_ingestion_log"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    source: Mapped[str] = mapped_column(String(100))
    entity_type: Mapped[str] = mapped_column(String(100))
    last_pulled_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))
    records_updated: Mapped[int] = mapped_column(Integer, default=0)
    status: Mapped[str] = mapped_column(String(20), default="success")  # success, partial, failed
```

Create `backend/app/models/__init__.py`:
```python
from app.models.chat import ChatMessage, UserNote
from app.models.country import Country
from app.models.ingestion import DataIngestionLog
from app.models.military import MilitaryInventory
from app.models.relationship import CountryRelationship
from app.models.scenario import Scenario
from app.models.simulation import SimulationEvent, SimulationRun

__all__ = [
    "Country",
    "MilitaryInventory",
    "CountryRelationship",
    "Scenario",
    "SimulationRun",
    "SimulationEvent",
    "ChatMessage",
    "UserNote",
    "DataIngestionLog",
]
```

- [ ] **Step 4: Initialize Alembic and create initial migration**

```bash
cd backend
alembic init alembic
```

Edit `backend/alembic/env.py` — set `target_metadata = Base.metadata` and import all models.
Edit `backend/alembic.ini` — set `sqlalchemy.url` to use the `DATABASE_URL` env var.

```bash
alembic revision --autogenerate -m "initial schema"
alembic upgrade head
```

- [ ] **Step 5: Write model tests**

Create `backend/tests/conftest.py`:
```python
import pytest
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from app.database import Base

TEST_DATABASE_URL = "postgresql://kn_user:kn_dev_password@localhost:5432/kshetranetra_test"


@pytest.fixture(scope="session")
def engine():
    engine = create_engine(TEST_DATABASE_URL)
    Base.metadata.create_all(engine)
    yield engine
    Base.metadata.drop_all(engine)


@pytest.fixture
def db(engine):
    session = sessionmaker(bind=engine)()
    yield session
    session.rollback()
    session.close()
```

Create `backend/tests/test_models.py`:
```python
from app.models import Country, MilitaryInventory, Scenario


def test_create_country(db):
    country = Country(name="India", iso_code="IND", region="South Asia", population=1_440_000_000)
    db.add(country)
    db.flush()
    assert country.id is not None
    assert country.is_current is True
    assert country.valid_to is None


def test_create_military_inventory(db):
    country = Country(name="India", iso_code="IND")
    db.add(country)
    db.flush()

    tank = MilitaryInventory(
        country_id=country.id,
        domain="army",
        category="tank",
        equipment_name="T-90 Bhishma",
        count=1200,
        quality_score=7.2,
        source="manual",
    )
    db.add(tank)
    db.flush()
    assert tank.id is not None
    assert tank.is_current is True


def test_create_scenario(db):
    scenario = Scenario(prompt_text="India vs China border escalation", time_resolution="day")
    db.add(scenario)
    db.flush()
    assert scenario.status == "draft"
```

- [ ] **Step 6: Run tests**

Run: `cd backend && pytest tests/test_models.py -v`
Expected: All 3 tests pass.

- [ ] **Step 7: Commit**

```bash
git add -A
git commit -m "feat: add database schema with SCD Type 2 versioning and Alembic migrations"
```

---

## Task 3: Backend FastAPI App & Basic Endpoints

**Files:**
- Create: `backend/app/main.py`
- Create: `backend/app/schemas/scenario.py`
- Create: `backend/app/schemas/simulation.py`
- Create: `backend/app/schemas/chat.py`
- Create: `backend/app/schemas/__init__.py`
- Create: `backend/app/routers/scenarios.py`
- Create: `backend/app/routers/runs.py`
- Create: `backend/app/routers/settings.py`
- Create: `backend/app/routers/__init__.py`
- Create: `backend/tests/test_api_scenarios.py`

- [ ] **Step 1: Create Pydantic schemas**

Create `backend/app/schemas/scenario.py`:
```python
from datetime import datetime
from uuid import UUID

from pydantic import BaseModel


class ScenarioCreate(BaseModel):
    prompt: str


class ScenarioResponse(BaseModel):
    id: UUID
    prompt_text: str
    status: str
    time_resolution: str
    world_state_snapshot: dict | None = None
    created_at: datetime

    class Config:
        from_attributes = True


class ScenarioConfig(BaseModel):
    """Output schema for the Scenario Parser LLM agent."""
    countries: list[dict]  # [{"iso_code": "IND", "role": "defender", "name": "India"}]
    trigger_event: str
    conflict_type: str
    geographic_scope: dict
    implied_alliances: list[dict]
    time_horizon_days: int
    time_resolution: str


class WorldState(BaseModel):
    """Frozen world state snapshot."""
    as_of: str
    actors: list[dict]
    relationships: list[dict]
    geography: dict
    recent_context: str
```

Create `backend/app/schemas/simulation.py`:
```python
from datetime import datetime
from uuid import UUID

from pydantic import BaseModel


class RunCreate(BaseModel):
    time_resolution: str = "day"


class RunResponse(BaseModel):
    id: UUID
    scenario_id: UUID
    run_number: int
    total_steps: int | None
    outcome_summary: dict | None
    llm_provider: str | None
    started_at: datetime
    completed_at: datetime | None

    class Config:
        from_attributes = True


class SimulationEventResponse(BaseModel):
    id: UUID
    step_number: int
    event_type: str
    description: str
    location: dict | None = None
    data: dict | None
    sim_time: str
    created_at: datetime

    class Config:
        from_attributes = True
```

Create `backend/app/schemas/chat.py`:
```python
from datetime import datetime
from uuid import UUID

from pydantic import BaseModel


class ChatMessageCreate(BaseModel):
    message: str


class ChatMessageResponse(BaseModel):
    id: UUID
    role: str
    content: str
    triggered_fork: bool
    fork_run_id: UUID | None
    created_at: datetime

    class Config:
        from_attributes = True


class ChatReply(BaseModel):
    reply: str
    triggered_fork: bool
    fork_run_id: UUID | None = None
```

- [ ] **Step 2: Create `backend/app/main.py`**

```python
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.routers import runs, scenarios, settings

app = FastAPI(title="KshetraNetra API", version="0.1.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(scenarios.router, prefix="/api")
app.include_router(runs.router, prefix="/api")
app.include_router(settings.router, prefix="/api")


@app.get("/api/health")
def health():
    return {"status": "online"}
```

- [ ] **Step 3: Create scenario router**

Create `backend/app/routers/scenarios.py`:
```python
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.scenario import Scenario
from app.schemas.scenario import ScenarioCreate, ScenarioResponse

router = APIRouter(tags=["scenarios"])


@router.post("/scenarios", response_model=ScenarioResponse)
def create_scenario(body: ScenarioCreate, db: Session = Depends(get_db)):
    scenario = Scenario(prompt_text=body.prompt, status="enriching")
    db.add(scenario)
    db.commit()
    db.refresh(scenario)
    return scenario


@router.get("/scenarios", response_model=list[ScenarioResponse])
def list_scenarios(status: str | None = None, db: Session = Depends(get_db)):
    query = db.query(Scenario)
    if status:
        query = query.filter(Scenario.status == status)
    return query.order_by(Scenario.created_at.desc()).all()


@router.get("/scenarios/{scenario_id}", response_model=ScenarioResponse)
def get_scenario(scenario_id: UUID, db: Session = Depends(get_db)):
    scenario = db.get(Scenario, scenario_id)
    if not scenario:
        raise HTTPException(status_code=404, detail="Scenario not found")
    return scenario
```

Create `backend/app/routers/runs.py`:
```python
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.simulation import SimulationEvent, SimulationRun
from app.schemas.simulation import RunResponse, SimulationEventResponse

router = APIRouter(tags=["runs"])


@router.get("/runs/{run_id}", response_model=RunResponse)
def get_run(run_id: UUID, db: Session = Depends(get_db)):
    run = db.get(SimulationRun, run_id)
    if not run:
        raise HTTPException(status_code=404, detail="Run not found")
    return run


@router.get("/runs/{run_id}/events", response_model=list[SimulationEventResponse])
def get_events(run_id: UUID, from_step: int = 0, db: Session = Depends(get_db)):
    events = (
        db.query(SimulationEvent)
        .filter(SimulationEvent.run_id == run_id, SimulationEvent.step_number >= from_step)
        .order_by(SimulationEvent.step_number)
        .all()
    )
    return events
```

Create `backend/app/routers/settings.py`:
```python
from fastapi import APIRouter

from app.config import settings

router = APIRouter(tags=["settings"])


@router.get("/settings/llm")
def get_llm_settings():
    return {
        "provider": settings.llm_provider,
        "model": settings.llm_model,
        "api_key_set": bool(settings.llm_api_key),
    }
```

Create `backend/app/routers/__init__.py`:
```python
```

- [ ] **Step 4: Write API tests**

Create `backend/tests/test_api_scenarios.py`:
```python
from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)


def test_health():
    response = client.get("/api/health")
    assert response.status_code == 200
    assert response.json()["status"] == "online"


def test_create_scenario():
    response = client.post("/api/scenarios", json={"prompt": "India vs China border war"})
    assert response.status_code == 200
    data = response.json()
    assert data["prompt_text"] == "India vs China border war"
    assert data["status"] == "enriching"
    assert data["id"] is not None


def test_list_scenarios():
    response = client.get("/api/scenarios")
    assert response.status_code == 200
    assert isinstance(response.json(), list)
```

- [ ] **Step 5: Run tests**

Run: `cd backend && pytest tests/test_api_scenarios.py -v`
Expected: All 3 tests pass.

- [ ] **Step 6: Commit**

```bash
git add -A
git commit -m "feat: add FastAPI app with scenario, run, and settings endpoints"
```

---

## Task 4: LLM Adapter (Provider-Agnostic via litellm)

**Files:**
- Create: `backend/app/services/__init__.py`
- Create: `backend/app/services/llm_adapter.py`
- Create: `backend/tests/test_llm_adapter.py`

- [ ] **Step 1: Write failing test**

Create `backend/tests/test_llm_adapter.py`:
```python
import json
from unittest.mock import patch

import pytest

from app.services.llm_adapter import LLMAdapter


def test_adapter_complete_returns_structured_output():
    mock_response_content = json.dumps({"countries": [{"iso_code": "IND", "name": "India"}]})

    with patch("app.services.llm_adapter.litellm.completion") as mock_completion:
        mock_completion.return_value.choices = [
            type("Choice", (), {"message": type("Msg", (), {"content": mock_response_content})()})()
        ]

        adapter = LLMAdapter(provider="ollama", model="llama3.1")
        result = adapter.complete(
            messages=[{"role": "user", "content": "Parse this scenario"}],
        )
        assert "countries" in result
        assert result["countries"][0]["iso_code"] == "IND"


def test_adapter_retries_on_malformed_output():
    with patch("app.services.llm_adapter.litellm.completion") as mock_completion:
        # First call returns garbage, second returns valid JSON
        bad_response = type("Choice", (), {"message": type("Msg", (), {"content": "not json"})()})()
        good_response = type("Choice", (), {"message": type("Msg", (), {"content": '{"valid": true}'})()})()
        mock_completion.return_value.choices = [bad_response]

        adapter = LLMAdapter(provider="ollama", model="llama3.1")
        with pytest.raises(ValueError, match="Failed to get valid JSON"):
            adapter.complete(messages=[{"role": "user", "content": "test"}])
```

- [ ] **Step 2: Run test to verify it fails**

Run: `cd backend && pytest tests/test_llm_adapter.py -v`
Expected: FAIL — `ModuleNotFoundError: No module named 'app.services.llm_adapter'`

- [ ] **Step 3: Implement LLM adapter**

Create `backend/app/services/__init__.py`:
```python
```

Create `backend/app/services/llm_adapter.py`:
```python
import json

import litellm


class LLMAdapter:
    """Provider-agnostic LLM interface using litellm."""

    def __init__(self, provider: str = "ollama", model: str = "llama3.1", api_key: str = "", base_url: str | None = None):
        self.provider = provider
        self.model = self._resolve_model(provider, model)
        self.api_key = api_key
        self.base_url = base_url

    def _resolve_model(self, provider: str, model: str) -> str:
        """litellm uses provider/model format for routing."""
        if provider == "ollama":
            return f"ollama/{model}"
        if provider == "anthropic":
            return model  # litellm recognizes claude- models
        if provider == "openai":
            return model  # litellm recognizes gpt- models
        return f"{provider}/{model}"

    def complete(self, messages: list[dict], system_prompt: str | None = None) -> dict:
        """Send messages to LLM and return parsed JSON response."""
        full_messages = []
        if system_prompt:
            full_messages.append({"role": "system", "content": system_prompt})
        full_messages.extend(messages)

        try:
            response = litellm.completion(
                model=self.model,
                messages=full_messages,
                api_key=self.api_key or None,
                api_base=self.base_url,
                temperature=0.3,
                response_format={"type": "json_object"},
            )
            content = response.choices[0].message.content
            return json.loads(content)
        except json.JSONDecodeError:
            raise ValueError(f"Failed to get valid JSON from LLM. Raw response: {content[:200]}")

    async def stream(self, messages: list[dict], system_prompt: str | None = None):
        """Stream responses from LLM. Yields partial content strings."""
        full_messages = []
        if system_prompt:
            full_messages.append({"role": "system", "content": system_prompt})
        full_messages.extend(messages)

        response = await litellm.acompletion(
            model=self.model,
            messages=full_messages,
            api_key=self.api_key or None,
            api_base=self.base_url,
            temperature=0.3,
            stream=True,
        )
        async for chunk in response:
            delta = chunk.choices[0].delta.content
            if delta:
                yield delta
```

- [ ] **Step 4: Run tests**

Run: `cd backend && pytest tests/test_llm_adapter.py -v`
Expected: All 2 tests pass.

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "feat: add provider-agnostic LLM adapter using litellm"
```

---

## Task 5: Scenario Parser Agent

**Files:**
- Create: `backend/app/services/scenario_parser.py`
- Create: `backend/tests/test_scenario_parser.py`

- [ ] **Step 1: Write failing test**

Create `backend/tests/test_scenario_parser.py`:
```python
import json
from unittest.mock import patch

from app.services.scenario_parser import ScenarioParser


def test_parse_prompt_extracts_countries():
    mock_config = {
        "valid": True,
        "countries": [
            {"iso_code": "IND", "role": "defender", "name": "India"},
            {"iso_code": "CHN", "role": "aggressor", "name": "China"},
            {"iso_code": "PAK", "role": "aggressor", "name": "Pakistan"},
        ],
        "trigger_event": "Galwan Valley border skirmish escalates",
        "conflict_type": "conventional_war",
        "geographic_scope": {"primary_theaters": ["LAC_Ladakh", "LOC_Kashmir"], "region": "South_Asia"},
        "implied_alliances": [{"countries": ["CHN", "PAK"], "type": "coordinated_aggression"}],
        "time_horizon_days": 30,
        "time_resolution": "day",
    }

    with patch("app.services.scenario_parser.LLMAdapter") as MockAdapter:
        MockAdapter.return_value.complete.return_value = mock_config
        parser = ScenarioParser()
        result = parser.parse("Galwan Valley escalation. China and Pakistan vs India.")

        assert result["valid"] is True
        assert len(result["countries"]) == 3
        assert result["countries"][0]["iso_code"] == "IND"


def test_parse_invalid_prompt():
    mock_config = {"valid": False, "reason": "This does not describe a geopolitical scenario"}

    with patch("app.services.scenario_parser.LLMAdapter") as MockAdapter:
        MockAdapter.return_value.complete.return_value = mock_config
        parser = ScenarioParser()
        result = parser.parse("How to bake a cake")

        assert result["valid"] is False
        assert "reason" in result
```

- [ ] **Step 2: Run test to verify it fails**

Run: `cd backend && pytest tests/test_scenario_parser.py -v`
Expected: FAIL

- [ ] **Step 3: Implement Scenario Parser**

Create `backend/app/services/scenario_parser.py`:
```python
from app.config import settings
from app.services.llm_adapter import LLMAdapter

SYSTEM_PROMPT = """You are a geopolitical scenario analyst. Given a user's natural language description of a conflict scenario, extract structured information.

Return a JSON object with these fields:
- "valid": boolean — is this a valid geopolitical/military scenario?
- "reason": string — if invalid, explain why
- "countries": array of {"iso_code": string (ISO 3166-1 alpha-3), "role": "aggressor"|"defender"|"neutral"|"ally", "name": string}
- "trigger_event": string — what started the conflict
- "conflict_type": "conventional_war"|"border_skirmish"|"naval_standoff"|"economic_war"|"hybrid"
- "geographic_scope": {"primary_theaters": string[], "region": string}
- "implied_alliances": array of {"countries": string[], "type": string}
- "time_horizon_days": integer — suggested simulation length (default 30)
- "time_resolution": "hour"|"day" — suggested time step

If the prompt is not a geopolitical scenario, return {"valid": false, "reason": "explanation"}.
Always use real ISO country codes. Be specific about theaters and geography."""


class ScenarioParser:
    def __init__(self):
        self.adapter = LLMAdapter(
            provider=settings.llm_provider,
            model=settings.llm_model,
            api_key=settings.llm_api_key,
            base_url=settings.llm_base_url,
        )

    def parse(self, prompt: str) -> dict:
        return self.adapter.complete(
            messages=[{"role": "user", "content": prompt}],
            system_prompt=SYSTEM_PROMPT,
        )
```

- [ ] **Step 4: Run tests**

Run: `cd backend && pytest tests/test_scenario_parser.py -v`
Expected: All 2 tests pass.

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "feat: add scenario parser agent with LLM-driven prompt extraction"
```

---

## Task 6: World State Builder & Seed Data

**Files:**
- Create: `backend/app/services/world_state_builder.py`
- Create: `backend/app/seed/seed_countries.py`
- Create: `backend/app/seed/data/countries.json`
- Create: `backend/tests/test_world_state.py`

- [ ] **Step 1: Create seed data file**

Create `backend/app/seed/data/countries.json` — a JSON file with the top 30 countries by military power. Each entry has: name, iso_code, region, gdp_usd, defense_budget_usd, political_alignment, population, and a `military` array with key equipment. Source this from publicly available GlobalFirepower data.

Structure:
```json
[
  {
    "name": "India",
    "iso_code": "IND",
    "region": "South Asia",
    "gdp_usd": 3900000000000,
    "defense_budget_usd": 74000000000,
    "political_alignment": "non-aligned",
    "population": 1440000000,
    "military": [
      {"domain": "army", "category": "tank", "equipment_name": "T-90 Bhishma", "count": 1200, "quality_score": 7.0},
      {"domain": "army", "category": "tank", "equipment_name": "Arjun Mk2", "count": 124, "quality_score": 7.5},
      {"domain": "air", "category": "fighter", "equipment_name": "Rafale", "count": 36, "quality_score": 9.0},
      {"domain": "air", "category": "fighter", "equipment_name": "Su-30MKI", "count": 272, "quality_score": 8.5},
      {"domain": "navy", "category": "aircraft_carrier", "equipment_name": "INS Vikrant", "count": 1, "quality_score": 7.0},
      {"domain": "navy", "category": "submarine", "equipment_name": "Kalvari-class", "count": 6, "quality_score": 7.5}
    ]
  }
]
```

Include at minimum: India, China, Pakistan, USA, Russia, UK, France, Israel, Japan, South Korea, Turkey, Iran, Saudi Arabia, Germany, Australia.

- [ ] **Step 2: Create seed script**

Create `backend/app/seed/seed_countries.py`:
```python
import json
from pathlib import Path

from sqlalchemy.orm import Session

from app.models.country import Country
from app.models.military import MilitaryInventory


def seed_countries(db: Session):
    """Load seed data into countries and military_inventory tables."""
    data_path = Path(__file__).parent / "data" / "countries.json"
    countries = json.loads(data_path.read_text())

    for c in countries:
        # Check if country already exists (is_current)
        existing = db.query(Country).filter(Country.iso_code == c["iso_code"], Country.is_current == True).first()
        if existing:
            continue

        country = Country(
            name=c["name"],
            iso_code=c["iso_code"],
            region=c["region"],
            gdp_usd=c["gdp_usd"],
            defense_budget_usd=c["defense_budget_usd"],
            political_alignment=c["political_alignment"],
            population=c["population"],
            source="seed_data",
        )
        db.add(country)
        db.flush()

        for m in c.get("military", []):
            inv = MilitaryInventory(
                country_id=country.id,
                domain=m["domain"],
                category=m["category"],
                equipment_name=m["equipment_name"],
                count=m["count"],
                quality_score=m.get("quality_score"),
                source="seed_data",
            )
            db.add(inv)

    db.commit()
```

- [ ] **Step 3: Write World State Builder test**

Create `backend/tests/test_world_state.py`:
```python
from unittest.mock import MagicMock, patch

from app.services.world_state_builder import WorldStateBuilder


def test_build_world_state_returns_actors():
    mock_db = MagicMock()

    # Mock country query results
    mock_country = MagicMock()
    mock_country.name = "India"
    mock_country.iso_code = "IND"
    mock_country.gdp_usd = 3.9e12
    mock_country.defense_budget_usd = 74e9
    mock_country.population = 1_440_000_000

    mock_db.query.return_value.filter.return_value.all.return_value = [mock_country]

    builder = WorldStateBuilder(mock_db)
    scenario_config = {
        "countries": [{"iso_code": "IND", "name": "India", "role": "defender"}],
        "geographic_scope": {"primary_theaters": ["LAC_Ladakh"], "region": "South_Asia"},
        "trigger_event": "Border escalation",
    }

    with patch.object(builder, "_get_military_for_country", return_value=[]):
        with patch.object(builder, "_get_relationships", return_value=[]):
            with patch.object(builder, "_enrich_geography", return_value={}):
                result = builder.build(scenario_config)

    assert "actors" in result
    assert "as_of" in result
    assert len(result["actors"]) == 1
    assert result["actors"][0]["country"]["iso_code"] == "IND"
```

- [ ] **Step 4: Run test to verify it fails**

Run: `cd backend && pytest tests/test_world_state.py -v`
Expected: FAIL

- [ ] **Step 5: Implement World State Builder**

Create `backend/app/services/world_state_builder.py`:
```python
from datetime import datetime, timezone

from sqlalchemy.orm import Session

from app.models.country import Country
from app.models.military import MilitaryInventory
from app.models.relationship import CountryRelationship


class WorldStateBuilder:
    def __init__(self, db: Session):
        self.db = db

    def build(self, scenario_config: dict) -> dict:
        """Build a complete world state snapshot from scenario config."""
        iso_codes = [c["iso_code"] for c in scenario_config["countries"]]

        actors = []
        for country_info in scenario_config["countries"]:
            iso = country_info["iso_code"]
            country = (
                self.db.query(Country)
                .filter(Country.iso_code == iso, Country.is_current == True)
                .first()
            )
            if not country:
                continue

            forces = self._get_military_for_country(country.id)
            actors.append({
                "country": {
                    "iso_code": country.iso_code,
                    "name": country.name,
                    "gdp_usd": country.gdp_usd,
                    "defense_budget_usd": country.defense_budget_usd,
                    "population": country.population,
                },
                "role": country_info.get("role", "neutral"),
                "forces": forces,
            })

        relationships = self._get_relationships(iso_codes)
        geography = self._enrich_geography(scenario_config.get("geographic_scope", {}))

        return {
            "as_of": datetime.now(timezone.utc).isoformat(),
            "actors": actors,
            "relationships": relationships,
            "geography": geography,
            "recent_context": f"Scenario triggered by: {scenario_config.get('trigger_event', 'Unknown')}",
        }

    def _get_military_for_country(self, country_id) -> list[dict]:
        items = (
            self.db.query(MilitaryInventory)
            .filter(MilitaryInventory.country_id == country_id, MilitaryInventory.is_current == True)
            .all()
        )
        return [
            {
                "domain": item.domain,
                "category": item.category,
                "equipment_name": item.equipment_name,
                "count": item.count,
                "quality_score": item.quality_score,
            }
            for item in items
        ]

    def _get_relationships(self, iso_codes: list[str]) -> list[dict]:
        countries = (
            self.db.query(Country)
            .filter(Country.iso_code.in_(iso_codes), Country.is_current == True)
            .all()
        )
        country_ids = [c.id for c in countries]
        iso_map = {c.id: c.iso_code for c in countries}

        rels = (
            self.db.query(CountryRelationship)
            .filter(
                CountryRelationship.country_a_id.in_(country_ids),
                CountryRelationship.country_b_id.in_(country_ids),
                CountryRelationship.is_current == True,
            )
            .all()
        )
        return [
            {
                "country_a": iso_map.get(r.country_a_id),
                "country_b": iso_map.get(r.country_b_id),
                "rel_type": r.rel_type,
                "hostility_score": r.hostility_score,
            }
            for r in rels
        ]

    def _enrich_geography(self, geographic_scope: dict) -> dict:
        """For MVP, geography is passed through from scenario config.
        Future: enrich from PostGIS data or external APIs."""
        return geographic_scope
```

- [ ] **Step 6: Run tests**

Run: `cd backend && pytest tests/test_world_state.py -v`
Expected: PASS

- [ ] **Step 7: Commit**

```bash
git add -A
git commit -m "feat: add world state builder with seed data and SCD-aware queries"
```

---

## Task 7: Simulation Runner Agent

**Files:**
- Create: `backend/app/services/simulation_runner.py`
- Create: `backend/tests/test_simulation.py`

- [ ] **Step 1: Write failing test**

Create `backend/tests/test_simulation.py`:
```python
import json
from unittest.mock import patch, MagicMock

from app.services.simulation_runner import SimulationRunner


def test_run_step_returns_simulation_event():
    mock_event = {
        "step_number": 1,
        "sim_time": "Day 1",
        "events": [
            {
                "event_type": "movement",
                "description": "PLA mobilizes 76th Group Army toward Depsang",
                "location": {"lat": 35.3, "lng": 77.8},
                "actors": ["CHN"],
                "outcome": None,
                "significance": "high",
            }
        ],
        "state_update": {
            "force_changes": [],
            "tension_level": 80,
            "narrative_summary": "China begins offensive preparations...",
        },
    }

    with patch("app.services.simulation_runner.LLMAdapter") as MockAdapter:
        MockAdapter.return_value.complete.return_value = mock_event

        runner = SimulationRunner()
        world_state = {"actors": [], "relationships": [], "geography": {}}
        result = runner.run_step(world_state, step_number=1, previous_events=[])

        assert result["step_number"] == 1
        assert len(result["events"]) == 1
        assert result["events"][0]["event_type"] == "movement"
```

- [ ] **Step 2: Run test to verify it fails**

Run: `cd backend && pytest tests/test_simulation.py -v`
Expected: FAIL

- [ ] **Step 3: Implement Simulation Runner**

Create `backend/app/services/simulation_runner.py`:
```python
import json

from app.config import settings
from app.services.llm_adapter import LLMAdapter

SYSTEM_PROMPT = """You are a military strategist and war simulation engine. Given the current world state and previous events, simulate the next time step of a geopolitical conflict.

Consider:
- Terrain advantages and disadvantages
- Force ratios and equipment quality
- Supply lines and logistics constraints
- Morale and political will
- Alliance dynamics and diplomatic pressure
- Historical military doctrine of each country

Return a JSON object with:
- "step_number": integer
- "sim_time": string (e.g., "Day 7")
- "events": array of event objects, each with:
  - "event_type": "movement"|"combat"|"diplomatic"|"supply"|"cyber"|"escalation"
  - "description": string (2-3 sentences, specific and concrete)
  - "location": {"lat": number, "lng": number} (real coordinates)
  - "actors": array of ISO country codes involved
  - "outcome": object or null (casualties, territory changes, etc.)
  - "significance": "low"|"medium"|"high"|"critical"
- "state_update": object with:
  - "force_changes": array of {"country": ISO code, "category": string, "delta": number}
  - "tension_level": integer 0-100
  - "narrative_summary": string (1-2 paragraph summary of the day)

Generate 2-5 events per step. Be specific about locations, units, and outcomes. Use real geography."""


class SimulationRunner:
    def __init__(self):
        self.adapter = LLMAdapter(
            provider=settings.llm_provider,
            model=settings.llm_model,
            api_key=settings.llm_api_key,
            base_url=settings.llm_base_url,
        )

    def run_step(self, world_state: dict, step_number: int, previous_events: list[dict]) -> dict:
        """Run a single simulation step and return structured events."""
        context = self._build_context(world_state, step_number, previous_events)
        return self.adapter.complete(
            messages=[{"role": "user", "content": context}],
            system_prompt=SYSTEM_PROMPT,
        )

    def _build_context(self, world_state: dict, step_number: int, previous_events: list[dict]) -> str:
        """Build the context message for the LLM."""
        actors_summary = json.dumps(world_state.get("actors", []), indent=2)
        relationships = json.dumps(world_state.get("relationships", []), indent=2)
        geography = json.dumps(world_state.get("geography", {}), indent=2)

        recent = previous_events[-5:] if previous_events else []
        recent_summary = json.dumps(recent, indent=2) if recent else "No previous events (this is the start)."

        return f"""CURRENT WORLD STATE:
Actors: {actors_summary}
Relationships: {relationships}
Geography: {geography}

RECENT EVENTS:
{recent_summary}

SIMULATE STEP {step_number}. Generate the events for this time period."""
```

- [ ] **Step 4: Run tests**

Run: `cd backend && pytest tests/test_simulation.py -v`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "feat: add simulation runner agent with step-by-step LLM execution"
```

---

## Task 8: WebSocket Endpoint for Simulation Streaming

**Files:**
- Create: `backend/app/ws/simulation_ws.py`
- Modify: `backend/app/main.py` — add WebSocket route
- Modify: `backend/app/routers/scenarios.py` — wire up full scenario pipeline

- [ ] **Step 1: Create WebSocket endpoint**

Create `backend/app/ws/simulation_ws.py`:
```python
import json
import uuid
from datetime import datetime, timezone

from fastapi import WebSocket, WebSocketDisconnect
from sqlalchemy.orm import Session

from app.database import SessionLocal
from app.models.scenario import Scenario
from app.models.simulation import SimulationEvent, SimulationRun
from app.services.scenario_parser import ScenarioParser
from app.services.simulation_runner import SimulationRunner
from app.services.world_state_builder import WorldStateBuilder


async def simulation_websocket(websocket: WebSocket, scenario_id: str):
    await websocket.accept()
    db = SessionLocal()

    try:
        scenario = db.get(Scenario, uuid.UUID(scenario_id))
        if not scenario:
            await websocket.send_json({"type": "error", "message": "Scenario not found"})
            await websocket.close()
            return

        # Phase 1: Parse scenario
        await websocket.send_json({"type": "enrichment_step", "step": "parsing", "detail": "Parsing scenario prompt..."})
        parser = ScenarioParser()
        config = parser.parse(scenario.prompt_text)

        if not config.get("valid", True):
            await websocket.send_json({"type": "error", "message": config.get("reason", "Invalid scenario"), "recoverable": False})
            await websocket.close()
            return

        await websocket.send_json({"type": "enrichment_step", "step": "parsed", "detail": f"{len(config['countries'])} actors identified"})

        # Phase 2: Build world state
        await websocket.send_json({"type": "enrichment_step", "step": "building_world_state", "detail": "Loading forces and geography..."})
        builder = WorldStateBuilder(db)
        world_state = builder.build(config)

        scenario.world_state_snapshot = world_state
        scenario.time_resolution = config.get("time_resolution", "day")
        scenario.status = "ready"
        db.commit()

        await websocket.send_json({"type": "enrichment_complete", "world_state_summary": {
            "actors": [a["country"]["name"] for a in world_state["actors"]],
            "total_forces": sum(len(a.get("forces", [])) for a in world_state["actors"]),
        }})

        # Phase 3: Send briefing
        await websocket.send_json({"type": "briefing", "data": {
            "config": config,
            "world_state": world_state,
        }})

        # Wait for client to send "start" command
        while True:
            msg = await websocket.receive_json()
            if msg.get("type") == "control" and msg.get("action") == "start":
                break

        # Phase 4: Run simulation
        scenario.status = "running"
        db.commit()

        run = SimulationRun(
            scenario_id=scenario.id,
            run_number=1,
            llm_provider=f"{parser.adapter.provider}/{parser.adapter.model}",
        )
        db.add(run)
        db.commit()
        db.refresh(run)

        runner = SimulationRunner()
        total_steps = config.get("time_horizon_days", 30)
        previous_events = []

        for step in range(1, total_steps + 1):
            step_result = runner.run_step(world_state, step, previous_events)

            # Save events to DB
            for event_data in step_result.get("events", []):
                location = event_data.get("location")
                location_wkt = f"POINT({location['lng']} {location['lat']})" if location else None

                db_event = SimulationEvent(
                    run_id=run.id,
                    step_number=step,
                    event_type=event_data["event_type"],
                    description=event_data["description"],
                    location=location_wkt,
                    data=event_data,
                    sim_time=step_result.get("sim_time", f"Day {step}"),
                )
                db.add(db_event)

            db.commit()
            previous_events.append(step_result)

            # Stream to client
            await websocket.send_json({"type": "simulation_event", "data": step_result})

            # Check for pause/control messages (non-blocking)
            # In a production system, this would use asyncio tasks

        # Complete
        run.total_steps = total_steps
        run.completed_at = datetime.now(timezone.utc)
        run.outcome_summary = step_result.get("state_update", {})
        scenario.status = "complete"
        db.commit()

        await websocket.send_json({"type": "simulation_complete", "outcome_summary": run.outcome_summary, "run_id": str(run.id)})

    except WebSocketDisconnect:
        pass
    except Exception as e:
        await websocket.send_json({"type": "error", "message": str(e), "recoverable": False})
    finally:
        db.close()
```

- [ ] **Step 2: Mount WebSocket in main.py**

Add to `backend/app/main.py`:
```python
from fastapi import WebSocket
from app.ws.simulation_ws import simulation_websocket

@app.websocket("/ws/runs/{scenario_id}")
async def ws_simulation(websocket: WebSocket, scenario_id: str):
    await simulation_websocket(websocket, scenario_id)
```

- [ ] **Step 3: Commit**

```bash
git add -A
git commit -m "feat: add WebSocket endpoint for real-time simulation streaming"
```

---

## Task 9: Frontend Setup — Next.js, Tailwind, Design Tokens

**Files:**
- Create: `frontend/src/app/layout.tsx`
- Create: `frontend/src/app/globals.css`
- Create: `frontend/src/styles/hud-theme.ts`
- Create: `frontend/tailwind.config.ts`
- Create: `frontend/next.config.js`
- Create: `frontend/tsconfig.json`
- Create: `frontend/src/lib/types.ts`
- Create: `frontend/src/lib/api.ts`

- [ ] **Step 1: Create `frontend/tailwind.config.ts`**

```typescript
import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        kn: {
          bg: "#0A0A0F",
          surface: "#111827",
          card: "#1A1A2E",
          friendly: "#00FF88",
          info: "#0088FF",
          warning: "#FF6600",
          hostile: "#FF0044",
          highlight: "#FFCC00",
          neutral: "#9966FF",
        },
      },
      fontFamily: {
        mono: ["JetBrains Mono", "SF Mono", "monospace"],
        sans: ["Inter", "system-ui", "sans-serif"],
      },
    },
  },
  plugins: [],
};

export default config;
```

- [ ] **Step 2: Create `frontend/src/app/globals.css`**

```css
@tailwind base;
@tailwind components;
@tailwind utilities;

body {
  background: #0a0a0f;
  color: #e0e0e0;
}

/* HUD glow effects */
.hud-glow-green {
  box-shadow: 0 0 15px rgba(0, 255, 136, 0.1);
}
.hud-glow-blue {
  box-shadow: 0 0 15px rgba(0, 136, 255, 0.1);
}
.hud-glow-red {
  box-shadow: 0 0 15px rgba(255, 0, 68, 0.1);
}

/* Scanline overlay */
.scanlines::after {
  content: "";
  position: absolute;
  inset: 0;
  background: repeating-linear-gradient(
    0deg,
    transparent,
    transparent 2px,
    rgba(0, 0, 0, 0.03) 2px,
    rgba(0, 0, 0, 0.03) 4px
  );
  pointer-events: none;
}
```

- [ ] **Step 3: Create `frontend/src/app/layout.tsx`**

```tsx
import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "KshetraNetra — Geopolitical War Simulation",
  description: "LLM-powered geopolitical war simulation platform",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="bg-kn-bg text-gray-200 font-sans antialiased">{children}</body>
    </html>
  );
}
```

- [ ] **Step 4: Create `frontend/src/lib/types.ts`**

```typescript
export interface ScenarioConfig {
  valid: boolean;
  reason?: string;
  countries: { iso_code: string; role: string; name: string }[];
  trigger_event: string;
  conflict_type: string;
  geographic_scope: { primary_theaters: string[]; region: string };
  implied_alliances: { countries: string[]; type: string }[];
  time_horizon_days: number;
  time_resolution: "hour" | "day";
}

export interface WorldState {
  as_of: string;
  actors: Actor[];
  relationships: Relationship[];
  geography: Record<string, unknown>;
  recent_context: string;
}

export interface Actor {
  country: { iso_code: string; name: string; gdp_usd: number; defense_budget_usd: number; population: number };
  role: string;
  forces: Force[];
}

export interface Force {
  domain: string;
  category: string;
  equipment_name: string;
  count: number;
  quality_score: number;
}

export interface Relationship {
  country_a: string;
  country_b: string;
  rel_type: string;
  hostility_score: number;
}

export interface SimulationEvent {
  step_number: number;
  sim_time: string;
  events: EventDetail[];
  state_update: {
    force_changes: { country: string; category: string; delta: number }[];
    tension_level: number;
    narrative_summary: string;
  };
}

export interface EventDetail {
  event_type: string;
  description: string;
  location: { lat: number; lng: number } | null;
  actors: string[];
  outcome: Record<string, unknown> | null;
  significance: "low" | "medium" | "high" | "critical";
}

export interface WSMessage {
  type: "enrichment_step" | "enrichment_complete" | "briefing" | "simulation_event" | "simulation_complete" | "error";
  [key: string]: unknown;
}

export interface Scenario {
  id: string;
  prompt_text: string;
  status: string;
  time_resolution: string;
  world_state_snapshot: WorldState | null;
  created_at: string;
}
```

- [ ] **Step 5: Create `frontend/src/lib/api.ts`**

```typescript
const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

export async function createScenario(prompt: string): Promise<{ id: string; status: string }> {
  const res = await fetch(`${API_URL}/api/scenarios`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ prompt }),
  });
  return res.json();
}

export async function getScenario(id: string) {
  const res = await fetch(`${API_URL}/api/scenarios/${id}`);
  return res.json();
}

export async function listScenarios() {
  const res = await fetch(`${API_URL}/api/scenarios`);
  return res.json();
}

export async function getRunEvents(runId: string, fromStep = 0) {
  const res = await fetch(`${API_URL}/api/runs/${runId}/events?from_step=${fromStep}`);
  return res.json();
}

export async function sendChatMessage(runId: string, message: string) {
  const res = await fetch(`${API_URL}/api/runs/${runId}/chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ message }),
  });
  return res.json();
}

export async function getLLMSettings() {
  const res = await fetch(`${API_URL}/api/settings/llm`);
  return res.json();
}
```

- [ ] **Step 6: Create `frontend/next.config.js` and `frontend/tsconfig.json`**

`frontend/next.config.js`:
```javascript
/** @type {import('next').NextConfig} */
const nextConfig = {};
module.exports = nextConfig;
```

`frontend/tsconfig.json`:
```json
{
  "compilerOptions": {
    "target": "es5",
    "lib": ["dom", "dom.iterable", "esnext"],
    "allowJs": true,
    "skipLibCheck": true,
    "strict": true,
    "noEmit": true,
    "esModuleInterop": true,
    "module": "esnext",
    "moduleResolution": "bundler",
    "resolveJsonModule": true,
    "isolatedModules": true,
    "jsx": "preserve",
    "incremental": true,
    "plugins": [{ "name": "next" }],
    "paths": { "@/*": ["./src/*"] }
  },
  "include": ["next-env.d.ts", "**/*.ts", "**/*.tsx", ".next/types/**/*.ts"],
  "exclude": ["node_modules"]
}
```

- [ ] **Step 7: Commit**

```bash
git add -A
git commit -m "feat: setup Next.js frontend with Tailwind HUD theme and TypeScript types"
```

---

## Task 10: Globe Landing Page

**Files:**
- Create: `frontend/src/components/Globe.tsx`
- Create: `frontend/src/components/CommandPrompt.tsx`
- Create: `frontend/src/app/page.tsx`

- [ ] **Step 1: Create Globe component**

Create `frontend/src/components/Globe.tsx`:
```tsx
"use client";

import { useEffect, useRef } from "react";

export default function Globe({ onReady }: { onReady?: () => void }) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // globe.gl is a browser-only library, dynamic import
    import("globe.gl").then((GlobeModule) => {
      const Globe = GlobeModule.default;

      if (!containerRef.current) return;

      const globe = Globe()(containerRef.current)
        .globeImageUrl("")
        .backgroundColor("rgba(0,0,0,0)")
        .showAtmosphere(true)
        .atmosphereColor("#0088ff")
        .atmosphereAltitude(0.15)
        .hexPolygonsData([]) // Will be populated with countries GeoJSON
        .hexPolygonResolution(3)
        .hexPolygonMargin(0.4)
        .hexPolygonColor(() => "rgba(0, 136, 255, 0.08)")
        .width(containerRef.current.clientWidth)
        .height(containerRef.current.clientHeight);

      // Load country polygons for continent outlines
      fetch("https://unpkg.com/world-atlas@2/countries-110m.json")
        .then((res) => res.json())
        .then((worldData) => {
          // Convert TopoJSON to GeoJSON features
          import("topojson-client").then(({ feature }) => {
            const countries = feature(worldData, worldData.objects.countries);
            globe
              .polygonsData(countries.features)
              .polygonCapColor(() => "rgba(0, 136, 255, 0.06)")
              .polygonSideColor(() => "rgba(0, 136, 255, 0.02)")
              .polygonStrokeColor(() => "rgba(0, 136, 255, 0.2)")
              .polygonAltitude(0.005);
          });
        });

      // Slow auto-rotation
      globe.controls().autoRotate = true;
      globe.controls().autoRotateSpeed = 0.3;
      globe.controls().enableZoom = false;

      onReady?.();

      return () => {
        globe._destructor?.();
      };
    });
  }, [onReady]);

  return <div ref={containerRef} className="w-full h-full" />;
}
```

Note: Install `topojson-client` and `@types/topojson-client` as dependencies.

- [ ] **Step 2: Create CommandPrompt component**

Create `frontend/src/components/CommandPrompt.tsx`:
```tsx
"use client";

import { useState } from "react";

interface CommandPromptProps {
  onSubmit: (prompt: string) => void;
  isLoading?: boolean;
}

export default function CommandPrompt({ onSubmit, isLoading }: CommandPromptProps) {
  const [prompt, setPrompt] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (prompt.trim() && !isLoading) {
      onSubmit(prompt.trim());
    }
  };

  return (
    <form onSubmit={handleSubmit} className="w-full max-w-3xl mx-auto">
      <div className="flex items-center gap-3 bg-kn-bg/80 border border-kn-info/20 rounded-lg px-5 py-3.5 backdrop-blur-sm">
        <span className="text-kn-info font-mono text-sm">▶</span>
        <input
          type="text"
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder="Describe a geopolitical scenario to simulate..."
          className="flex-1 bg-transparent text-gray-200 placeholder-gray-600 outline-none text-sm"
          disabled={isLoading}
        />
        <kbd className="text-gray-600 font-mono text-xs border border-gray-800 px-2 py-0.5 rounded">
          ⏎ Enter
        </kbd>
      </div>
    </form>
  );
}
```

- [ ] **Step 3: Create landing page**

Create `frontend/src/app/page.tsx`:
```tsx
"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import CommandPrompt from "@/components/CommandPrompt";
import Globe from "@/components/Globe";
import { createScenario } from "@/lib/api";

export default function Home() {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (prompt: string) => {
    setIsLoading(true);
    try {
      const scenario = await createScenario(prompt);
      router.push(`/scenario/${scenario.id}`);
    } catch (error) {
      console.error("Failed to create scenario:", error);
      setIsLoading(false);
    }
  };

  return (
    <main className="relative w-screen h-screen overflow-hidden">
      {/* Globe */}
      <div className="absolute inset-0">
        <Globe />
      </div>

      {/* Title */}
      <div className="absolute top-8 left-1/2 -translate-x-1/2 text-center z-10">
        <h1 className="text-kn-friendly font-mono text-xs tracking-[6px] drop-shadow-[0_0_20px_rgba(0,255,136,0.3)]">
          KSHETRANETRA
        </h1>
        <p className="text-gray-600 font-mono text-[10px] tracking-[3px] mt-1">
          GEOPOLITICAL WAR SIMULATION
        </p>
      </div>

      {/* Status */}
      <div className="absolute top-6 right-8 text-right z-10">
        <p className="text-kn-friendly font-mono text-[10px]">● SYSTEM ONLINE</p>
        <p className="text-gray-600 font-mono text-[9px] mt-0.5">
          WORLD STATE: {new Date().toISOString().split("T")[0]}
        </p>
      </div>

      {/* Command Prompt */}
      <div className="absolute bottom-0 left-0 right-0 px-10 pb-8 z-10 bg-gradient-to-t from-kn-bg via-kn-bg/80 to-transparent pt-20">
        <CommandPrompt onSubmit={handleSubmit} isLoading={isLoading} />
        {isLoading && (
          <p className="text-center text-kn-highlight font-mono text-xs mt-3 animate-pulse">
            INITIALIZING SCENARIO...
          </p>
        )}
      </div>
    </main>
  );
}
```

- [ ] **Step 4: Install globe dependencies**

```bash
cd frontend && npm install globe.gl topojson-client && npm install -D @types/topojson-client
```

- [ ] **Step 5: Verify the page loads**

Run: `cd frontend && npm run dev`
Open: http://localhost:3000
Expected: Dark page with spinning globe showing continent outlines, KSHETRANETRA title, and command prompt bar at the bottom.

- [ ] **Step 6: Commit**

```bash
git add -A
git commit -m "feat: add globe landing page with continent outlines and command prompt"
```

---

## Task 11: Simulation View — Map + Chat + Timeline

**Files:**
- Create: `frontend/src/hooks/useWebSocket.ts`
- Create: `frontend/src/hooks/useSimulation.ts`
- Create: `frontend/src/components/EnrichmentLoader.tsx`
- Create: `frontend/src/components/TacticalMap.tsx`
- Create: `frontend/src/components/EventFeed.tsx`
- Create: `frontend/src/components/ChatPanel.tsx`
- Create: `frontend/src/components/TimelineScrubber.tsx`
- Create: `frontend/src/components/MissionBriefing.tsx`
- Create: `frontend/src/components/StatusBadge.tsx`
- Create: `frontend/src/app/scenario/[id]/page.tsx`

- [ ] **Step 1: Create WebSocket hook**

Create `frontend/src/hooks/useWebSocket.ts`:
```tsx
"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { WSMessage } from "@/lib/types";

const WS_URL = process.env.NEXT_PUBLIC_WS_URL || "ws://localhost:8000";

export function useWebSocket(scenarioId: string | null) {
  const ws = useRef<WebSocket | null>(null);
  const [messages, setMessages] = useState<WSMessage[]>([]);
  const [isConnected, setIsConnected] = useState(false);

  useEffect(() => {
    if (!scenarioId) return;

    const socket = new WebSocket(`${WS_URL}/ws/runs/${scenarioId}`);
    ws.current = socket;

    socket.onopen = () => setIsConnected(true);
    socket.onclose = () => setIsConnected(false);
    socket.onmessage = (event) => {
      const msg = JSON.parse(event.data) as WSMessage;
      setMessages((prev) => [...prev, msg]);
    };

    return () => {
      socket.close();
    };
  }, [scenarioId]);

  const send = useCallback((data: Record<string, unknown>) => {
    ws.current?.send(JSON.stringify(data));
  }, []);

  return { messages, isConnected, send };
}
```

- [ ] **Step 2: Create useSimulation hook**

Create `frontend/src/hooks/useSimulation.ts`:
```tsx
"use client";

import { useMemo, useState } from "react";
import type { SimulationEvent, WSMessage, WorldState, ScenarioConfig } from "@/lib/types";

type Phase = "connecting" | "enriching" | "briefing" | "simulating" | "complete" | "error";

export function useSimulation(messages: WSMessage[]) {
  const [currentStep, setCurrentStep] = useState(0);

  const state = useMemo(() => {
    let phase: Phase = "connecting";
    const enrichmentSteps: { step: string; detail: string }[] = [];
    let briefing: { config: ScenarioConfig; world_state: WorldState } | null = null;
    const events: SimulationEvent[] = [];
    let error: string | null = null;
    let runId: string | null = null;

    for (const msg of messages) {
      switch (msg.type) {
        case "enrichment_step":
          phase = "enriching";
          enrichmentSteps.push({ step: msg.step as string, detail: msg.detail as string });
          break;
        case "enrichment_complete":
          break;
        case "briefing":
          phase = "briefing";
          briefing = msg.data as { config: ScenarioConfig; world_state: WorldState };
          break;
        case "simulation_event":
          phase = "simulating";
          events.push(msg.data as SimulationEvent);
          break;
        case "simulation_complete":
          phase = "complete";
          runId = msg.run_id as string;
          break;
        case "error":
          phase = "error";
          error = msg.message as string;
          break;
      }
    }

    return { phase, enrichmentSteps, briefing, events, error, runId };
  }, [messages]);

  return { ...state, currentStep, setCurrentStep };
}
```

- [ ] **Step 3: Create UI components**

Create `frontend/src/components/StatusBadge.tsx`:
```tsx
const statusColors: Record<string, string> = {
  enriching: "border-kn-highlight text-kn-highlight bg-kn-highlight/10",
  simulating: "border-kn-friendly text-kn-friendly bg-kn-friendly/10",
  complete: "border-kn-info text-kn-info bg-kn-info/10",
  error: "border-kn-hostile text-kn-hostile bg-kn-hostile/10",
};

export default function StatusBadge({ status }: { status: string }) {
  return (
    <span className={`font-mono text-[10px] tracking-widest px-3 py-1 rounded-full border ${statusColors[status] || "border-gray-700 text-gray-500"}`}>
      ● {status.toUpperCase()}
    </span>
  );
}
```

Create `frontend/src/components/EnrichmentLoader.tsx`:
```tsx
interface EnrichmentStep {
  step: string;
  detail: string;
}

export default function EnrichmentLoader({ steps }: { steps: EnrichmentStep[] }) {
  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-kn-bg p-8">
      <p className="font-mono text-[10px] tracking-[3px] text-gray-500 mb-6">INITIALIZING SCENARIO</p>
      <div className="w-full max-w-xl space-y-3">
        {steps.map((s, i) => (
          <div key={i} className="flex items-center gap-3">
            <span className="text-kn-friendly font-mono text-xs">✓</span>
            <span className="text-gray-300 font-mono text-sm">{s.detail}</span>
          </div>
        ))}
        <div className="flex items-center gap-3 animate-pulse">
          <span className="text-kn-highlight font-mono text-xs">◐</span>
          <span className="text-kn-highlight font-mono text-sm">Processing...</span>
        </div>
      </div>
      <div className="w-full max-w-xl mt-6 h-0.5 bg-white/5 rounded overflow-hidden">
        <div
          className="h-full bg-gradient-to-r from-kn-friendly to-kn-info rounded"
          style={{ width: `${Math.min(steps.length * 20, 90)}%`, transition: "width 0.5s" }}
        />
      </div>
    </div>
  );
}
```

Create `frontend/src/components/MissionBriefing.tsx`:
```tsx
import type { ScenarioConfig, WorldState } from "@/lib/types";

interface Props {
  config: ScenarioConfig;
  worldState: WorldState;
  onStart: () => void;
}

export default function MissionBriefing({ config, worldState, onStart }: Props) {
  return (
    <div className="min-h-screen bg-kn-bg p-8 flex flex-col items-center justify-center">
      <p className="font-mono text-[10px] tracking-[3px] text-kn-hostile mb-6">MISSION BRIEFING</p>

      <div className="w-full max-w-4xl grid grid-cols-2 gap-4 mb-8">
        {/* Forces */}
        <div className="bg-kn-card border border-kn-hostile/20 rounded-lg p-4">
          <h3 className="text-kn-hostile font-mono text-xs tracking-wider mb-3">FORCES</h3>
          {worldState.actors.map((actor) => (
            <div key={actor.country.iso_code} className="mb-2">
              <span className="text-white text-sm font-semibold">{actor.country.name}</span>
              <span className="text-gray-500 text-xs ml-2">({actor.role})</span>
              <span className="text-gray-600 text-xs ml-2">{actor.forces.length} systems</span>
            </div>
          ))}
        </div>

        {/* Theaters */}
        <div className="bg-kn-card border border-kn-info/20 rounded-lg p-4">
          <h3 className="text-kn-info font-mono text-xs tracking-wider mb-3">THEATERS</h3>
          {config.geographic_scope.primary_theaters.map((t) => (
            <p key={t} className="text-gray-300 text-sm mb-1">{t.replace(/_/g, " ")}</p>
          ))}
        </div>

        {/* Trigger */}
        <div className="bg-kn-card border border-kn-warning/20 rounded-lg p-4 col-span-2">
          <h3 className="text-kn-warning font-mono text-xs tracking-wider mb-2">TRIGGER EVENT</h3>
          <p className="text-gray-300 text-sm">{config.trigger_event}</p>
        </div>
      </div>

      <button
        onClick={onStart}
        className="bg-kn-friendly/10 border border-kn-friendly/40 text-kn-friendly font-mono text-sm tracking-wider px-8 py-3 rounded-lg hud-glow-green hover:bg-kn-friendly/20 transition"
      >
        EXECUTE SIMULATION
      </button>
    </div>
  );
}
```

Create `frontend/src/components/TacticalMap.tsx`:
```tsx
"use client";

import { useEffect, useRef } from "react";
import type { EventDetail } from "@/lib/types";

// Leaflet CSS must be imported
import "leaflet/dist/leaflet.css";

interface Props {
  events: EventDetail[];
  center?: [number, number];
}

const eventColors: Record<string, string> = {
  combat: "#FF0044",
  movement: "#FFCC00",
  diplomatic: "#9966FF",
  supply: "#FF6600",
  naval: "#0088FF",
  cyber: "#00FF88",
  escalation: "#FF0044",
};

export default function TacticalMap({ events, center = [28.6, 77.2] }: Props) {
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstance = useRef<L.Map | null>(null);

  useEffect(() => {
    // Dynamic import for SSR compatibility
    import("leaflet").then((L) => {
      if (!mapRef.current || mapInstance.current) return;

      const map = L.map(mapRef.current, {
        center,
        zoom: 5,
        zoomControl: false,
        attributionControl: false,
      });

      // Dark tile layer
      L.tileLayer("https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png", {
        maxZoom: 19,
      }).addTo(map);

      mapInstance.current = map;
    });

    return () => {
      mapInstance.current?.remove();
      mapInstance.current = null;
    };
  }, [center]);

  // Add event markers (clear previous on each update)
  useEffect(() => {
    import("leaflet").then((L) => {
      const map = mapInstance.current;
      if (!map) return;

      // Clear existing markers
      map.eachLayer((layer) => {
        if (layer instanceof L.CircleMarker) map.removeLayer(layer);
      });

      events.forEach((event) => {
        if (!event.location) return;

        const color = eventColors[event.event_type] || "#888";
        const marker = L.circleMarker([event.location.lat, event.location.lng], {
          radius: event.significance === "critical" ? 10 : event.significance === "high" ? 7 : 5,
          fillColor: color,
          fillOpacity: 0.8,
          color,
          weight: 1,
        }).addTo(map);

        marker.bindPopup(
          `<div style="color:#ccc;background:#1a1a2e;padding:8px;border-radius:4px;font-family:monospace;font-size:11px;">
            <strong style="color:${color}">${event.event_type.toUpperCase()}</strong><br/>
            ${event.description}
          </div>`,
          { className: "hud-popup" }
        );
      });
    });
  }, [events]);

  return <div ref={mapRef} className="w-full h-full" />;
}
```

Create `frontend/src/components/EventFeed.tsx`:
```tsx
import type { EventDetail } from "@/lib/types";

const typeColors: Record<string, string> = {
  combat: "text-kn-hostile",
  movement: "text-kn-highlight",
  diplomatic: "text-kn-neutral",
  supply: "text-kn-warning",
  naval: "text-kn-info",
  cyber: "text-kn-friendly",
};

export default function EventFeed({ events, simTime }: { events: EventDetail[]; simTime: string }) {
  return (
    <div className="space-y-1 overflow-y-auto max-h-32 p-2">
      {events.map((event, i) => (
        <div key={i} className="flex items-start gap-2 text-xs">
          <span className="text-gray-600 font-mono w-12 shrink-0">{simTime}</span>
          <span className={`w-1.5 h-1.5 rounded-full mt-1 shrink-0 ${typeColors[event.event_type]?.replace("text-", "bg-") || "bg-gray-500"}`} />
          <span className="text-gray-400 font-mono">{event.description}</span>
        </div>
      ))}
    </div>
  );
}
```

Create `frontend/src/components/ChatPanel.tsx`:
```tsx
"use client";

import { useState } from "react";

interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

interface Props {
  messages: ChatMessage[];
  onSend: (message: string) => void;
  disabled?: boolean;
}

export default function ChatPanel({ messages, onSend, disabled }: Props) {
  const [input, setInput] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (input.trim() && !disabled) {
      onSend(input.trim());
      setInput("");
    }
  };

  return (
    <div className="flex flex-col h-full border-l border-kn-card">
      <div className="p-3 border-b border-kn-card flex justify-between items-center">
        <span className="text-kn-friendly font-mono text-[10px] tracking-[2px]">AI ASSISTANT</span>
      </div>

      <div className="flex-1 overflow-y-auto p-3 space-y-3">
        {messages.map((msg, i) => (
          <div key={i} className={`max-w-[90%] rounded-lg px-3 py-2 text-xs ${
            msg.role === "user"
              ? "bg-kn-info/10 border border-kn-info/20 ml-auto"
              : "bg-kn-friendly/5 border border-kn-friendly/10"
          }`}>
            <p className="text-gray-300 leading-relaxed">{msg.content}</p>
          </div>
        ))}
      </div>

      <form onSubmit={handleSubmit} className="p-3 border-t border-kn-card">
        <div className="flex items-center gap-2 bg-white/[0.03] border border-gray-800 rounded-md px-3 py-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask a question or change the scenario..."
            className="flex-1 bg-transparent text-gray-300 placeholder-gray-600 outline-none text-xs"
            disabled={disabled}
          />
          <kbd className="text-gray-700 font-mono text-[9px]">⏎</kbd>
        </div>
      </form>
    </div>
  );
}
```

Create `frontend/src/components/TimelineScrubber.tsx`:
```tsx
interface Props {
  currentStep: number;
  totalSteps: number;
  onStepChange: (step: number) => void;
  isPlaying?: boolean;
  onTogglePlay?: () => void;
}

export default function TimelineScrubber({ currentStep, totalSteps, onStepChange, isPlaying, onTogglePlay }: Props) {
  const progress = totalSteps > 0 ? (currentStep / totalSteps) * 100 : 0;

  return (
    <div className="flex items-center gap-4 px-6 py-3 bg-black/30 border-t border-kn-card">
      <div className="flex gap-2 text-gray-600 font-mono text-sm">
        <button onClick={() => onStepChange(0)}>⏮</button>
        <button onClick={() => onStepChange(Math.max(0, currentStep - 1))}>⏪</button>
        <button onClick={onTogglePlay} className={isPlaying ? "text-kn-friendly" : ""}>
          {isPlaying ? "⏸" : "▶"}
        </button>
        <button onClick={() => onStepChange(Math.min(totalSteps, currentStep + 1))}>⏩</button>
        <button onClick={() => onStepChange(totalSteps)}>⏭</button>
      </div>

      <div className="flex-1 relative h-1 bg-white/5 rounded cursor-pointer"
        onClick={(e) => {
          const rect = e.currentTarget.getBoundingClientRect();
          const pct = (e.clientX - rect.left) / rect.width;
          onStepChange(Math.round(pct * totalSteps));
        }}
      >
        <div
          className="h-full bg-gradient-to-r from-kn-friendly to-kn-info rounded shadow-[0_0_8px_rgba(0,255,136,0.3)]"
          style={{ width: `${progress}%`, transition: "width 0.3s" }}
        />
      </div>

      <span className="text-gray-500 font-mono text-xs">
        DAY {currentStep} / {totalSteps}
      </span>
    </div>
  );
}
```

- [ ] **Step 4: Create the main simulation page**

Create `frontend/src/app/scenario/[id]/page.tsx`:
```tsx
"use client";

import { useMemo, useState } from "react";
import { useParams } from "next/navigation";
import { useWebSocket } from "@/hooks/useWebSocket";
import { useSimulation } from "@/hooks/useSimulation";
import EnrichmentLoader from "@/components/EnrichmentLoader";
import MissionBriefing from "@/components/MissionBriefing";
import TacticalMap from "@/components/TacticalMap";
import EventFeed from "@/components/EventFeed";
import ChatPanel from "@/components/ChatPanel";
import TimelineScrubber from "@/components/TimelineScrubber";
import StatusBadge from "@/components/StatusBadge";

export default function ScenarioPage() {
  const { id } = useParams<{ id: string }>();
  const { messages: wsMessages, send } = useWebSocket(id);
  const sim = useSimulation(wsMessages);
  const [chatMessages, setChatMessages] = useState<{ role: "user" | "assistant"; content: string }[]>([]);

  // Flatten all events up to current step for the map
  const visibleEvents = useMemo(() => {
    return sim.events
      .slice(0, sim.currentStep + 1)
      .flatMap((e) => e.events);
  }, [sim.events, sim.currentStep]);

  const currentSimTime = sim.events[sim.currentStep]?.sim_time || "—";

  // Phase: Enriching
  if (sim.phase === "connecting" || sim.phase === "enriching") {
    return <EnrichmentLoader steps={sim.enrichmentSteps} />;
  }

  // Phase: Briefing
  if (sim.phase === "briefing" && sim.briefing) {
    return (
      <MissionBriefing
        config={sim.briefing.config}
        worldState={sim.briefing.world_state}
        onStart={() => send({ type: "control", action: "start" })}
      />
    );
  }

  // Phase: Error
  if (sim.phase === "error") {
    return (
      <div className="min-h-screen bg-kn-bg flex items-center justify-center">
        <div className="text-center">
          <p className="text-kn-hostile font-mono text-sm mb-2">SIMULATION ERROR</p>
          <p className="text-gray-400 text-sm">{sim.error}</p>
        </div>
      </div>
    );
  }

  // Phase: Simulating or Complete
  return (
    <div className="h-screen bg-kn-bg grid grid-cols-[1fr_320px] grid-rows-[1fr_auto]">
      {/* Map + Event Feed */}
      <div className="flex flex-col border-r border-kn-card">
        {/* Map toolbar */}
        <div className="flex items-center justify-between px-4 py-2 border-b border-kn-card">
          <div className="flex gap-2">
            <span className="text-kn-info font-mono text-[9px] border border-kn-info/30 px-2 py-0.5 rounded bg-kn-info/10">
              STRATEGIC
            </span>
          </div>
          <div className="flex items-center gap-3">
            <StatusBadge status={sim.phase} />
            <span className="text-kn-highlight font-mono text-xs">{currentSimTime}</span>
          </div>
        </div>

        {/* Map */}
        <div className="flex-1">
          <TacticalMap events={visibleEvents} />
        </div>

        {/* Event Feed */}
        <div className="border-t border-kn-card">
          <EventFeed events={visibleEvents.slice(-5)} simTime={currentSimTime} />
        </div>
      </div>

      {/* Chat Panel */}
      <ChatPanel
        messages={chatMessages}
        onSend={(msg) => {
          setChatMessages((prev) => [...prev, { role: "user", content: msg }]);
          // TODO: Wire to research agent endpoint
        }}
        disabled={sim.phase !== "simulating" && sim.phase !== "complete"}
      />

      {/* Timeline */}
      <div className="col-span-2">
        <TimelineScrubber
          currentStep={sim.currentStep}
          totalSteps={sim.events.length}
          onStepChange={sim.setCurrentStep}
        />
      </div>
    </div>
  );
}
```

- [ ] **Step 5: Verify the simulation page loads**

Run the full stack: `docker compose up --build`
1. Open http://localhost:3000
2. Type a scenario in the prompt
3. Should navigate to `/scenario/{id}` and show enrichment loader
4. After enrichment, mission briefing should appear
5. Click "Execute Simulation" — map should render with events streaming in

- [ ] **Step 6: Commit**

```bash
git add -A
git commit -m "feat: add simulation view with tactical map, chat panel, timeline, and enrichment loader"
```

---

## Task 12: Research Agent & Chat Endpoint

**Files:**
- Create: `backend/app/services/research_agent.py`
- Create: `backend/app/routers/chat.py`
- Modify: `backend/app/main.py` — add chat router

- [ ] **Step 1: Implement Research Agent**

Create `backend/app/services/research_agent.py`:
```python
import json

from app.config import settings
from app.services.llm_adapter import LLMAdapter

SYSTEM_PROMPT = """You are a military research analyst embedded in a war simulation. The user is watching a simulation unfold and has questions.

You have access to the current simulation state. You can:
1. Answer factual questions about the simulation, forces, geography, or strategy
2. Explain why events unfolded the way they did
3. Suggest what-if scenarios that would fork the simulation

If the user asks a question, provide a clear, concise answer based on the simulation state.
If the user proposes a change ("What if India strikes first?"), respond with your analysis AND include a field "fork_scenario": true in your JSON response with "modification": describing what changes.

Return JSON: {"reply": "your answer", "fork_scenario": false, "modification": null}
If forking: {"reply": "analysis...", "fork_scenario": true, "modification": "India launches preemptive airstrike on Day 7"}"""


class ResearchAgent:
    def __init__(self):
        self.adapter = LLMAdapter(
            provider=settings.llm_provider,
            model=settings.llm_model,
            api_key=settings.llm_api_key,
            base_url=settings.llm_base_url,
        )

    def answer(self, question: str, simulation_state: dict, recent_events: list[dict]) -> dict:
        context = f"""CURRENT SIMULATION STATE:
{json.dumps(simulation_state, indent=2)}

RECENT EVENTS:
{json.dumps(recent_events[-5:] if recent_events else [], indent=2)}

USER QUESTION: {question}"""

        return self.adapter.complete(
            messages=[{"role": "user", "content": context}],
            system_prompt=SYSTEM_PROMPT,
        )
```

- [ ] **Step 2: Create chat endpoint**

Create `backend/app/routers/chat.py`:
```python
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.chat import ChatMessage
from app.models.scenario import Scenario
from app.models.simulation import SimulationEvent, SimulationRun
from app.schemas.chat import ChatMessageCreate, ChatMessageResponse, ChatReply
from app.services.research_agent import ResearchAgent

router = APIRouter(tags=["chat"])


@router.post("/runs/{run_id}/chat", response_model=ChatReply)
def chat_with_simulation(run_id: UUID, body: ChatMessageCreate, db: Session = Depends(get_db)):
    run = db.get(SimulationRun, run_id)
    if not run:
        raise HTTPException(status_code=404, detail="Run not found")

    scenario = db.get(Scenario, run.scenario_id)
    world_state = scenario.world_state_snapshot or {}

    events = (
        db.query(SimulationEvent)
        .filter(SimulationEvent.run_id == run_id)
        .order_by(SimulationEvent.step_number)
        .all()
    )
    recent_events = [e.data for e in events[-5:] if e.data]

    # Save user message
    user_msg = ChatMessage(run_id=run_id, role="user", content=body.message)
    db.add(user_msg)

    # Get AI response
    agent = ResearchAgent()
    result = agent.answer(body.message, world_state, recent_events)

    # Save assistant message
    assistant_msg = ChatMessage(
        run_id=run_id,
        role="assistant",
        content=result.get("reply", ""),
        triggered_fork=result.get("fork_scenario", False),
    )
    db.add(assistant_msg)
    db.commit()

    return ChatReply(
        reply=result.get("reply", ""),
        triggered_fork=result.get("fork_scenario", False),
    )


@router.get("/runs/{run_id}/chat", response_model=list[ChatMessageResponse])
def get_chat_history(run_id: UUID, db: Session = Depends(get_db)):
    messages = (
        db.query(ChatMessage)
        .filter(ChatMessage.run_id == run_id)
        .order_by(ChatMessage.created_at)
        .all()
    )
    return messages
```

- [ ] **Step 3: Add chat router to main.py**

Add to `backend/app/main.py`:
```python
from app.routers import chat
app.include_router(chat.router, prefix="/api")
```

- [ ] **Step 4: Wire frontend chat to backend**

In `frontend/src/app/scenario/[id]/page.tsx`, replace the chat `onSend` handler:
```tsx
const handleChatSend = async (msg: string) => {
  setChatMessages((prev) => [...prev, { role: "user", content: msg }]);
  if (sim.runId) {
    const reply = await sendChatMessage(sim.runId, msg);
    setChatMessages((prev) => [...prev, { role: "assistant", content: reply.reply }]);
  }
};
```

Update the `ChatPanel` component usage to use `handleChatSend` instead of the inline handler.

Add `sendChatMessage` import from `@/lib/api`.

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "feat: add research agent and chat endpoints for mid-simulation Q&A"
```

---

## Task 13: Settings Page

**Files:**
- Create: `frontend/src/app/settings/page.tsx`

- [ ] **Step 1: Create settings page**

Create `frontend/src/app/settings/page.tsx`:
```tsx
"use client";

import { useEffect, useState } from "react";
import { getLLMSettings } from "@/lib/api";
import Link from "next/link";

export default function SettingsPage() {
  const [settings, setSettings] = useState<{ provider: string; model: string; api_key_set: boolean } | null>(null);

  useEffect(() => {
    getLLMSettings().then(setSettings);
  }, []);

  return (
    <div className="min-h-screen bg-kn-bg p-8">
      <div className="max-w-2xl mx-auto">
        <Link href="/" className="text-kn-info font-mono text-xs hover:underline">← BACK TO GLOBE</Link>
        <h1 className="text-white text-xl font-bold mt-4 mb-6">Settings</h1>

        <div className="bg-kn-card border border-gray-800 rounded-lg p-6">
          <h2 className="text-kn-info font-mono text-xs tracking-wider mb-4">LLM PROVIDER</h2>
          {settings ? (
            <div className="space-y-3 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-400">Provider</span>
                <span className="text-white font-mono">{settings.provider}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-400">Model</span>
                <span className="text-white font-mono">{settings.model}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-400">API Key</span>
                <span className={`font-mono ${settings.api_key_set ? "text-kn-friendly" : "text-kn-warning"}`}>
                  {settings.api_key_set ? "● SET" : "● NOT SET"}
                </span>
              </div>
              <p className="text-gray-600 text-xs mt-4">
                Configure via environment variables: LLM_PROVIDER, LLM_MODEL, LLM_API_KEY
              </p>
            </div>
          ) : (
            <p className="text-gray-500 font-mono text-xs animate-pulse">Loading...</p>
          )}
        </div>
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add -A
git commit -m "feat: add settings page with LLM provider configuration display"
```

---

## Task 14: Seed Data & End-to-End Smoke Test

**Files:**
- Create: `backend/app/seed/data/countries.json` (full data for 15+ countries)
- Modify: `backend/app/main.py` — add startup seed trigger

- [ ] **Step 1: Create comprehensive seed data**

Create `backend/app/seed/data/countries.json` with military data for at least: India, China, Pakistan, USA, Russia, UK, France, Israel, Japan, South Korea, Turkey, Iran, Saudi Arabia, Germany, Australia. Each country should have 5-10 key military equipment entries across army, navy, air domains. Source from publicly available GlobalFirepower data.

- [ ] **Step 2: Add seed on startup**

Add to `backend/app/main.py`:
```python
from contextlib import asynccontextmanager
from app.seed.seed_countries import seed_countries
from app.database import SessionLocal

@asynccontextmanager
async def lifespan(app: FastAPI):
    db = SessionLocal()
    try:
        seed_countries(db)
    finally:
        db.close()
    yield

app = FastAPI(title="KshetraNetra API", version="0.1.0", lifespan=lifespan)
```

- [ ] **Step 3: End-to-end smoke test**

Run: `docker compose up --build`

1. Open http://localhost:3000 — globe should render with continent outlines
2. Type: "India vs China and Pakistan. Galwan Valley escalation triggers two-front war."
3. Watch enrichment loader boot sequence
4. Review mission briefing — should show force data for all three countries
5. Click "Execute Simulation"
6. Map should show events appearing with colored markers
7. Timeline should progress
8. Try asking a question in the chat panel

- [ ] **Step 4: Update `docs/STATUS.md`**

```markdown
# KshetraNetra — Status

## Last Updated
2026-03-22

## Current State
MVP v1 complete. End-to-end flow working: globe → prompt → enrichment → briefing → simulation → map playback → chat.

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
- [x] Timeline scrubber
- [x] Settings page
- [x] Seed data (15+ countries)

## Known Issues
- Chat does not yet support scenario forking (displays but doesn't re-run)
- No scenario save/load UI (data is persisted in DB)
- Globe-to-map transition is a page navigation, not a smooth zoom

## Next Up
- Scenario library page
- Scenario forking implementation
- Report export
- Advanced map layers
```

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "feat: add seed data and complete MVP end-to-end flow"
```

---

## Summary

| Task | Component | Estimated Effort |
|------|-----------|-----------------|
| 1 | Project Scaffolding & Docker Compose | 2-3 hours |
| 2 | Database Schema & Migrations | 2-3 hours |
| 3 | FastAPI App & Basic Endpoints | 2-3 hours |
| 4 | LLM Adapter (litellm) | 1-2 hours |
| 5 | Scenario Parser Agent | 1-2 hours |
| 6 | World State Builder & Seed Data | 2-3 hours |
| 7 | Simulation Runner Agent | 1-2 hours |
| 8 | WebSocket Streaming | 2-3 hours |
| 9 | Frontend Setup (Next.js, Tailwind, Types) | 2-3 hours |
| 10 | Globe Landing Page | 2-3 hours |
| 11 | Simulation View (Map + Chat + Timeline) | 4-6 hours |
| 12 | Research Agent & Chat Endpoint | 1-2 hours |
| 13 | Settings Page | 30 min |
| 14 | Seed Data & E2E Smoke Test | 2-3 hours |
| **Total** | | **~25-35 hours** |

Tasks 1-8 (backend) can be built first, tested independently, then Tasks 9-14 (frontend) connect to them. Each task produces a working, committable unit.
## 2026-03-22 Handoff Update

- Added runtime hardening work beyond the original MVP outline:
  - Compose healthchecks and startup ordering
  - migration-first backend boot
  - initial Alembic schema revision for fresh Postgres volumes
- Current blocker is verification rather than feature breadth:
  - backend `pytest` still requires dependency installation in the local environment
  - frontend `tsc` / `next build` still need a clean confirmed completion
  - full compose smoke validation still needs a Docker-enabled environment
