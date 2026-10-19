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

- **Frontend:** Next.js 15, TypeScript, Tailwind CSS, globe.gl, Leaflet
- **Backend:** Python 3.12, FastAPI, SQLAlchemy, litellm
- **Database:** PostgreSQL 16 + PostGIS
- **LLM:** Provider-agnostic (Codex, OpenAI, Ollama) via litellm

## Project Structure

- `frontend/` — Next.js app
- `backend/` — FastAPI service
- `docs/` — Architecture, conventions, plans, specs

## Key Rules

- Before starting work, read `docs/STATUS.md`
- After finishing work, update `docs/STATUS.md`
- Follow patterns in `docs/CONVENTIONS.md`
- Run `scripts/verify-local.sh` before committing (ruff, pytest, lint, typecheck, jest, build, audits)
- All database changes need Alembic migrations
