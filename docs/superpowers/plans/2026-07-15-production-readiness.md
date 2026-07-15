# Production Readiness Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use `subagent-driven-development` to execute each task with a spec review and code-quality review.

**Goal:** remove known release blockers and prove the deployed wargame is safe and observable.

**Architecture:** retain configuration-gated integrations; upgrade the frontend framework in a dedicated compatibility change, then harden deployment controls and verify them against staging.

**Tech Stack:** Next.js, FastAPI, PostgreSQL, Redis/RQ, Docker, GitHub Actions, Playwright, k6/Locust.

---

### Task 1: Framework security upgrade

**Files:** `frontend/package.json`, `frontend/package-lock.json`, Next configuration and affected test/build files.

- [ ] Record the current `npm audit --audit-level=high` output.
- [ ] Upgrade Next.js and its matching ESLint configuration to the smallest supported secure major version; do not use an audit override.
- [ ] Fix build, routing, image, middleware, and lint API breakages.
- [ ] Run typecheck, lint, Jest, production build, and `npm audit --audit-level=high`.
- [ ] Commit only the framework upgrade and compatibility fixes.

### Task 2: Production configuration controls

**Files:** `docker-compose.prod.yml`, `nginx/nginx.conf`, `.env.example`, `backend/app/config.py`, `docs/DEPLOY.md`, `docs/SECRET_ROTATION.md`.

- [ ] Require authenticated Redis in production and prevent startup with an unauthenticated production Redis URL.
- [ ] Apply a restrictive CSP, HSTS, referrer, and permissions policy compatible with the app's map/media providers.
- [ ] Document required secret, SMTP, object-store, metrics, and CORS values without putting secrets in the repo.
- [ ] Add configuration tests for insecure Redis and missing production settings.
- [ ] Commit the operational-control changes.

### Task 3: Release verification automation

**Files:** `.github/workflows/ci.yml`, `frontend/e2e/`, `scripts/`, `docs/MONITORING.md`, `docs/INCIDENT_RUNBOOK.md`.

- [ ] Extend Playwright from smoke coverage to register/configure/start/resolve five turns/nuclear gate/AAR/share using a deterministic mock engine.
- [ ] Add a staging-only load-test script that records p95 resolve latency, failures, queue depth, and provider cost.
- [ ] Add a backup/restore drill checklist with a machine-verifiable restoration assertion.
- [ ] Make CI archive test and scan artifacts, and document manual production checks.
- [ ] Commit verification changes separately from application behavior.
