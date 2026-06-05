# Gap Closure Plan (SDD) — 2026-06-05

**Branch:** `feature/sdd-gap-closure`  
**Repo:** `/Users/harshabalakrishnan/Documents/Projects/KshetraNetra`  
**Goal:** Close P0–P1 gaps from scope review without scope creep.

---

## Task 1: Remove iCloud duplicate junk files

**Requirements:**
- Delete all untracked files matching `* 2.*` / `* 2` duplicate pattern under repo root (Finder/iCloud copies).
- Add `.gitignore` rules: `* 2`, `* 2.*`, `* 2/` to prevent re-commit.
- Do not delete legitimate files whose names intentionally contain "2".
- Run `git status` — working tree should show only intentional changes.

**Acceptance:** `git status` has zero `?? "* 2*"` entries; `.gitignore` updated.

---

## Task 2: Documentation alignment

**Requirements:**
- Update `REMAINING_ROADMAP.md`: Phase 2 → **COMPLETE** (120+ pages use `useApiData`; 14 intentional exceptions).
- Update `PHASE_2_WIRING_TASKS.md` header status to COMPLETE with pointer to exceptions list.
- Fix `docs/STATUS.md`: remove contradictory testcontainers-required note; state SQLite pytest is default (158 tests ~8s); Docker optional for compose smoke.
- Add `docs/IMPLEMENTATION_TRACKER.md` with P0–P5 table from gap review and checkboxes.

**Acceptance:** Docs reflect `main` reality; no conflicting test instructions.

---

## Task 3: Stack verification script

**Requirements:**
- Add `scripts/verify-stack.sh` (executable):
  1. `docker compose config` (validates compose file)
  2. `cd backend && uv run pytest tests/ -q`
  3. `cd frontend && npm run typecheck`
- Add `scripts/docker-smoke.sh` that:
  - Requires `.env` with JWT_SECRET, DB_USER, DB_PASSWORD
  - Runs `docker compose up -d --build`, waits for backend health, curls `/api/health` and `/api/stats/public`
  - Tears down with `docker compose down`
- Document in `docs/HANDOFF.md` verification section.

**Acceptance:** Scripts run; pytest + tsc pass locally.

---

## Task 4: GitHub Actions CI

**Requirements:**
- `.github/workflows/ci.yml`:
  - on push/PR to main and feature branches
  - backend: Python 3.12, `uv run pytest tests/ -q`
  - frontend: `npm ci`, `npm run typecheck`
- No secrets required for CI job.

**Acceptance:** Workflow YAML valid; steps match verify-stack backend/frontend checks.

---

## Task 5: Playwright E2E scaffold

**Requirements:**
- Add `@playwright/test` devDependency and `playwright.config.ts`
- Add `frontend/e2e/` with specs from `docs/E2E_TEST_PLAN.md`:
  - Spec 1-lite: home loads
  - Auth: register page renders; login page renders
  - Health: `/system/health` redirects or shows auth gate (unauthenticated)
- Add npm scripts: `test:e2e`, `test:e2e:ui`
- Document in `docs/E2E_TEST_PLAN.md` how to run (needs running stack OR mock — use `webServer` in config if feasible)

**Acceptance:** `npx playwright test` can run against `next dev` with backend optional for static pages.

---

## Task 6: Expand operator help matrix

**Requirements:**
- Expand `frontend/src/app/help/page.tsx` CAPABILITIES to include all SIMULATE + RESEARCH nav routes (from `GlobalSidebar` or equivalent), grouped by category.
- Mark `live: true | partial | static` accurately: War Room/scenarios/analytics = true; seed API pages = partial; auth-only = static.
- Keep existing quick-start section.

**Acceptance:** Matrix has 25+ rows covering hero + top intel modules.

---

## Task 7: Environment setup wizard

**Requirements:**
- Add `frontend/src/components/EnvSetupWizard.tsx` — step checklist: JWT, DB creds, LLM key, optional enrichment flags.
- Integrate on `/system/health` when any check fails (collapsible panel, not blocking).
- Reuse existing health API fields from system health page.

**Acceptance:** Wizard shows pass/fail per env dimension with links to `/settings/llm` and docs.

---

## Task 8: Phase 4 pilot — nuclear router DB-backed

**Requirements:**
- Update `backend/app/routers/nuclear.py` to query `NuclearArsenal` table when rows exist; fall back to `nuclear_arsenals.json` if empty.
- Response shape unchanged for frontend (`country`, `total_warheads`, etc.) — map DB rows to legacy JSON shape in router.
- Add test in `backend/tests/test_nuclear_router.py`: empty DB → JSON; seeded DB → DB rows.
- Ensure `seed_loader.seed_nuclear` runs on app startup when table empty (verify existing path in `main.py`).

**Acceptance:** Tests pass; `/api/nuclear` works in SQLite test DB.

---

## Task 9: Update HANDOFF + STATUS for completion

**Requirements:**
- Mark completed items in `docs/IMPLEMENTATION_TRACKER.md`
- Update `docs/HANDOFF.md` Next Steps
- Conventional commit per task or squashed feature commit at end.

**Acceptance:** Handoff reflects new scripts, CI, E2E, nuclear DB path.