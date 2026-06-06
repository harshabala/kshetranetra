# KshetraNetra — Handoff Document

## Last Updated
2026-06-05 (Phase 7 production hardening on `main`)

## Current State
**Branch:** `main`

**Version:** v3.5 — Production-ready baseline for new feature work.

- API security (JWT on `/api/*`, tenant isolation, WS auth)
- Product roadmap shipped (War Room default login, `/help`, `/onboarding`, `/settings/llm`, demo badges, nav groups)
- **168 backend tests** + **23 frontend Jest tests** (~4s / ~2s)
- Phase 7: JSON logging (prod), security headers, rate limits, `X-Request-ID`, enhanced `/api/health`, `docker-compose.prod.yml`
- Frontend `tsc` clean

**Hero flow:** War Room (`/war-room`) — `LiveSimulationWorkspace` (prompt → enrichment → tactical map → analyst chat → fork/export). Launch is **not** hard-blocked when the LLM key is missing; UI shows readiness banner and optional toast (see `docs/LLM_SETUP.md`).

**Repo:** https://github.com/harshabala/KshetraNetra (private)

---

## Authentication & Security (required reading)

### Environment (backend will not start without these)
| Variable | Purpose |
|----------|---------|
| `JWT_SECRET` | Required. No hardcoded fallback. Generate: `python -c "import secrets; print(secrets.token_urlsafe(32))"` |
| `DB_USER` / `DB_PASSWORD` | Required for Postgres (Docker Compose) |
| `LLM_PROVIDER` / `LLM_MODEL` / `LLM_API_KEY` | Simulation engine (Ollama local or Claude/OpenAI) |
| `ENVIRONMENT` / `CORS_ORIGINS` | `production` enables JSON logs; comma-separated frontend origins |
| `SENTRY_DSN` | Optional — `pip install -e ".[prod]"` in backend image |
| `RATE_LIMIT_*` | Auth 20/min, API 300/min (disabled when `TESTING=true`) |

Copy from `.env.example` at repo root and `backend/.env.example` for backend-only runs.

**Production Compose:** `docker compose -f docker-compose.prod.yml up --build` (2 uvicorn workers, `npm start`, Nginx TLS on 80/443).

### TLS (Nginx termination)

Generate a self-signed certificate for staging/local HTTPS before starting prod Compose:

```bash
mkdir -p nginx/ssl
openssl req -x509 -newkey rsa:4096 \
  -keyout nginx/ssl/key.pem \
  -out nginx/ssl/cert.pem \
  -days 365 -nodes \
  -subj '/CN=localhost'
```

Nginx proxies `/api/` and `/ws/` to the backend and `/` to the frontend. HTTP on port 80 redirects to HTTPS. For a real domain, replace the self-signed cert with Let's Encrypt (certbot) or your CA-issued cert in `nginx/ssl/`.

### API auth model
- **Protected:** All routers mounted via `_api()` in `backend/app/main.py` use `Depends(get_current_user)`.
- **Public:**
  - `GET /api/health`
  - `POST /api/auth/register`, `POST /api/auth/login`
  - `GET /api/shared/{token}` — read-only shared briefing (no JWT)
- **Admin-only:** `/api/admin/*` requires `role=admin` (`get_admin_user`).

### Ownership / tenant isolation
- Shared helpers: `backend/app/dependencies/ownership.py`
- `GET /api/scenarios` — filtered by `user_id` (admins see all).
- `runs`, reports, compare, share **creation** — owner (or admin) only.
- Scenarios with `user_id=NULL` — **403** for non-admins.
- WebSockets: `?token=<JWT>` on `/ws/simulation/{id}` and `/ws/annotations/{id}`.

### Frontend auth
- Token: `localStorage` keys `kshetra_token` / `kshetra_user` (XSS tradeoff documented in project rules).
- `fetchApi` attaches `Authorization: Bearer` on GET/POST when token present.
- `authFetchApi` in `frontend/src/lib/auth.ts` — throws if no token.
- WebSocket URLs: `getWebSocketUrl(path, token)` in `frontend/src/lib/auth.ts`.

---

## What's Done (high level)

### Core Simulation Engine
- Globe landing → prompt → enrichment → briefing → simulation → playback → chat → fork/branch
- 4 LLM agents: Scenario Parser, World State Builder, Simulation Runner, Research Agent
- Provider-agnostic LLM via litellm (Claude, OpenAI, Ollama)
- Operator tempo/intensity controls, mid-simulation forking
- **War Room** live workspace (`frontend/src/components/LiveSimulationWorkspace.tsx`)

### Tactical Map
- Leaflet with dark/light tile switching
- Force/supply/air-defense layers, annotations, drawings (WebSocket)
- Geospatial event search, timeline, branch comparison UI

### Data & Admin
- World Bank, GDELT/ACLED, news adapters; SCD Type 2; admin refresh + bulk delete
- Arsenal `/inventory`, analytics, 50+ domain API routers (all JWT-protected)

### Export & Sharing
- PDF, Markdown, HTML replay; share links via `POST /api/runs/{id}/share` (auth required)

---

## Verification

### Full stack verification
```bash
./scripts/verify-stack.sh    # compose config + pytest + tsc
./scripts/docker-smoke.sh    # requires .env + Docker Desktop
```

### Backend tests (SQLite in-memory — **no Docker required**)
```bash
cd backend
uv venv && uv pip install -e ".[dev]"
uv run pytest tests/ -q
```

**Fast security subset** (~50 tests, ~3s):
```bash
uv run pytest tests/test_api_scenarios.py tests/test_api_runs.py tests/test_admin.py \
  tests/test_bases.py tests/test_annotations.py tests/test_drawings.py tests/test_map_layers.py -q
```

**Fixtures:** `auth_headers`, `auth_user`, `admin_headers` in `backend/tests/conftest.py`.  
**Note:** Full suite (**168 tests**, ~4s) uses session-scoped `client` fixture. `TESTING=true` skips rate limits and heavy `seed_all` on app startup.

### Frontend
```bash
cd frontend
npm run typecheck    # tsc --noEmit
npm test             # Jest unit tests (23), ~2s with --runInBand --forceExit
npm run test:coverage
npm run build        # needs NODE_OPTIONS in package.json for globe.gl memory
```

### Docker smoke (optional)
```bash
docker compose up --build
# Requires JWT_SECRET, DB_USER, DB_PASSWORD in .env
```

## Manual E2E Verification (no Docker required)

1. Start Postgres locally: `brew services start postgresql@16` or use Compose DB-only:
   ```bash
   docker compose up db -d
   ```
2. Set env: `export JWT_SECRET=... DB_USER=... DB_PASSWORD=... LLM_API_KEY=...`
3. Backend: `cd backend && uv run uvicorn app.main:app --reload --port 8000`
4. Frontend: `cd frontend && npm run dev`
5. Open http://localhost:3000 → register → log in → War Room → type scenario → verify streaming events appear on tactical map.
6. Check http://localhost:8000/docs for Swagger UI.

---

## Git State (2026-06-05)
- Latest security commit: `e817400` — `fix(security): enforce JWT on API surface and tenant isolation`
- Prior: LiveSimulationWorkspace (sdd-1), Darkstar UI, Alembic linearization
- **Uncommitted WIP may still exist** — Docker files, nuclear/war-room pages, debug scripts; review `git status` before push

---

## Alembic Migration Chain
`0001` (initial) → `0002` (map layers) → `0003` (share token) → `0004` (entity key) → `0005` (news/conflict) → `0006` (annotations) → `0007` (templates) → `0008` (drawings) → `0009` (changelog) → `20260322_*` / `20260405_*` (users + domain tables, linearized)

---

## Key File Locations
| Area | Path |
|------|------|
| Router auth wiring | `backend/app/main.py` (`API_AUTH`, `_api()`, public `shared` + `auth`) |
| Ownership checks | `backend/app/dependencies/ownership.py` |
| JWT deps | `backend/app/dependencies/auth.py` |
| Runs / share | `backend/app/routers/runs.py`, `shared.py` |
| Test auth fixtures | `backend/tests/conftest.py` |
| Frontend API + JWT | `frontend/src/lib/api.ts`, `frontend/src/lib/auth.ts` |
| War Room UI | `frontend/src/components/LiveSimulationWorkspace.tsx`, `frontend/src/app/war-room/page.tsx` |
| LLM setup guide | `docs/LLM_SETUP.md` |
| Living status log | `docs/STATUS.md` |
| Backend venv | `backend/.venv` (Python 3.12, use `uv`) |

---

## Next Steps (priority order)
1. Merge `feature/sdd-gap-closure` after CI green
2. **Docker smoke** — `./scripts/docker-smoke.sh` with `.env`
3. **Configure LLM** — `docs/LLM_SETUP.md` or `/settings/llm` for live War Room runs
4. **User research** — `docs/USER_RESEARCH.md` (5 analyst sessions)
5. **Phase 4 tail** — admin CRUD for bases/exercises/weapons; optional `admin/reseed-domains`
6. **Phase 5** — real-time platform (WS alerts, live counters)
7. **Production deploy** — `docker compose -f docker-compose.prod.yml up`, set `CORS_ORIGINS` + `SENTRY_DSN`
6. **Wave 14+ product** — 3D equipment renders, game-style map overlays, dashboard widgets

See `docs/IMPLEMENTATION_TRACKER.md` for the full gap checklist.

---

## Important Notes
- Do **not** claim "all routers authenticated" without excluding `auth` and `GET /api/shared/{token}` — see STATUS.md v3.4 wording.
- Frontend build needs `NODE_OPTIONS='--max-old-space-size=4096'` (in `package.json` `build` script).
- `tsc` can take 90+ seconds — allow timeout buffer in CI/agents.
- Theme toggle auto-switches Leaflet tiles via MutationObserver.
- External enrichment off by default (`enable_external_enrichment=false`).
- Register/login at `/register` and `/login` before using War Room or scenario library.