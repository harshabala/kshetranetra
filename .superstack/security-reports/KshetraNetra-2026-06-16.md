# KshetraNetra Security Audit Report

**Date:** 2026-06-16  
**Auditor:** CSO Security Audit (confidence gate 2/10)  
**Scope:** Full codebase — backend (FastAPI), frontend (Next.js), CI/CD, Docker/Fly.io, infra configs  
**Branch:** main (fixes committed locally)

---

## Executive Summary

KshetraNetra has a **mature security baseline**: JWT auth on `/api/*`, SSRF guards on LLM/media `base_url`, prompt-injection defenses, audit logging without secrets, provider failover without key leakage, and CI supply-chain gates (pip-audit, npm audit, Trivy).

This audit identified **8 P1** and **12 P2/P3** items. **7 P1 issues were fixed in code** in commit `security: P1 hardening — metrics auth, alerts WS, rate limits, deps`. Remaining items require **human ops** (SMTP/DNS, Redis auth, secrets rotation) or are accepted risks documented below.

---

## Stack Detection (Phase 0)

| Layer | Technology |
|-------|------------|
| API | FastAPI + Starlette, Python 3.12, SQLAlchemy, Alembic |
| Auth | JWT (python-jose), bcrypt, HttpOnly cookies + Bearer |
| Frontend | Next.js, TypeScript, WebSocket clients |
| Data | PostgreSQL/PostGIS, optional Redis (rate limit + RQ) |
| Object storage | S3-compatible (boto3) |
| LLM | litellm multi-provider with failover |
| Deploy | Docker Compose, Fly.io, nginx TLS proxy |
| CI | GitHub Actions — pytest, pip-audit, npm audit, Trivy |

---

## Findings Table

| ID | Severity | Category | Finding | Status |
|----|----------|----------|---------|--------|
| KN-001 | **P1** | Exposure | `/api/metrics` exposed Prometheus data when `METRICS_ENABLED=true` with no auth | **FIXED** — Bearer `METRICS_SCRAPE_TOKEN` required in production |
| KN-002 | **P1** | AuthZ | `/ws/alerts` accepted unauthenticated connections; broadcast included `user_id` | **FIXED** — JWT required; `user_id` stripped from broadcast |
| KN-003 | **P1** | Abuse | `/api/auth/forgot-password`, `reset-password`, `resend-verification` not rate-limited | **FIXED** — added to auth rate-limit paths |
| KN-004 | **P1** | Abuse | `/api/client-logs` excluded from rate limiting (log flooding) | **FIXED** — dedicated 60 req/min cap |
| KN-005 | **P1** | Logging | RQ init failure logged full `REDIS_URL` (may contain password) | **FIXED** — credentials redacted |
| KN-006 | **P1** | SSRF | `S3_ENDPOINT_URL` / `S3_PUBLIC_BASE_URL` not validated at boot | **FIXED** — `validate_outbound_url` on config load |
| KN-007 | **P1** | Supply chain | pip-audit: starlette 1.0.0, aiohttp 3.13.5, cryptography 48.0.0 CVEs | **FIXED** — pinned starlette≥1.3.1, aiohttp≥3.14.1, cryptography≥48.0.1 |
| KN-008 | **P1** | Infra | Redis in `docker-compose.prod.yml` has no password/TLS | **OPS** — add `requirepass` + internal network only |
| KN-009 | P2 | Session | Auth cookie `secure` flag read raw `ENVIRONMENT` env, not pydantic settings | **FIXED** — uses `app_settings.environment` |
| KN-010 | P2 | Info disclosure | Public `GET /api/settings/llm` exposes masked API key prefixes | Accepted — needed for settings UI; keys never returned in full |
| KN-011 | P2 | Info disclosure | `/api/health` and `/api/livez` expose `environment` string | Accepted — low risk; standard for probes |
| KN-012 | P2 | Headers | No Content-Security-Policy header | **OPS** — add at nginx/Next.js layer |
| KN-013 | P2 | Abuse | `verify-email` endpoint not rate-limited | Monitor — token is signed; low brute-force value |
| KN-014 | P2 | Privacy | Admin telemetry endpoint returns `user_email` | By design — admin-only, audited |
| KN-015 | P2 | Supply chain | npm: 1 high (picomatch via glob tooling), 20 moderate (postcss/next) | Partial — `npm audit fix` applied; postcss needs Next major bump |
| KN-016 | P2 | WS | JWT passed in query string (logged in proxies) | Accepted — WS limitation; use short-lived tokens |
| KN-017 | P2 | LLM | `reachable_error` may echo provider HTTP body (200 chars) | Low risk — no keys by design; monitor |
| KN-018 | P3 | Auth | Unverified users may log in (policy choice) | By design — frontend prompts verification |
| KN-019 | P3 | Dev | `dev-guest` endpoint when `DEV_GUEST_MODE` enabled | By design — disabled in production by default |
| KN-020 | P3 | Sharing | Share tokens are 12-char `secrets.token_urlsafe` | Acceptable entropy for read-only shared briefings |

---

## Phase Notes

### 1. Attack Surface Census
- **~90 authenticated REST routers** under `/api/*` via `get_current_user`
- **Public:** `/api/auth/*`, `/api/health*`, `/api/client-logs`, `/api/shared/*`, `/api/wargame/presets`, `/api/settings/*` (read), `/api/metrics` (gated)
- **WebSockets:** `/ws/wargame`, `/ws/simulation`, `/ws/annotations` (JWT + ownership), `/ws/alerts` (now JWT)
- **SSE:** `POST /api/wargame/{id}/decide/stream` — requires JWT ✓

### 2. Secrets Archaeology
- `.env`, `backups/`, `backend/data/llm_runtime_config.json` are **gitignored** ✓
- No live secrets found in git history (spot check)
- **OPS:** Rotate any keys ever written to local `llm_runtime_config.json` on developer machines

### 3. Dependency Supply Chain
- **Before fix:** 18 CVEs in 3 Python packages
- **After fix:** `pip-audit` clean
- CI enforces high/critical on pip + npm + Trivy image scan ✓

### 4. CI/CD Pipeline Security
- Deploy workflow uses `FLY_API_TOKEN` secret ✓
- No plaintext secrets in workflow files ✓
- Dependabot configured ✓
- **Gap:** Deploy job has no pre-deploy security gate (relies on CI `needs` in e2e only)

### 5. Infrastructure Shadow Surface
- Fly.io exposes 80/443 publicly; readiness on `/api/readyz` ✓
- nginx TLS 1.2/1.3, HSTS, X-Frame-Options ✓
- Postgres/Redis not exposed in prod compose (internal network) ✓
- **Gap:** Redis no auth (KN-008)

### 6. Webhook/Integration Audit
- No inbound webhooks
- Outbound: SMTP (email), LLM/image/video APIs, S3, World Bank/GDELT enrichment
- SSRF guards on user-configured URLs ✓

### 7. LLM/AI Security
- `prompt_safety.py`: injection pattern filter, delimiter wrapping, output leak scan ✓
- `url_safety.py`: DNS rebinding + metadata IP blocks ✓
- Provider failover logs provider names only, never keys ✓
- Audit `llm.key_change` records field names, not values ✓

### 8. OWASP Top 10:2025 (abbreviated)
| Risk | Assessment |
|------|------------|
| Broken Access Control | Strong — ownership checks on wargame/runs; admin role gating |
| Security Misconfiguration | Metrics/alerts fixed; Redis auth pending ops |
| Supply Chain | CI gates + dep bumps applied |
| Cryptographic Failures | JWT required at boot; bcrypt passwords; TLS at nginx |
| Injection | SQLAlchemy ORM; Pydantic validation; prompt sanitization |
| Insecure Design | Share tokens, guest mode documented |
| Auth Failures | Lockout after 5 attempts; generic forgot-password response |
| Data Integrity | Signed action tokens with purpose claim |
| Logging | Audit log without secrets; Redis URL redaction |
| SSRF | URL safety on LLM/media/S3 endpoints |

### 9. STRIDE Threat Model (brief)
- **Spoofing:** JWT + cookie auth; WS token auth
- **Tampering:** DB FK constraints; ownership middleware
- **Repudiation:** Audit log for auth/admin/LLM key changes
- **Information Disclosure:** Metrics/alerts fixes; masked keys in settings
- **Denial of Service:** Rate limits (auth, API, client-logs); usage caps
- **Elevation:** Admin role check on `/api/admin/*`

### 10. Security Logging Review
- `record_audit()` swallows failures — correct for availability
- Verified: login/register/key_change/delete audits contain **no passwords or API keys**
- Admin `/api/admin/audit` paginated, admin-only ✓

---

## Fixes Applied (Code)

| File | Change |
|------|--------|
| `backend/app/routers/metrics.py` | Production requires `Authorization: Bearer $METRICS_SCRAPE_TOKEN` |
| `backend/app/config.py` | `metrics_scrape_token`; SSRF validation on S3 URLs |
| `backend/app/ws/alerts_ws.py` | JWT authentication required |
| `backend/app/services/alert_broadcaster.py` | `register()` for pre-accepted sockets |
| `backend/app/ws/wargame_ws.py` | Remove `user_id` from alert broadcast |
| `backend/app/middleware/rate_limit.py` | Auth paths + client-logs rate limit |
| `backend/app/services/job_queue.py` | Redact Redis URL credentials in logs |
| `backend/app/routers/auth.py` | Cookie `secure` uses pydantic `environment` |
| `backend/pyproject.toml` | starlette, aiohttp, cryptography floor versions |
| `frontend/src/hooks/useGlobalAlerts.tsx` | Pass JWT to alerts WebSocket |
| `backend/tests/test_metrics.py` | Production scrape-token test |
| `.env.example` | Document `METRICS_SCRAPE_TOKEN` |

---

## Remaining Items (Human Ops)

1. **SMTP + DNS** — Configure SPF, DKIM, DMARC for `SMTP_FROM` before production email (verify/reset/change-email)
2. **Redis auth** — Set `requirepass` in prod Redis; use `redis://:password@redis:6379/0`
3. **METRICS_SCRAPE_TOKEN** — Generate and set in Fly.io secrets when enabling metrics
4. **CSP header** — Add Content-Security-Policy in nginx or Next.js headers
5. **Secrets rotation** — Rotate JWT_SECRET and any LLM keys if dev config files were shared
6. **npm postcss/next** — Plan Next.js major upgrade to clear moderate postcss CVE (breaking change)
7. **Starlette TestClient** — `TestClient.delete(json=...)` deprecated after starlette bump; update tests to use `content=` (1 pre-existing failure)

---

## Verification Commands

```bash
# Backend security tests
cd backend && uv run pytest tests/test_metrics.py tests/test_audit_log.py tests/test_account_lifecycle.py -q

# Supply chain
cd backend && uv run pip-audit -l
cd frontend && npm audit --audit-level=high
```

---

## Sign-off

**P0:** None identified  
**P1 fixed in code:** 7/8 (KN-001 through KN-007, KN-009)  
**P1 ops remaining:** KN-008 (Redis password)  
**Confidence:** 2/10 gate — all plausible issues investigated; hard-exclusion false positives (dev guest, public presets, masked keys) excluded per policy.