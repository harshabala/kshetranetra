# KshetraNetra Production Readiness Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use subagent-driven-development to execute each task with a spec review and code-quality review.

**Goal:** Move the private-beta wargame from feature-complete to a verifiable, operable production release without leaking learner data or shipping unverified deployment behavior.

**Architecture:** Keep the curated learning loop server-owned, close privacy boundaries at every response/export/model prompt, and make CI the mandatory release gate. Separate migration execution from multi-worker application startup, add deterministic production verification, then finish the learner/reporting UX and documentation gates.

**Tech Stack:** FastAPI, SQLAlchemy/Alembic, Next.js 15, TypeScript, Jest/RTL, Playwright, Docker Compose, Fly.io, GitHub Actions.

---

## Current evidence

- Branch: `codex/private-beta-learning-loop`.
- Feature commits through the learning loop: `32d616e`.
- Worktree has six uncommitted hardening edits; review and commit them before release.
- Fresh backend verification: `680 passed, 1 skipped` when run with worktree filesystem access.
- Fresh frontend tests: `194 passed`; typecheck passed; lint passed with 9 existing hook-dependency warnings.
- Frontend production build needs an elevated filesystem run; the sandbox-only attempt failed opening `.next/trace` with `EPERM`.
- Playwright golden path has not produced a fresh pass.

## Release blockers to close

### Task 1: Reconcile and harden private-beta privacy boundaries

**Files:** `backend/app/routers/wargame.py`, `backend/app/services/wargame_serializers.py`, `backend/app/services/user_data_service.py`, `backend/app/services/wargame_master.py`, `backend/tests/test_wargame_learning.py`, `backend/tests/test_auth_gdpr.py`, `backend/tests/test_prompt_safety.py`.

- [ ] Prevent admin ownership bypass from exposing another learner's learning-check reflection/answer through owner routes; use an explicit owner-only dependency or redact responses for non-owner admins.
- [ ] Remove authored answer keys/feedback/takeaways from authenticated GDPR exports unless they are explicitly classified as the user's own authored data; include the user's submitted learning-check record in a safe export shape if required by the privacy policy.
- [ ] Ensure model-facing prompts receive a sanitized scenario config without `_scenario_pack_metadata_snapshot` or answer keys while preserving server-side scoring from the immutable snapshot.
- [ ] Add regression tests for owner/admin access, export privacy, and prompt secrecy.
- [ ] Commit as `fix: close private beta learning privacy boundaries`.

### Task 1b: Make paid actions durable and quota-safe

**Files:** `backend/app/services/wargame_telemetry.py`, `backend/app/services/wargame_master.py`, `backend/app/services/wargame_decide_flow.py`, `backend/app/routers/wargame.py`, `backend/app/services/usage_limits.py`, `backend/tests/test_wargame_telemetry.py`, `backend/tests/test_usage_limits.py`.

- [ ] A telemetry filesystem/object-store failure must never turn a committed start or decision into a 5xx; preserve the successful game response and record a retryable failure signal.
- [ ] Make daily usage increments atomic under PostgreSQL concurrency, including first-row creation, and add a real concurrent-cap regression test.
- [ ] Preserve idempotent decision behavior and document any remaining durable-outbox/observability requirement explicitly if the private-beta deployment cannot provide it.
- [ ] Commit as `fix: make wargame actions durable under failure`.

### Task 2: Finish learner UX contract

**Files:** `frontend/src/components/wargame/LearningCheck.tsx`, `frontend/src/app/admin/wargame-learning/page.tsx`, `frontend/src/components/wargame/__tests__/LearningCheck.test.tsx`, `frontend/src/app/admin/wargame-learning/__tests__/page.test.tsx`.

- [ ] Add visible loading and retry state when the prompt fetch fails; do not silently hide a production error.
- [ ] Add an explicit `Skip reflection` action and keep the optional reflection path clear.
- [ ] Render the required learning-check completion rate KPI in the admin page.
- [ ] Preserve the current retry/conflict reconciliation behavior and accessible focus/live-region behavior.
- [ ] Add tests for prompt-load failure, skip reflection, and all admin KPIs.
- [ ] Commit as `fix: complete learning loop recovery states`.

### Task 3: Make the canonical E2E journey truthful

**Files:** `frontend/e2e/golden-path.spec.ts`, deterministic fixture helpers, `docs/SMOKE_ERRANT_MISSILE.md`.

- [ ] Exercise all three guided tutorial decisions before asserting completion.
- [ ] Assert tutorial progress, nuclear gate behavior, AAR, learning-check answer, takeaway, share, and recovery behavior using stable roles/text.
- [ ] Run the journey against the deterministic fixture and, when available, against the local production stack.
- [ ] Commit as `test: cover complete private beta journey`.

### Task 4: Make deployment health-gated

**Files:** `.github/workflows/ci.yml`, `.github/workflows/deploy.yml`, `Dockerfile.prod`, `docker-compose.prod.yml`, `scripts/`, `docs/DEPLOY.md`.

- [ ] Make deploy depend on successful CI/security/E2E rather than deploying every `main` push independently.
- [ ] Pin the Fly action/tool version and add a post-deploy `/api/readyz` smoke check.
- [ ] Move `alembic upgrade head` out of the two-worker application startup command into a one-shot migration/release step, or add a proven cross-instance migration lock and test it.
- [ ] Extend `scripts/verify-stack.sh` to cover frontend build/lint/Jest, migration checks, and security gates or document why each is intentionally separate.
- [ ] Wire backup/restore and staging-load-test scripts into a release checklist with machine-verifiable assertions.
- [ ] Commit as `ci: gate production deploy on verification`.

### Task 5: Complete operational readiness and documentation

**Files:** `docs/STATUS.md`, `docs/LAUNCH_READINESS.md`, `docs/DEPLOY.md`, `docs/MONITORING.md`, `docs/INCIDENT_RUNBOOK.md`, `docs/DATA_SOURCES.md`, `.env.example` files.

- [ ] Reconcile stale status claims with fresh test/build/E2E evidence.
- [ ] Mark Docker smoke, restore drill, staging load test, and user research accurately.
- [ ] Document required production secrets, readiness endpoint, rollback, alerting, data retention, object storage, and provider failure behavior.
- [ ] Confirm legal/privacy copy matches implemented export/deletion, logging, cookies, provider data flow, and private-beta retention.
- [ ] Commit as `docs: align launch readiness evidence`.

## Final verification gate

Run from the implementation worktree:

- Backend: `/Users/harshabalakrishnan/Documents/Projects/KshetraNetra/backend/.venv/bin/pytest -q`
- Frontend: `npm run lint`, `npm run typecheck`, `npm test -- --runInBand --forceExit`, `npm run build`
- Migration: `alembic heads`, `alembic upgrade head`, `alembic check` against a disposable Postgres database.
- Security: `npm audit --audit-level=high`, `pip-audit`, and the CI container scan when network/Docker are available.
- E2E: deterministic curated journey plus local production-stack smoke.
- Git: `git diff --check`, clean worktree, exact commit list.

Do not claim production-ready until every release blocker above has fresh evidence. Do not merge or push without explicit owner approval.
