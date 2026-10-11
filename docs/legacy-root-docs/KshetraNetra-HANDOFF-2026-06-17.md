# KshetraNetra — Full Implementation Handoff

> **Supersedes** `KshetraNetra-HANDOFF.md` (Jun 16 partial session). This document captures **everything shipped** through subagent-driven development, verification, CSO security review, and post-session CI fixes.
>
> **For the next agent:** read top-to-bottom before changing anything. The launch-readiness backlog from `KshetraNetra-MASTER-TASKLIST.md` §B–§D is **implemented in code**; what remains is mostly **production wiring**, **Next.js major upgrade**, and the separate **Palantir redesign** (ignore unless asked).

---

## Current repo state

| Field | Value |
|-------|-------|
| **Repo** | `/Users/harshabalakrishnan/Documents/Projects/KshetraNetra` |
| **Branch** | `main` |
| **HEAD** | `12223a9` |
| **GitHub** | `https://github.com/harshabala/KshetraNetra.git` |
| **Synced** | ✅ `local main` == `origin/main` == `12223a9` |
| **Stack** | Next.js 14 · FastAPI · Python 3.12 · SQLAlchemy · Alembic · Postgres/PostGIS · litellm · optional Redis (RQ) · optional S3 |

**Test commands (verified Jun 17 2026):**
```bash
# Backend — 534 passed, 1 skipped
cd backend && DB_USER=x DB_PASSWORD=x JWT_SECRET=x TESTING=true .venv/bin/python -m pytest tests/ -q

# Frontend
cd frontend && npm run typecheck && npm run lint && npm test -- --runInBand --forceExit
# Last known: tsc ✅, lint ✅ (warnings only), Jest 176 passed
```

---

## 0. Sixty-second orientation

KshetraNetra is a **turn-based geopolitical wargame**: you command a nation through a crisis, an LLM adjudicates turns, decisions branch outcomes, and a finished game produces a shareable **After-Action Report (AAR)**.

**Product status:** Core wargame + launch-readiness backlog are **built**. The app is deployable with config-gated features (email, object storage, async jobs, metrics, analytics).

**Desktop reference docs (do not duplicate work against these without checking repo first):**
- `KshetraNetra-MASTER-TASKLIST.md` — consolidated backlog (now largely **done in code**)
- `KshetraNetra-LAUNCH_READINESS.md` — deeper audit source
- `KshetraNetra-Product-Review.md` — UX/product review
- `KshetraNetra-WARGAME_MASTER_PLAN.md` — how the wargame was originally built
- `KshetraNetra-AGENT-REDESIGN-BRIEF.md` — **future** Palantir-grade vision (**out of scope** for this handoff)

**In-repo security report:** `.superstack/security-reports/KshetraNetra-2026-06-16.md`

---

## 1. Session timeline (what happened when)

### Session A — Jun 16 (prior agent, commits `733d936`…`2bab1f8`)

Subagent-driven development with two-stage review per task:

| Task | Deliverable | Commits |
|------|-------------|---------|
| **B9.1/B9.2 SEO + PWA** | `robots.ts`, `sitemap.ts`, OG/Twitter metadata, dynamic shared-AAR OG, `manifest.ts`, icons | `733d936`, `bd13bf9` |
| **B8.3 Health split** | `/api/livez` + `/api/readyz` (DB + migration currency); docker/fly wired | `8d34ab3`, `d9db8d9` |
| **B6.3 Idempotent decide** | `acting_turn`, unique constraint, IntegrityError recovery, frontend wiring | `821df10`, `c3356af` |
| **C23 Audit log** | Append-only audit trail, admin read API, instrumentation | `a005e14` |
| **Audit FK fix** | `ON DELETE SET NULL` FK + SQLite `foreign_keys` + deletion test | `2bab1f8` |

**Gotcha resolved:** `git push` hung on macOS keychain in sandbox; fix was `gh auth setup-git` + `git push --no-thin`.

### Session B — Jun 16–17 (this session, commits `1085a3d`…`12223a9`)

**Method:** Subagent-driven development (implementer → spec review → code quality review per batch), then §E verification gate, then **CSO comprehensive security audit + P1 fixes**, then lint CI fix.

**22 commits** from `1085a3d` through `12223a9` (see §3 commit table).

---

## 2. Everything shipped (by feature area)

### Auth & accounts (B3.1 + C15)
- **Email verification** — signed JWT action tokens (`purpose=email_verify`, 24h default)
- **Password reset** — forgot/reset endpoints; generic response (no enumeration)
- **Change email** — `pending_email` + verification to new address
- **Login lockout** — 5 failures → 15 min lock → HTTP 429; audit `auth.account_locked`
- **Policy:** unverified users **may log in**; frontend should prompt verification
- **SMTP** — `backend/app/services/email.py` no-ops with log when `SMTP_*` unset
- **Frontend:** `/auth/verify`, `/auth/forgot-password`, `/auth/reset-password`, settings email section
- **Migration:** `20260616_0004_account_lifecycle.py`
- **Tests:** `backend/tests/test_account_lifecycle.py` (12 tests)
- **Commit:** `06e2ae2`

### Security & audit (C23 + CSO)
- **Audit log** — `audit_logs` table; `record_audit()` non-fatal; admin `GET /api/admin/audit`
- **FK:** `user_id → users.id ON DELETE SET NULL` (`20260616_0003`)
- **CSO P1 fixes** (`2099c6d`):
  - `/api/metrics` requires `METRICS_SCRAPE_TOKEN` in production
  - `/ws/alerts` requires JWT; `user_id` stripped from broadcasts
  - Rate limits on forgot/reset/resend-verification + client-logs
  - Redis URL redacted in RQ error logs
  - S3 endpoint URL SSRF validation at boot
  - Dependency bumps: starlette≥1.3.1, aiohttp≥3.14.1, cryptography≥48.0.1
- **Report:** `.superstack/security-reports/KshetraNetra-2026-06-16.md`

### AI / wargame engine (B4.2, B4.3, B1.1/B1.2 scoped, B1.3)
- **Provider failover** — primary key → secondary key → fallback provider; degradation metadata
- **UI:** settings + wargame banners for degradation (`14ac043`)
- **GM eval suite** — `backend/app/eval/gm_eval.py` + fixture tests; live mode `GM_EVAL_LIVE=true`
- **SSE decide streaming** — `POST /api/wargame/{id}/decide/stream` (3 phases: adjudicating, validating, preparing)
- **Error recovery taxonomy** — Engine unreachable / Rate limited / Invalid scene / Auth expired + CTAs (`623bcb9`)

### CI / infra (B5.1, B6.1)
- **Dependabot** — `.github/dependabot.yml` (npm + pip, weekly)
- **Security job** — pip-audit (HIGH/CRITICAL filter script), npm audit, Trivy on `Dockerfile.prod`
- **Backend job** — PostGIS service, `alembic upgrade head` + `alembic check`, single-head check
- **Frontend job** — lint + typecheck + jest
- **e2e** — Playwright smoke; depends on backend + frontend + security
- **gm_eval** — optional `workflow_dispatch` with `GM_EVAL_LIVE=true`
- **Commits:** `1085a3d`, `243b1c1`, `12223a9` (lint gate fix)

### Ops & scale (B8.1, B8.3 done earlier, B8.2 docs, C6/C7, C8, C9)
- **Metrics** — `/api/metrics` Prometheus (config-gated `METRICS_ENABLED`)
- **Correlation IDs** — `X-Correlation-ID` through middleware → logs → LLM
- **DB pooling** — `DB_POOL_SIZE`, `DB_STATEMENT_TIMEOUT_MS`, etc.
- **Object storage** — S3/R2 when `S3_BUCKET` set; local disk fallback
- **RQ job queue** — image/video jobs when `REDIS_URL` set; inline fallback otherwise
- **Docs:** `docs/MONITORING.md`, `docs/INCIDENT_RUNBOOK.md`, `docs/SECRET_ROTATION.md`
- **Scripts:** `scripts/prune-guest-sessions.py`
- **Dockerfile.prod** — non-root `appuser`

### UX / frontend polish (B2.2, C1, C2, C3/C4, C13, D-tier)
- **War room quarantined** — `legacy/LiveSimulationWorkspace` + sidebar LEGACY group
- **Mobile/a11y** — accordion domain panels, sticky DecisionDeck, HUD ≥12px, keyboard map list, jest-axe tests
- **Codex** — "Reference only" banner from Play; route aliases/redirects
- **Empty/loading/error** — `EmptyState`, `PageSkeleton` on /play, My Wars, Codex, Settings
- **D-tier scaffolding** — i18n stub (`tWargame()`), AAR print CSS, analytics stub (PostHog/Plausible env-gated), copy-link on AAR

### Data / admin (C20, C21)
- **Replay metadata** — `game_turns.llm_model`, `prompt_hash` (migration `20260616_0005`)
- **Nuclear admin CRUD** — template for codex editing (`POST/PUT/DELETE /api/nuclear/`)

---

## 3. Commit log (Session B: `1085a3d` → `12223a9`)

| SHA | Summary |
|-----|---------|
| `1085a3d` | CI hardening — Dependabot, pip-audit, npm audit, Trivy, alembic check |
| `243b1c1` | CI spec fixes — duplicate-file paths, pip-audit filter |
| `06e2ae2` | Account lifecycle — verify, reset, lockout, SMTP-gated email |
| `9969568` | Provider-level failover (backend) |
| `e229573` | Game-master eval suite |
| `14ac043` | Failover degradation UI (settings + wargame) |
| `623bcb9` | Error recovery taxonomy |
| `051d447` | Legacy war room quarantine |
| `d3cfe46` | Codex reference-only banner |
| `c618f48` | Mobile theater + a11y |
| `b9f0c4c` | Prometheus metrics + correlation IDs |
| `8135722` | DB pool sizing + statement timeouts |
| `7bd5674` | S3/R2 object storage |
| `1875325` | RQ job queue (config-gated) |
| `716b597` | Ops docs + analytics stub + prune script |
| `ddfe44f` | SSE decide progress streaming |
| `938e29a` | Turn replay metadata + nuclear admin CRUD |
| `c2bf642` | Global empty/loading/error states |
| `a47872c` | i18n stub, AAR print, copy-link |
| `2099c6d` | CSO P1 security hardening |
| `dbddc36` | §E verification — test stability (534 pytest, 176 jest) |
| `12223a9` | `next lint` CI gate fix |

**Full history including Session A:** `git log --oneline 0e4b9b6..HEAD` (29 commits total from pre-session baseline).

---

## 4. Alembic migrations (Jun 16 batch)

Run **`alembic upgrade head`** on every deploy:

| Revision | What |
|----------|------|
| `20260616_0001` | Unique `(session_id, turn_number)` on game_turns |
| `20260616_0002` | `audit_logs` table |
| `20260616_0003` | `audit_logs.user_id` FK `ON DELETE SET NULL` |
| `20260616_0004` | Account lifecycle columns on users |
| `20260616_0005` | `llm_model`, `prompt_hash` on game_turns |

---

## 5. Config-gated production features

All optional — app runs without them; features degrade gracefully.

| Feature | Env vars | When unset |
|---------|----------|------------|
| Transactional email | `SMTP_*`, `FRONTEND_URL` | Log + skip send |
| Object storage | `S3_BUCKET`, `S3_*` | Local disk |
| Async image/video | `REDIS_URL` | Inline / BackgroundTasks |
| Metrics | `METRICS_ENABLED`, `METRICS_SCRAPE_TOKEN` (prod) | Endpoint disabled / open in dev |
| Analytics | `NEXT_PUBLIC_POSTHOG_*` or Plausible | No tracking |
| GM live eval | `GM_EVAL_LIVE=true` | Fixture tests only in CI |

See `.env.example` and `backend/.env.example` for full list.

---

## 6. Verification gate (§E) — PASS

| Check | Result |
|-------|--------|
| Backend pytest | **534 passed**, 1 skipped |
| Frontend tsc | **clean** |
| Frontend Jest | **176 passed** |
| `next lint` | **pass** (warnings only, after `12223a9`) |
| Duplicate `* 2.*` files | **none** in source (CI script) |
| pip-audit (backend) | **clean** (post `2099c6d`) |
| npm audit `--audit-level=high` | **⚠️ 1 high** — Next.js 14 CVEs (needs major upgrade) |

---

## 7. Known issues & CI caveats

1. **npm audit (high)** — Next.js 14 has DoS/CVE advisories; `npm audit fix --force` wants **Next 16** (breaking). CI `security` job may fail until upgraded or audit policy relaxed.
2. **npm moderate** — ~20 postcss/transitive issues; same Next upgrade path.
3. **Sandbox slowness** — `import app.main` / long pytest runs hang in agent sandboxes; **not a code defect** — CI and normal terminals are fine.
4. **Stale background task chips** — prior session left orphan UI labels for killed shells; harmless.
5. **Redis prod** — no `requirepass` in compose yet (CSO KN-008); ops task.
6. **Renamed API** — `useTemplate` → `applyTemplate` in `frontend/src/lib/api.ts` (`12223a9`).

---

## 8. Production deploy checklist (human ops)

```bash
# 1. Migrations
cd backend && alembic upgrade head

# 2. Required secrets (minimum)
JWT_SECRET=<strong-random>
DB_* or DATABASE_URL
CORS_ORIGINS=https://your-domain

# 3. Email (for verify/reset/change-email)
SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASSWORD, SMTP_FROM
FRONTEND_URL=https://your-domain
# + DNS: SPF, DKIM, DMARC for SMTP_FROM

# 4. Optional scale features
REDIS_URL=redis://:password@host:6379/0   # RQ worker: rq worker kshetranetra
S3_BUCKET=...                             # generated media
METRICS_ENABLED=true
METRICS_SCRAPE_TOKEN=<random>             # required in production

# 5. Push / deploy
git push origin main   # triggers CI + deploy workflow
```

**Docs to read before launch:**
- `docs/DEPLOY.md`
- `docs/MONITORING.md`
- `docs/INCIDENT_RUNBOOK.md`
- `docs/SECRET_ROTATION.md`

---

## 9. Repo gotchas (still valid)

1. **Work from main checkout only** — ignore stale worktree `.claude/worktrees.nosync/sleepy-rhodes-2c89f1`.
2. **Push auth** — if `git push` hangs on keychain, use `gh auth setup-git` + `git push --no-thin origin main`.
3. **Untracked planning docs** in repo `docs/REDESIGN_*` — leave them; not part of launch backlog.
4. **Git packfile** was repaired earlier; `/tmp/kshetra-corrupt-pack-backup/` can be deleted if still present.
5. **User consented** to committing directly to `main`.

---

## 10. What's NOT done / next work

| Item | Notes |
|------|-------|
| **Next.js 15/16 upgrade** | Clears npm high/moderate CVEs; breaking — dedicated migration |
| **Redis auth in prod** | `requirepass` + internal network |
| **CSP header** | Add at nginx or Next.js |
| **Full Palantir redesign** | `KshetraNetra-AGENT-REDESIGN-BRIEF.md` — separate multi-month effort |
| **B10.1 extra presets** | 5–8 balanced scenarios beyond Errant Missile (content task) |
| **C11 load test** | k6/Locust — needs staging environment |
| **A5.1 backup restore drill** | Script exists; human must run in scratch env |
| **E2E golden path in CI** | Smoke only today; full 5-turn path not in CI yet |

---

## 11. Recommended commands for the next agent

```bash
cd /Users/harshabalakrishnan/Documents/Projects/KshetraNetra

# Quick health
git status && git log -1 --oneline
cd backend && DB_USER=x DB_PASSWORD=x JWT_SECRET=x TESTING=true .venv/bin/python -m pytest tests/ -q --tb=no
cd ../frontend && npm run typecheck && npm run lint

# Security spot-check
cd backend && uv run pip-audit -l
cd ../frontend && npm audit --audit-level=high

# Watch CI
gh run list --limit 3
```

**If starting new work:** grep first, verify against this doc, commit in batches, push after each batch.

---

## 12. Sign-off

| Area | Status |
|------|--------|
| Launch backlog (§B–§D) | ✅ Implemented in code |
| §E verification | ✅ Pass (except npm high audit) |
| CSO audit | ✅ P1 fixed in code; ops items documented |
| GitHub sync | ✅ `main` @ `12223a9` |
| Ready for production wiring | ✅ With checklist §8 |

*Generated: 2026-06-17 · HEAD `12223a9`*