# Implementation Tracker

**Last updated:** 2026-06-05  
**Branch:** `main` (Phase 7 production hardening merged)

Living checklist from gap-closure scope review. See `docs/superpowers/plans/2026-06-05-gap-closure.md` for SDD task specs.

## P0 — Prove the product

| Item | Status | Notes |
|------|--------|-------|
| Docker Compose smoke | Ready | `scripts/docker-smoke.sh` (needs Docker + `.env`) |
| Real LLM E2E (War Room → first event) | Not started | Requires user API key |
| User research (5 sessions) | Not started | `docs/USER_RESEARCH.md` |
| Playwright E2E suite | Done (smoke) | `frontend/e2e/smoke.spec.ts` |

## P1 — Data & trust

| Item | Status | Notes |
|------|--------|-------|
| Phase 2 API wiring (45 pages) | **Done** | 120+ pages use `useApiData` |
| Phase 4 editable DB + CRUD | **Core done** | nuclear, sanctions (+admin CRUD), bases, exercises, treaties, forces — see `docs/superpowers/plans/2026-06-05-phase-4-domains.md` |
| External enrichment on in staging | Not started | Flags in compose |
| SIPRI/IISS live refresh | Partial | Adapters + tests; off by default |

## P2 — Simulation depth

| Item | Status | Notes |
|------|--------|-------|
| Math plug-ins (Lanchester, etc.) | Not started | Design spec post-MVP |
| Monte Carlo / batch runs | Not started | |
| Multi-user same scenario | Not started | |

## P3 — Real-time platform

| Item | Status | Notes |
|------|--------|-------|
| Global alert WS | Not started | |
| Live dashboard counters | Not started | |
| Push notifications | Not started | |

## P4 — Engineering maturity

| Item | Status | Notes |
|------|--------|-------|
| GitHub Actions CI | Done | `.github/workflows/ci.yml` |
| Frontend unit tests (Jest) | **Core done** | 23 tests — `npm test`; see phase-6 plan |
| HttpOnly cookie auth | Not started | Tail of Phase 7 |
| Sentry / structured logging | **Done** | `logging_setup.py`, optional `SENTRY_DSN`, rate limits, security headers — see phase-7 plan |
| Prod Compose / deploy docs | **Done** | `docker-compose.prod.yml`, `.env.example` ops vars |
| Bulk scenario admin UI | Not started | |

## P5 — UX polish

| Item | Status | Notes |
|------|--------|-------|
| Unified design tokens on all ops pages | Partial | `design-tokens.ts` |
| Env setup wizard | Done | `EnvSetupWizard` on `/system/health` |
| Expanded `/help` matrix | Done | SIMULATE + RESEARCH + SYSTEM sections |
| Wave 14+ (3D map, widgets) | Not started | |

## Intentional `useApiData` exceptions (14 pages)

`login`, `register`, `page.tsx` (landing), `war-room`, `scenarios`, `scenario/[id]`, `compare`, `templates`, `help`, `onboarding`, `shared/[token]`, `system/health`, `docs/api`, `docs/architecture`