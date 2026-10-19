# KshetraNetra — Agent Orientation

**Product:** Turn-based geopolitical **wargame** (not encyclopedia-first).  
**Core loop:** Player commands one side → LLM game master resolves each turn → map + panels visualize → AAR at end.

## Before You Start

1. Read [`docs/STATUS.md`](docs/STATUS.md) — current phase, test counts, known issues
2. Read [`docs/WARGAME_MASTER_PLAN.md`](docs/WARGAME_MASTER_PLAN.md) — canonical task list & Scene schema
3. Follow [`docs/CONVENTIONS.md`](docs/CONVENTIONS.md) — code patterns

## Primary Routes (what users see)

| Route | Purpose |
|-------|---------|
| `/play` | **Main product** — scenario hub + `WargameShell` in-game |
| `/my-wars` | Session list, replay, branch, share |
| `/codex` | Reference library (forces, nuclear, cyber, history, …) |
| `/settings/simulation` | LLM + image + video provider tabs |
| `/war-room` | Legacy free-form LLM simulation (secondary) |

Landing (`/`) hero → **Start a War** → `/play`. Sidebar nav: **Play · Codex · My Wars · Settings**.

## Wargame Architecture (touch these files)

### Backend
| Path | Role |
|------|------|
| `app/services/wargame_master.py` | Turn engine: `start_game`, `resolve_turn` |
| `app/routers/wargame.py` | `POST /start`, `POST /decide`, sessions, share, recap |
| `app/schemas/wargame.py` | Scene/Turn Pydantic models (canonical contract) |
| `app/models/game_session.py` | `GameSession`, `GameTurn` tables |
| `app/prompts/` | Centralized game-master & image prompt templates |
| `app/services/wargame_presets.py` | Preset loader (`errant-missile` is canonical) |
| `app/services/outcome_engine.py` | Victory/scoring adjudication |
| `app/services/nuclear_adjudicator.py` | Nuclear threshold logic |
| `app/services/image_gen.py` | Async per-turn imagery |
| `app/services/video_gen.py` | Opt-in cinematic recap |

### Frontend
| Path | Role |
|------|------|
| `app/play/page.tsx` | Hub ↔ shell routing, auth/guest gate |
| `components/wargame/WargameHub.tsx` | Scenario picker, side selector, tutorial CTA |
| `components/wargame/WargameShell.tsx` | In-game HUD frame |
| `components/wargame/DecisionDeck.tsx` | Choice cards + free text |
| `components/wargame/AfterActionReport.tsx` | End-of-war AAR + commander stats |
| `hooks/useWargame.ts` | Client state machine (`idle → starting → … → complete`) |
| `lib/wargame.ts` | TS types mirroring Scene schema |

## Auth & Guest Mode

- All `/api/*` requires JWT except `POST/GET /api/auth/*` and public `GET /api/shared/*`, `GET /api/wargame/presets`, `GET /api/settings/*` (read-only status; mutations and model scans are admin-only), `GET /api/health`
- Dev guest: `POST /api/auth/dev-guest` (frontend `AuthManager.ensureGuestBackendSession()`)
- Enabled when `NODE_ENV=development` or `NEXT_PUBLIC_DEV_GUEST_MODE=true`; never in production (backend refuses to boot with `DEV_GUEST_MODE=true`). Each guest is an isolated user.

## Scene Schema (the contract)

Every turn is a `Scene` JSON object. Key fields: `situation`, `map.highlights[]`, `active_domains[]`, `escalation_level`, `forces_status`, `choices[]`, `outcome`, `visuals`. Full spec in `WARGAME_MASTER_PLAN.md` §4.

**Rule:** Backend validates every LLM output against this schema; frontend renders only what Scene provides.

## Phase Status (2026-10-19)

Phases **0–12 complete** (hardening included; admin cost telemetry at
`/admin/wargame-telemetry`). The app has never been deployed. Still open:
a live-stack manual smoke and a 10-turn latency audit, which both need an LLM
key and Docker. See `docs/plans/2026-10-19-path-to-10.md` and `docs/STATUS.md`.

## Verification Checklist

```bash
# Everything CI checks except PostGIS migrations (add --e2e for Playwright)
scripts/verify-local.sh

# Backend (914 tests; Python 3.12 via backend/.python-version)
cd backend && uv sync --frozen --extra dev --extra prod
uvx ruff@0.15.22 check . && TESTING=true uv run pytest tests/ -q

# Frontend: lint fails on warnings
cd frontend && npm run lint && npm run typecheck && npm test

# API smoke pre-check (stack must be running)
./scripts/smoke-errant-missile.sh

# Full manual playthrough
# → docs/SMOKE_ERRANT_MISSILE.md
```

## Quick Start

```bash
docker compose up
# Frontend: http://localhost:3000/play
# Backend:  http://localhost:8000/docs
```

## Key Rules

- **Wargame-first:** New features should serve `/play` or contextual Codex panels — avoid adding top-level encyclopedia nav
- Update `docs/STATUS.md` after finishing work
- All DB changes need Alembic migrations
- Run `scripts/verify-local.sh` (or at least `ruff` + `pytest`) before committing
- Ground stats in seed data; frame as a **game**, not a forecast
- Image/video generation is **async** — never block turn resolution

## Canonical Test Scenario

**Errant Missile** (`preset_id: errant-missile`, side `IND`). If a change breaks this playthrough, it's a regression. Smoke: `docs/SMOKE_ERRANT_MISSILE.md`.

## Stack

- **Frontend:** Next.js 15, TypeScript, Tailwind, Leaflet
- **Backend:** Python 3.12, FastAPI, SQLAlchemy, litellm
- **Database:** PostgreSQL 16 + PostGIS
- **LLM:** Provider-agnostic via litellm + Composer agent path