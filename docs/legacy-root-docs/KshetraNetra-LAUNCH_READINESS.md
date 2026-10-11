# KshetraNetra — Launch Readiness ("100% Ready") Task List

> The wargame is **built and the product fix-list is done.** This document is everything between "it works" and "it's a real, launchable, operable product." Grounded in an audit of the repo at `07efc98`.
>
> Tags: `[FE]` frontend · `[BE]` backend · `[DATA]` data · `[INFRA]` infra/ops · `[LEGAL]` legal/compliance · `[AI]` AI-safety/quality · `[DOC]` docs. Each task has a **fix** and **done-when**. Priority: **B = launch blocker · H = high · M = medium · L = nice-to-have.**

## What already exists (do NOT rebuild)
✅ CI (`.github/workflows/ci.yml`) + deploy (`deploy.yml`) · prod Docker (`Dockerfile.prod`, `docker-compose.prod.yml`, `fly.toml`) · nginx + TLS (`nginx/nginx.conf`) · rate-limit / security-headers / request-context middleware · backend Sentry · `/api/health` (DB check) · 52 backend + 33 frontend test files + Playwright · 17 Alembic migrations · `.env.example` (root + backend) · provider-agnostic LLM (incl. free OpenRouter/Composer) · wargame engine, prompts tree, image/video subsystems.

## Confirmed gaps (the focus of this list)
❌ No legal pages (terms/privacy/disclaimer) · ❌ no user-facing content disclaimer for a real-country nuclear-war game · ❌ no frontend error tracking · ❌ no external product analytics · ❌ no SEO (robots/sitemap/OG) · ❌ no documented backup/restore · ❌ image/video providers likely blocked by safety filters for nuclear/war content · ❌ no account lifecycle (email verify, password reset, account deletion) · ❌ no per-user cost caps / abuse controls.

---

## 1. LEGAL & COMPLIANCE  ⚠️ LAUNCH BLOCKERS

- [ ] **1.1 `[LEGAL][FE]` (B)** Terms of Service page (`/legal/terms`). Cover acceptable use, AI-generated-content disclaimer, no-warranty, liability limits, account termination.
  - Done-when: linked in footer + signup; user must accept at registration (checkbox + timestamp stored).
- [ ] **1.2 `[LEGAL][FE]` (B)** Privacy Policy page (`/legal/privacy`). What's collected (email, gameplay, IP, LLM prompts), why, retention, third parties (LLM/image providers), cookies.
  - Done-when: published, linked, and accurate to actual data flows.
- [ ] **1.3 `[LEGAL][FE]` (B)** **Content disclaimer / framing.** This simulates **real nations in nuclear war** — add a persistent "Fictional simulation for entertainment. Not a forecast, not military advice, not affiliated with any government" notice on first run + AAR + share pages.
  - Done-when: disclaimer shown before first game and on every shared/public artifact.
- [ ] **1.4 `[LEGAL][BE]` (B)** GDPR/CCPA basics: account **data export** + **account deletion** endpoints (right to erasure). Cascade-delete or anonymize games, sessions, shares.
  - Done-when: a user can download their data and delete their account; deletion is verifiable.
- [ ] **1.5 `[LEGAL][DATA]` (B)** **Data-source licensing audit.** Seed data references World Bank, ACLED, SIPRI, IISS, etc. Confirm each source's license permits redistribution; add `DATA_SOURCES.md` with attributions. ACLED/IISS especially have usage restrictions.
  - Done-when: every external dataset has a documented license + attribution; non-compliant sources removed or replaced.
- [ ] **1.6 `[LEGAL][FE]` (H)** Cookie/consent banner if analytics or non-essential cookies are added (see §4.2).
- [ ] **1.7 `[LEGAL][FE]` (H)** Age-appropriateness statement (violent/political themes) + minimum-age in ToS.
- [ ] **1.8 `[LEGAL][DOC]` (M)** Open-source license for the repo (`LICENSE`) + third-party license inventory (`pip-licenses`, `license-checker`).

---

## 2. SECURITY HARDENING

- [ ] **2.1 `[BE]` (B)** **Secrets off disk for hosted deploys.** `backend/data/llm_runtime_config.json` stores API keys plaintext. Add an env-only / secret-manager mode; disable on-disk persistence when `PERSIST_KEYS_TO_DISK=false`.
  - Done-when: hosted mode never writes plaintext keys; documented in `LLM_SETUP.md`.
- [ ] **2.2 `[BE]` (B)** **SSRF guard on the `base_url` field.** Users can set an arbitrary LLM/image base URL → server-side requests to internal hosts. Block private/loopback/link-local ranges + metadata IPs (169.254.169.254); allowlist schemes/hosts.
  - Done-when: requests to internal/metadata addresses are refused; tested.
- [ ] **2.3 `[AI][BE]` (B)** **Prompt-injection defense on free-text orders.** Player free-text + scenario text feed the game master. Sanitize/sandbox so a user can't exfiltrate the system prompt, break JSON output, or jailbreak content rules. Validate every LLM output against the Scene schema and reject/repair.
  - Done-when: a red-team suite of injection prompts can't extract the system prompt or produce out-of-policy content.
- [ ] **2.4 `[BE]` (H)** Account-lifecycle security: email verification, password reset (signed, expiring tokens), login throttling / lockout after N failures, breach-password check (HIBP optional).
  - Done-when: all four exist with tests.
- [ ] **2.5 `[INFRA]` (H)** Dependency & image scanning in CI: enable **Dependabot**/Renovate + `pip-audit` + `npm audit`/Snyk + Trivy on Docker images; fail CI on high/critical.
  - Done-when: CI gates on known CVEs.
- [ ] **2.6 `[BE]` (H)** CSP & security-header audit: tighten `SecurityHeadersMiddleware` (CSP, HSTS, Referrer-Policy, Permissions-Policy); verify no `unsafe-inline` beyond what Next requires.
  - Done-when: securityheaders.com-style scan ≥ A.
- [ ] **2.7 `[BE]` (H)** Rate-limit tuning per surface: wargame `start`/`decide`, image/video gen, auth — separate, sane limits; return `Retry-After`.
  - Done-when: abusive request loops are throttled; limits documented.
- [ ] **2.8 `[BE]` (M)** CSRF posture review for cookie-auth endpoints (SameSite, double-submit where needed); confirm WS token handling.
- [ ] **2.9 `[INFRA]` (M)** Secret rotation runbook + rotate any keys exposed during development (the earlier `AQ.…` Gemini key must be rotated/revoked).
- [ ] **2.10 `[BE]` (M)** Audit log for sensitive actions (login, key change, account deletion, admin ops).

---

## 3. AI SAFETY, QUALITY & COST  (product-specific, high-risk)

- [ ] **3.1 `[AI][BE]` (B)** **Image-gen content-policy reality check.** OpenAI Images / Imagen will **refuse** nuclear-strike, real-war, real-country-conflict imagery. Decide: (a) use providers/styles that allow stylized/diagrammatic art, (b) pre-sanitize image prompts to abstract/schematic framing, (c) fall back to designed placeholder art. Don't ship a feature that 80% errors.
  - Done-when: image slots reliably return art (or a graceful "art unavailable" state) for the canonical scenarios, with no policy-violation crashes.
- [ ] **3.2 `[AI][BE]` (B)** **Per-user cost caps + abuse controls.** Each turn = LLM call; images/video are expensive. Cap LLM/image/video spend per user/day; queue + backpressure; block runaway loops.
  - Done-when: a single user cannot exceed a configured daily cost ceiling.
- [ ] **3.3 `[AI][BE]` (H)** **Game-master eval suite.** Golden-set of scenarios + assertions: valid Scene JSON, plausible escalation, choices coherent, no contradictions, nuclear gate respected. Run in CI against a cheap model.
  - Done-when: regressions in prompt/model changes are caught automatically.
- [ ] **3.4 `[AI][BE]` (H)** **Output validation + repair** everywhere the LLM emits structured data (Scene, parse, AAR). Schema-validate; on failure, one repair retry, then a safe fallback turn (never a crash).
  - Done-when: malformed LLM output never breaks a game.
- [ ] **3.5 `[AI][BE]` (H)** Provider failover: primary→secondary key, then alternate provider, with user-visible degradation. Reuse existing key-failover; extend to provider-level.
  - Done-when: a provider outage degrades gracefully mid-game.
- [ ] **3.6 `[AI][DATA]` (M)** Content-sensitivity review of prompts/narration for real-country bias, slurs, or inflammatory framing; keep tone "strategy game," not propaganda.
- [ ] **3.7 `[AI][BE]` (M)** Deterministic replay: store the exact model + seed/inputs per turn so replays/branches reproduce (or clearly mark as re-generated).
- [ ] **3.8 `[AI][BE]` (M)** Token-budget guards: trim world-state/context to a hard token ceiling to avoid 400s on big scenarios.

---

## 4. OBSERVABILITY & OPERATIONS

- [ ] **4.1 `[FE]` (B)** **Frontend error tracking** (Sentry browser SDK) — currently backend-only. Capture JS errors, unhandled rejections, source maps.
  - Done-when: a thrown FE error appears in Sentry with stack + release.
- [ ] **4.2 `[FE]` (H)** Product analytics (PostHog/Plausible) for the funnel: landing → start → turn 1 → turn 5 → AAR; respect consent (§1.6).
  - Done-when: funnel conversion is measurable.
- [ ] **4.3 `[INFRA]` (H)** Uptime + alerting: external uptime monitor on `/api/health`; alert on downtime, error-rate spike, p95 latency, cost spike.
  - Done-when: an outage pages someone within minutes.
- [ ] **4.4 `[BE]` (H)** Split health into **liveness** vs **readiness** (DB, LLM provider reachable, migrations applied); wire to nginx/fly health checks.
  - Done-when: a not-ready instance is pulled from rotation.
- [ ] **4.5 `[INFRA]` (M)** Metrics (Prometheus/OpenTelemetry): request rate/latency/errors, turns/min, LLM+image+video cost, queue depth; a dashboard.
- [ ] **4.6 `[BE]` (M)** Correlation/request IDs propagated through logs + LLM calls (extend `request_context` middleware) for tracing a single game.
- [ ] **4.7 `[INFRA]` (M)** Log aggregation + retention policy (PII-scrubbed; don't log full prompts/keys).
- [ ] **4.8 `[INFRA]` (M)** Public/internal **status page**.

---

## 5. RELIABILITY & DATA

- [ ] **5.1 `[INFRA]` (B)** **Automated DB backups + tested restore.** Scheduled `pg_dump`/managed snapshots; document and **actually run** a restore drill.
  - Done-when: a restore from backup is verified in a scratch env.
- [ ] **5.2 `[BE]` (H)** Migration safety: forward-only, reversible where possible; CI checks migrations apply cleanly on a fresh DB and that models match head (`alembic check`).
  - Done-when: CI fails on model/migration drift.
- [ ] **5.3 `[BE]` (H)** Graceful degradation: if LLM/image/video down, the game shows a clear state and can resume — never a hard 500 that loses progress.
  - Done-when: provider outages don't lose a game session.
- [ ] **5.4 `[BE]` (M)** DB connection pooling sized for prod; statement timeouts; index audit on hot paths (`game_sessions`, `game_turns`, `simulation_events`, ownership filters).
- [ ] **5.5 `[BE]` (M)** Idempotency on `decide` (avoid double-resolve on retry/double-click) + optimistic-concurrency on turn writes.
- [ ] **5.6 `[BE]` (M)** Data-retention job: prune abandoned anonymous/guest sessions; configurable TTL.
- [ ] **5.7 `[INFRA]` (M)** Generated media storage: move images/video off local disk to object storage (S3/R2) + CDN; lifecycle/expiry rules.

---

## 6. PERFORMANCE & SCALE

- [ ] **6.1 `[BE]` (H)** Real async job queue (Celery/RQ/Arq) for image/video gen so turns never block; the current inline/async approach won't survive load.
  - Done-when: image/video run on workers; the turn API returns fast.
- [ ] **6.2 `[FE/BE]` (H)** Turn-latency budget + streaming (ties to product P1.1): situation streams first; p95 resolve target defined and monitored.
- [ ] **6.3 `[FE]` (M)** Bundle/code-split audit: the 138 Codex routes shouldn't bloat the `/play` entry; lazy-load heavy map/3D/charts (some already dynamic).
  - Done-when: `/play` Lighthouse perf ≥ 80 on mid-tier mobile.
- [ ] **6.4 `[BE]` (M)** Caching: cache seed/world-state assembly per scenario; cache catalog/model scans (already partly done); HTTP cache headers on static Codex data.
- [ ] **6.5 `[INFRA]` (M)** Load test the full loop (k6/Locust): N concurrent games × M turns; find the breaking point; set autoscaling.
- [ ] **6.6 `[FE]` (L)** Image CDN + responsive sizes for generated art.

---

## 7. TESTING & QA

- [ ] **7.1 `[FE]` (H)** E2E critical-path Playwright suite: register → wizard → Errant Missile → 5 turns → nuclear gate → AAR → share. Run in CI.
  - Done-when: the golden journey is covered and green in CI.
- [ ] **7.2 `[FE/BE]` (H)** **Scene-schema contract test** keeping `schemas/wargame.py` ↔ `lib/wargame.ts` in sync (generate one from the other, or assert parity).
  - Done-when: a backend schema change that breaks the FE fails CI.
- [ ] **7.3 `[BE]` (H)** Nuclear-adjudication + outcome-engine unit tests (deterministic given inputs) — this is the part users will scrutinize.
- [ ] **7.4 `[FE]` (M)** Automated a11y tests (axe) on `/play` + key Codex pages; visual-regression (Playwright snapshots) on the wargame shell.
- [ ] **7.5 `[BE]` (M)** Coverage targets (e.g. ≥80% on wargame/services/auth) enforced in CI.
- [ ] **7.6 `[FE/BE]` (M)** Failure-injection tests: LLM timeout, invalid JSON, provider 429, image 403 — assert graceful UX each time.
- [ ] **7.7 `[INFRA]` (M)** Smoke test that runs against a deployed env post-deploy (synthetic monitor).

---

## 8. CI/CD & RELEASE

- [ ] **8.1 `[INFRA]` (H)** Harden `ci.yml`: gate on lint + `tsc --noEmit` + pytest + jest + e2e + migration check + security scan; block merge on failure.
- [ ] **8.2 `[INFRA]` (H)** Rollback plan + health-gated deploy (deploy waits for readiness; auto-rollback on failed health).
- [ ] **8.3 `[INFRA]` (M)** Preview environments per PR (fly/vercel) for QA.
- [ ] **8.4 `[INFRA]` (M)** Release versioning + changelog automation; surface `app_version` (already in health) in the UI footer.
- [ ] **8.5 `[INFRA]` (M)** Secret management in CI/CD (no secrets in repo/logs); environment promotion (dev→staging→prod).
- [ ] **8.6 `[INFRA]` (L)** Container image hardening: non-root user, pinned base images, multi-stage minimal images (verify `Dockerfile.prod`).

---

## 9. FRONTEND PRODUCT POLISH & SEO

- [ ] **9.1 `[FE]` (H)** SEO: `app/robots.ts`, `app/sitemap.ts`, per-route `generateMetadata`, OpenGraph/Twitter cards (esp. shared-AAR pages → rich link previews drive virality).
  - Done-when: a shared war link unfurls with title/description/image on social.
- [ ] **9.2 `[FE]` (H)** Favicon, app icons, `manifest.json`, theme-color, apple-touch-icons; optional installable PWA.
- [ ] **9.3 `[FE]` (M)** Global empty/loading/error-state audit across `/play`, My Wars, Codex, Settings (consistent skeletons + recovery CTAs).
- [ ] **9.4 `[FE]` (M)** Responsive/browser matrix QA (Safari/Chrome/Firefox; iOS/Android; 390px→1440px) on the wargame loop.
- [ ] **9.5 `[FE]` (M)** i18n scaffolding (even if English-only at launch) so strings aren't hardcoded — large existing surface; at least wrap the wargame UI.
- [ ] **9.6 `[FE]` (L)** Reduced-motion + dark/light parity audit; print stylesheet for AAR/PDF.

---

## 10. ACCOUNTS, ONBOARDING & GROWTH

- [ ] **10.1 `[BE/FE]` (H)** Full account lifecycle (pairs with §2.4): verify email, reset password, change email, delete account, profile/commander identity.
- [ ] **10.2 `[FE]` (H)** First-run wizard finalize (from product fix-list): Account → Engine (Composer default) → Errant Missile, with the disclaimer (§1.3) inline.
- [ ] **10.3 `[BE]` (M)** Transactional email (verification, reset, "turn ready" for async): provider + templates + deliverability (SPF/DKIM).
- [ ] **10.4 `[FE]` (M)** Feedback/support channel (in-app feedback widget or support email) + bug-report capture (with Sentry event id).
- [ ] **10.5 `[FE]` (L)** Social/retention: public shared AAR, simple leaderboard, "replay this war" deep links.

---

## 11. CONTENT & GAME COMPLETENESS

- [ ] **11.1 `[DATA]` (H)** Ship 5–8 **balanced, tested** presets (beyond Errant Missile) with defined victory conditions and side balance; one-line hooks on hub cards.
- [ ] **11.2 `[DATA]` (M)** Difficulty levels (enemy AI aggressiveness, resource asymmetry) + a "commander rating" curve.
- [ ] **11.3 `[DATA]` (M)** Data-accuracy/sourcing pass on the canonical scenarios' force/nuclear numbers (cite sources in `DATA_SOURCES.md`).
- [ ] **11.4 `[FE]` (M)** Tutorial completeness: covers decisions, escalation, nuclear gate, outcome, replay/branch.
- [ ] **11.5 `[DATA]` (L)** Random-event + hidden-objective libraries for replayability.

---

## 12. DOCS & RUNBOOKS

- [ ] **12.1 `[DOC]` (H)** Ops runbook: deploy, rollback, restore-from-backup, rotate secrets, scale, common incidents.
- [ ] **12.2 `[DOC]` (H)** Complete env-var reference (every `LLM_*`, `IMAGE_*`, `VIDEO_*`, DB, JWT, rate-limit, Sentry, feature flags) with safe defaults.
- [ ] **12.3 `[DOC]` (M)** Architecture diagram + data-flow (game loop, LLM/image/video, WS) for new contributors.
- [ ] **12.4 `[DOC]` (M)** Incident-response + on-call + SLA/SLO doc; reconcile/retire `REMAINING_ROADMAP.md` into this plan.
- [ ] **12.5 `[DOC]` (M)** User-facing help: how to play, how to add a free API key, FAQ, troubleshooting.

---

## 13. BUSINESS / ECONOMICS (pre-launch reality check)

- [ ] **13.1 `[INFRA]` (B)** **Unit-cost model.** Compute $ per game (LLM turns + images + video) and set caps so a viral spike can't bankrupt the bill. Decide free-tier limits vs. BYO-key.
  - Done-when: max cost per user/day is bounded and known.
- [ ] **13.2 `[LEGAL]` (M)** AI-content terms (who owns generated art/AAR; provider TOS pass-through).
- [ ] **13.3 `[INFRA]` (M)** Abuse/fraud prevention on free tier (sign-up bots, key sharing).

---

## Launch-Blocker Summary (the must-do-before-public)
**§1.1–1.5** legal + data licensing · **§2.1–2.3** secrets/SSRF/prompt-injection · **§3.1–3.2** image-policy reality + cost caps · **§4.1** FE error tracking · **§5.1** backups+restore · **§13.1** unit-cost ceiling.
Everything else is high→nice-to-have hardening. **Recommended order:** legal & cost ceiling first (cheap, unblock launch) → security/SSRF/injection → backups/observability → image-policy reality → then performance/scale and growth.
