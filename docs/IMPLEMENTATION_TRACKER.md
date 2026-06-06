# Implementation Tracker

**Last updated:** 2026-06-06  
**Branch:** `main` (Phase 9 Gemini + logging merged)

Living checklist. Phase 8 executed via `docs/NEXT_IMPLEMENTATION_PLAN.md`.

## P0 — Prove the product

| Item | Status | Notes |
|------|--------|-------|
| Alembic single head | **Done** | `20260606_0002` |
| Docker Compose smoke | Ready | `scripts/docker-smoke.sh` (needs Docker + `.env`) |
| Manual E2E docs | **Done** | `docs/HANDOFF.md` |
| Real LLM E2E (War Room → first event) | **Ready** | Gemini key wired; user sets `GEMINI_API_KEY` — see `docs/LLM_SETUP.md` |
| Full-stack logging | **Done** | Ring buffer, client-logs, frontend logger, live log tail |
| Gemini LLM provider | **Done** | `_resolve_model`, settings reachable ping, env docs |
| Enrichment (World Bank + ACLED) | **Done** | Enabled in `docker-compose.yml` |
| User research (5 sessions) | Not started | `docs/USER_RESEARCH.md` |
| Playwright E2E suite | **Done** | `e2e/smoke.spec.ts` + `e2e/auth.spec.ts`; CI job |

## P1 — Data & trust

| Item | Status | Notes |
|------|--------|-------|
| Phase 2 API wiring | **Done** | 120+ pages use `useApiData` |
| Phase 4 editable DB + CRUD | **Done** | sanctions, bases, exercises, treaties, forces, equipment |
| Admin reseed endpoint | **Done** | `POST /api/admin/reseed-domains` + health UI button |
| Admin domain editor UI | **Done** | `/admin/domains` |
| Equipment DB model | **Done** | `equipment` table + inventory CRUD |
| External enrichment on in staging | Not started | Flags in compose |
| SIPRI/IISS live refresh | Partial | Adapters + tests; off by default |

## P2 — Simulation depth

| Item | Status | Notes |
|------|--------|-------|
| Math plug-ins (Lanchester) | **Done** | `math_models.py` + simulation_runner integration |
| Monte Carlo / batch runs | **Done** | `/api/batch-runs`, `/scenarios/[id]/batch` |
| Multi-user same scenario | Not started | |

## P3 — Real-time platform

| Item | Status | Notes |
|------|--------|-------|
| Global alert WS | **Done** | `/ws/alerts`, `GlobalAlertBanner` |
| Live dashboard counters | **Done** | `/api/analytics/live`, `LiveCounters` |
| Push notifications | **Done** | `/settings/notifications` |
| Live map movement animation | **Done** | `TacticalMap` liveMode |

## P4 — Engineering maturity

| Item | Status | Notes |
|------|--------|-------|
| GitHub Actions CI | **Done** | pytest + tsc + Jest + Playwright smoke |
| Frontend unit tests (Jest) | **Done** | 69 tests, 60%+ coverage threshold |
| HttpOnly cookie auth | **Done** | Cookie primary, Bearer fallback |
| Sentry / structured logging | **Done** | Phase 7 |
| Nginx TLS | **Done** | `nginx/` + prod compose |
| Redis rate limits | **Done** | `REDIS_URL` optional |
| Fly.io deploy workflow | **Done** | `docs/DEPLOY.md` |
| Bulk scenario admin UI | **Done** | `/admin/scenarios` |

## P5 — UX polish

| Item | Status | Notes |
|------|--------|-------|
| Unified design tokens | **Done** | HUD tokens across app pages |
| Env setup wizard | Done | `EnvSetupWizard` on `/system/health` |
| Expanded `/help` matrix | **Done** | 41 capability rows |
| War Room history tab | **Done** | `SimulationHistoryPanel` |
| Mobile hamburger nav | **Done** | `GlobalSidebar` <md |
| Wave 14+ (3D map, widgets) | Not started | |

## Test counts (2026-06-06)

- Backend: **199** pytest (`uv run pytest tests/ -q`)
- Frontend: **74** Jest (`npm test -- --runInBand --forceExit`)

## Intentional `useApiData` exceptions (14 pages)

`login`, `register`, `page.tsx` (landing), `war-room`, `scenarios`, `scenario/[id]`, `compare`, `templates`, `help`, `onboarding`, `shared/[token]`, `system/health`, `docs/api`, `docs/architecture`