# KshetraNetra — Launch Readiness ("100% Ready") Task List

> **Audit snapshot:** 2026-09-13, branch `codex/private-beta-learning-loop`.
> This is a release-gate matrix, not a claim that a live deployment has passed.
> `[x]` means the repository has an implementation and automated evidence;
> `[~]` means implementation exists but staging/provider/owner evidence is still
> required; `[ ]` means work remains. Do not mark an item `[x]` from a code-only
> inspection when its done-when requires a real service, credential, or operator.

**Scope of this release:** private beta for casual strategy learners, using the
curated `errant-missile@1` three-decision lesson. Free-text/custom scenarios,
real-time multiplayer, broad content expansion, and public-scale economics are
future product work, not prerequisites for this private-beta gate.

## Current readiness call

The core private-beta loop is feature-complete and the highest-risk code paths
now have explicit privacy, quota, migration, and deployment protections. The
release is **not yet 100% production-ready** because no live staging smoke,
backup/restore rehearsal, load result, external alert route, provider-policy
check, or release-owner sign-off has been recorded in this worktree.

### Verified in the repository

- [x] Curated scenario pack, three guided decisions, nuclear gate, AAR, replay,
  server-scored learning check, and aggregate-only admin reporting are implemented.
- [x] Learning-check responses are owner-only; authored answer metadata is
  removed from model-facing payloads and safe data exports.
- [x] Production configuration fails closed for JWT, authenticated Redis,
  HTTPS CORS origins, and enabled metrics credentials; API keys are env-only by
  default in production.
- [x] CI runs backend/frontend/security gates before the release assertions and
  deterministic browser path; deploy is health-gated with a guarded rollback.
- [x] `/api/livez` and `/api/readyz` are separate; readiness fails closed when
  database migration currency cannot be established.
- [x] Backup, restore-drill, and staging-load-test entrypoints are guarded and
  documented, but their real environment runs are still open.

### Evidence still required before calling the release production-ready

- [ ] Run the deterministic three-decision journey against the local production
  stack and archive the result.
- [ ] Run a staging deployment smoke test, including login, one curated game,
  AAR, learning check, share/replay, and authenticated metrics.
- [ ] Run the scratch-database restore drill and retain
  `RESTORE_DRILL_ASSERTION=pass`; verify scheduled backups and retention.
- [ ] Run the staging-only load test and record p95 resolve latency, failure
  rate, queue peak, and provider-cost budget.
- [ ] Configure an external uptime monitor, error/latency/cost alerts, and a
  named on-call/release owner; exercise at least one alert.
- [ ] Confirm production provider credentials, image-policy fallback behavior,
  data-source licensing/attribution, legal copy, secret rotation, and rollback
  procedure with the owner.

## Implementation status by area

The detailed checklist below preserves the original roadmap, but the status
labels are now interpreted through the evidence rules above. Historical “no
such feature exists” notes have been corrected where the repository now has an
implementation; unresolved external work remains explicitly open.

---

## 1. LEGAL & COMPLIANCE  ⚠️ LAUNCH BLOCKERS

- [x] **1.1 `[LEGAL][FE]` (B)** Terms of Service page (`/legal/terms`) covers
  acceptable use, AI-generated-content disclaimers, warranty limits, and
  termination. It is linked from registration and acceptance is required; the
  backend stores `tos_accepted_at`. Owner/legal review is still required.
- [x] **1.2 `[LEGAL][FE]` (B)** Privacy Policy page (`/legal/privacy`) documents
  account/gameplay/technical data, retention, providers, cookies, Sentry, and
  the implemented export/deletion endpoints. Confirm final wording with the
  service owner and counsel before public launch.
- [x] **1.3 `[LEGAL][FE]` (B)** Content framing is implemented with a persistent
  fictional-simulation disclaimer on first run, AAR, and shared briefing
  surfaces. Verify the rendered copy on the deployed build.
- [x] **1.4 `[LEGAL][BE]` (B)** Authenticated `GET /api/auth/export` and
  `DELETE /api/auth/account` exist with password/confirmation checks, cascade
  cleanup, audit records, and regression tests. A settings-page control and a
  production deletion verification are still release evidence items.
- [~] **1.5 `[LEGAL][DATA]` (B)** `DATA_SOURCES.md` inventories bundled and
  runtime sources, licenses, attribution, and restricted ACLED/SIPRI/IISS
  paths. Operator/legal confirmation and production attribution placement are
  still required; no raw restricted exports may be enabled or shipped.
- [x] **1.6 `[LEGAL][FE]` (H)** No product analytics or non-essential tracking
  cookies are enabled in the private beta, so a consent banner is not required
  for the current scope. Re-open this gate before adding analytics.
- [x] **1.7 `[LEGAL][FE]` (H)** The Terms require users to be at least 18 and
  describe the violent/political simulation context. Confirm the chosen age
  policy with the owner/legal reviewer.
- [ ] **1.8 `[LEGAL][DOC]` (M)** Add an open-source license and complete a
  third-party dependency license inventory (`pip-licenses`, `license-checker`).

---

## 2. SECURITY HARDENING

- [x] **2.1 `[BE]` (B)** Hosted configuration defaults to env/secret-manager
  mode and disables key persistence in production. `.dockerignore` excludes
  runtime config, generated data, backups, and credential files; `LLM_SETUP.md`
  documents the operator choice. Verify the actual deployment secrets before
  rollout.
- [x] **2.2 `[BE]` (B)** LLM/media outbound URLs are validated against private,
  loopback, link-local, and cloud-metadata addresses, with regression coverage.
  Re-run the provider-specific checks when adding a new adapter.
- [x] **2.3 `[AI][BE]` (B)** User input is sanitized at prompt boundaries and
  structured output is schema-validated with safe fallback/repair paths;
  prompt-injection red-team tests cover the current wargame path. Keep this
  gate open for any future custom/free-text scenario surface.
- [x] **2.4 `[BE]` (H)** Email verification, signed expiring password-reset and
  change-email tokens, failed-login lockout, and audit coverage are implemented
  and tested. Transactional-email deliverability remains a staging/provider
  gate.
- [~] **2.5 `[INFRA]` (H)** CI runs `pip-audit`, `npm audit`, and a Trivy image
  scan that fail on high/critical findings. Dependency-update automation and
  fresh scan artifacts still need owner review and should remain part of every
  release record.
- [~] **2.6 `[BE]` (H)** CSP, HSTS, referrer, frame, content-type, and
  permissions headers are implemented and tested. The CSP still permits
  `style-src 'unsafe-inline'` for current Next.js behavior; obtain a hosted
  header scan and tighten this exception when nonce/hash support is available.
- [~] **2.7 `[BE]` (H)** Auth/API and per-user LLM/image/video counters return
  429/`Retry-After` and the private-beta caps are documented. Tune limits from
  staging traffic and verify distributed Redis behavior before public scale.
- [x] **2.8 `[BE]` (M)** Cookie-auth endpoints use the current SameSite/secure
  posture and WebSocket endpoints validate their token/ownership boundary;
  retain the security regression tests when auth changes.
- [~] **2.9 `[INFRA]` (M)** Secret rotation procedures are documented in
  `SECRET_ROTATION.md`, but rotation of real deployment credentials and any
  previously exposed development key must be verified by the owner.
- [x] **2.10 `[BE]` (M)** Sensitive auth, key, admin, and account-deletion
  actions write safe audit records without passwords, raw keys, or tokens;
  tests cover the no-secret logging boundary.

---

## 3. AI SAFETY, QUALITY & COST  (product-specific, high-risk)

- [~] **3.1 `[AI][BE]` (B)** Image prompts are reframed to fictional schematic/diagrammatic
  language and policy failures have a graceful fallback, with unit coverage.
  Run the canonical pack against each production provider and retain refusal and
  fallback evidence before enabling optional media generation.
- [~] **3.2 `[AI][BE]` (B)** Per-user LLM/image/video counters and session image
  caps bound estimated spend; the production gate also requires fresh
  concurrency/failure-injection evidence and an approved unit-cost ceiling.
  See [`UNIT_COST_MODEL.md`](./UNIT_COST_MODEL.md).
- [~] **3.3 `[AI][BE]` (H)** A game-master eval suite exists and can run against
  a cheap model by explicit workflow dispatch. Make it a required scheduled or
  release check and archive its results before relying on model changes.
- [x] **3.4 `[AI][BE]` (H)** Structured game-master output is schema-validated,
  repaired where supported, and replaced by a safe fallback when malformed;
  failure-injection tests cover the current path.
- [~] **3.5 `[AI][BE]` (H)** Provider/key fallback and user-visible degradation
  paths exist, but a live provider-outage exercise is still required for the
  selected production provider and its configured fallback.
- [ ] **3.6 `[AI][DATA]` (M)** Complete an editorial/content-sensitivity review
  of authored prompts and narration for neutral framing, real-country bias,
  slurs, and inflammatory language; record the review owner and date.
- [~] **3.7 `[AI][BE]` (M)** Replays and branches persist resolved turn state and
  prompt metadata, but exact provider/model/seed reproducibility must be
  confirmed for the deployed adapter or clearly labelled as regenerated.
- [x] **3.8 `[AI][BE]` (M)** Wargame context and prompt builders apply bounded
  character/token budgets; add a regression when expanding scenario-pack data.

---

## 4. OBSERVABILITY & OPERATIONS

- [~] **4.1 `[FE]` (B)** The Next.js Sentry integration captures browser
  request/runtime errors and is release-aware in code. Prove a test event with
  stack and release in the production Sentry project before launch.
- [ ] **4.2 `[FE]` (H)** Product analytics is intentionally disabled for this
  private beta. Define a consented funnel only if the owner later decides it is
  needed; do not add tracking as a hidden launch dependency.
- [ ] **4.3 `[INFRA]` (H)** Configure an external monitor for `/api/readyz` and
  alert routes for downtime, elevated 5xx, latency, queue depth, and spend. The
  repository documents the probe, but no live monitor or paging exercise is
  recorded yet.
- [x] **4.4 `[BE]` (H)** `/api/livez` is process liveness and `/api/readyz`
  checks database connectivity and migration currency; Fly/Compose checks use
  readiness. LLM reachability is surfaced as informational and does not make a
  healthy database instance look unavailable.
- [~] **4.5 `[INFRA]` (M)** A token-protected Prometheus endpoint and wargame
  cost telemetry exist. Configure a production scraper/dashboard and validate
  queue/provider-cost signals before scaling.
- [~] **4.6 `[BE]` (M)** Request-context middleware and structured logs provide
  request identifiers; verify propagation through the selected provider and
  log-drain implementation in staging.
- [~] **4.7 `[INFRA]` (M)** Application logging avoids raw prompts, keys, and
  passwords in covered paths, but hosted log aggregation, access controls, and
  retention settings remain deployment work.
- [ ] **4.8 `[INFRA]` (M)** Choose and publish an internal or public status page
  with an owner, incident history, and maintenance communication process.

---

## 5. RELIABILITY & DATA

- [~] **5.1 `[INFRA]` (B)** Backup, restore, and verification scripts plus a
  scratch-database runbook exist. A scheduled production backup, completed
  restore drill, retention proof, and recorded
  `RESTORE_DRILL_ASSERTION=pass` are still required.
- [x] **5.2 `[BE]` (H)** CI checks one Alembic head, applies/downgrades/reapplies
  migrations, and runs `alembic check` against the CI database. Keep a fresh
  disposable-Postgres result in each release record.
- [~] **5.3 `[BE]` (H)** Provider errors have explicit fallback/retry/degradation
  handling and the wargame action path is being hardened so telemetry or quota
  failures cannot lose a committed turn. Exercise LLM/image/video outages on
  staging and confirm a resumable client experience.
- [~] **5.4 `[BE]` (M)** Production pool sizing, pre-ping, statement-timeout
  settings, and hot-path indexes are configurable or present. Validate values
  against the selected database and expected concurrency; no load result is
  recorded yet.
- [x] **5.5 `[BE]` (M)** `decide` has idempotency/conflict handling and turn
  writes have regression coverage for duplicate/retry behavior.
- [~] **5.6 `[BE]` (M)** A guest-session pruning script and configurable TTL exist;
  schedule it in the production environment and record its retention outcome.
- [~] **5.7 `[INFRA]` (M)** S3-compatible generated-media configuration and
  storage helpers exist, while local generated media remains available for
  development. Configure bucket lifecycle/CDN policy and verify a production
  write/read/failure path before enabling it.

---

## 6. PERFORMANCE & SCALE

- [~] **6.1 `[BE]` (H)** Image/video generation is dispatched through the existing
  job path and Redis-backed production configuration; prove worker durability,
  queue recovery, and turn latency under staging load.
- [ ] **6.2 `[FE/BE]` (H)** Define and monitor a turn-latency SLO (including
  first-situation and resolve p95) for the selected production provider.
- [~] **6.3 `[FE]` (M)** Heavy map/3D/report surfaces are partly code-split.
  Run a mid-tier mobile Lighthouse/browser matrix and record the `/play` budget
  before public scale.
- [~] **6.4 `[BE]` (M)** Context and catalog paths have bounded retrieval and
  caching opportunities; complete cache headers and measure hit/miss behavior
  under realistic scenarios.
- [ ] **6.5 `[INFRA]` (M)** Run the guarded staging load test for concurrent
  games/turns, record the breaking point, and set scaling thresholds.
- [ ] **6.6 `[FE]` (L)** Configure responsive object-storage/CDN delivery for
  generated art if media is enabled beyond the private beta.

---

## 7. TESTING & QA

- [~] **7.1 `[FE]` (H)** Deterministic Playwright coverage exists for the
  curated path and the three-decision golden journey is authored. Fresh green
  execution against the local production stack and CI wiring for the complete
  learning journey remain open.
- [x] **7.2 `[FE/BE]` (H)** A Scene-schema contract test guards the Python and
  TypeScript representations.
- [x] **7.3 `[BE]` (H)** Nuclear adjudication and outcome-engine behavior have
  deterministic unit coverage.
- [~] **7.4 `[FE]` (M)** Component-level accessibility coverage exists for the
  curated learning flow; add axe coverage and visual regression snapshots for
  `/play` before broad public release.
- [ ] **7.5 `[BE]` (M)** Set and enforce coverage thresholds for wargame,
  services, and authentication code.
- [x] **7.6 `[FE/BE]` (M)** Failure-injection coverage exercises LLM timeout,
  malformed JSON, provider rate limiting, and image-policy fallback paths.
- [~] **7.7 `[INFRA]` (M)** The post-deploy readiness smoke script exists and
  is wired into deploy; run it against a real staged/deployed environment and
  retain the artifact.

---

## 8. CI/CD & RELEASE

- [x] **8.1 `[INFRA]` (H)** CI gates backend tests/migrations, frontend lint/typecheck/
  build/Jest, dependency/image scans, release assertions, and deterministic E2E
  before the production workflow can run.
- [x] **8.2 `[INFRA]` (H)** Production deploy is triggered only after successful
  CI for a repository-owned `main` push, checks readiness, serializes releases,
  skips stale SHAs, and attempts a guarded single-image rollback on smoke
  failure. A real rollback exercise remains external evidence.
- [ ] **8.3 `[INFRA]` (M)** Add preview environments per PR if the product team
  needs isolated visual/acceptance testing.
- [~] **8.4 `[INFRA]` (M)** `app_version` is exposed by health and release
  metadata, but automated release versioning/changelog publication is not yet
  established.
- [~] **8.5 `[INFRA]` (M)** Runtime secrets are injected through env/platform
  secret stores and CI does not commit them. Configure environment promotion,
  approvals, and a real secret-rotation record for production.
- [~] **8.6 `[INFRA]` (L)** The production image runs as a non-root user and
  excludes runtime secrets/generated files. The base image is tag-pinned only
  (`python:3.12-slim`), not digest-pinned; harden further before public scale.

---

## 9. FRONTEND PRODUCT POLISH & SEO

- [~] **9.1 `[FE]` (H)** Robots, sitemap, manifest, shared-page metadata, and
  route-level metadata foundations exist. Verify canonical shared-AAR title,
  description, image, and unfurl behavior on a deployed host.
- [x] **9.2 `[FE]` (H)** Favicon/app icons, manifest, theme color, and related
  metadata are present. Confirm the final asset set in the release build.
- [~] **9.3 `[FE]` (M)** Core wargame and learning surfaces have explicit loading,
  empty, error, and retry states; complete the same audit for the remaining
  Codex/Settings routes.
- [ ] **9.4 `[FE]` (M)** Run a documented Safari/Chrome/Firefox and mobile-width
  matrix on the private-beta golden path.
- [ ] **9.5 `[FE]` (M)** Add i18n scaffolding if localization becomes a launch
  requirement; English-only copy is the current private-beta assumption.
- [~] **9.6 `[FE]` (L)** Dark-theme and reduced-motion foundations exist; complete
  a rendered accessibility/print audit for the AAR and shared pages.

---

## 10. ACCOUNTS, ONBOARDING & GROWTH

- [~] **10.1 `[BE/FE]` (H)** Email verification, password reset/change, login
  lockout, and account export/deletion APIs exist and are tested. A complete
  settings UI, production email delivery, and profile/commander identity remain
  outside the verified private-beta gate.
- [x] **10.2 `[FE]` (H)** The first-run flow guides account/engine readiness into
  the curated Errant Missile lesson and includes the simulation disclaimer.
- [~] **10.3 `[BE]` (M)** Transactional email templates and token endpoints exist;
  configure SMTP plus SPF/DKIM/DMARC and test delivery in staging.
- [ ] **10.4 `[FE]` (M)** Add a support/feedback path and bug-report capture
  linked to a safe Sentry event identifier.
- [~] **10.5 `[FE]` (L)** Shareable AAR/replay links exist. Leaderboards and
  retention loops are deliberately deferred beyond the private beta.

---

## 11. CONTENT & GAME COMPLETENESS

- [~] **11.1 `[DATA]` (H)** Multiple curated presets exist in the catalog, but
  only the Errant Missile pack is the verified private-beta lesson. Balance and
  release-test additional packs before expanding the audience.
- [ ] **11.2 `[DATA]` (M)** Add difficulty levels and a commander-rating curve
  when the product scope moves beyond the current curated lesson.
- [~] **11.3 `[DATA]` (M)** The canonical pack includes citations and the source
  registry; complete a subject-matter/data-accuracy review and owner sign-off.
- [x] **11.4 `[FE]` (M)** The private-beta tutorial covers guided decisions,
  escalation, nuclear-gate behavior, outcome/AAR, replay/share, and the learning
  check. Broader tutorial content remains future work.
- [~] **11.5 `[DATA]` (L)** Random events and hidden objectives exist in parts of
  the broader game surface; a reviewed replayability library is not a private-
  beta release gate.

---

## 12. DOCS & RUNBOOKS

- [~] **12.1 `[DOC]` (H)** Deploy, rollback, backup/restore, secret-rotation,
  monitoring, and incident runbooks exist. Fill deployment contacts and attach
  the first real staging/restore exercise before launch.
- [~] **12.2 `[DOC]` (H)** `DEPLOY.md`, `.env.example`, `LLM_SETUP.md`, and media
  setup docs cover the main settings. Generate a final env-var inventory and
  verify safe production defaults during release review.
- [~] **12.3 `[DOC]` (M)** `ARCHITECTURE.md` and the implementation plan document
  the game/data/provider flow; add a maintained diagram if onboarding requires
  it.
- [~] **12.4 `[DOC]` (M)** Incident and monitoring guidance is present, but named
  on-call/SLO targets, alert routes, and roadmap reconciliation still need an
  owner decision.
- [x] **12.5 `[DOC]` (M)** `USER_GUIDE.md`, help routes, setup guides, and
  troubleshooting content cover the private-beta loop and provider setup.

---

## 13. BUSINESS / ECONOMICS (pre-launch reality check)

- [~] **13.1 `[INFRA]` (B)** `UNIT_COST_MODEL.md` estimates per-turn/per-media spend
  and documents per-user/day caps. Approve provider-specific prices, free-tier
  policy, and an alert threshold using staging evidence before public exposure.
- [~] **13.2 `[LEGAL]` (M)** Terms include AI-generated-content and acceptable-use
  framing. Confirm ownership, provider pass-through terms, and jurisdictional
  language with the owner/legal reviewer.
- [~] **13.3 `[INFRA]` (M)** Auth throttling, Redis rate limits, and per-user caps
  reduce abuse risk; add bot/fraud controls if the product opens beyond an
  invite-only beta.

---

## Launch-blocker summary (must be closed before public production)

The current private-beta code gates are substantially implemented. The remaining
blockers are evidence and ownership gates, not a reason to rebuild the curated
lesson:

1. Complete the staged three-decision journey, including AAR, learning check,
   share/replay, and the documented recovery paths.
2. Run and archive the staging smoke, authenticated metrics check, guarded load
   test, and scratch restore drill; prove scheduled backups and retention.
3. Configure and exercise uptime/error/latency/cost alerts with a named on-call
   owner and fill the incident contacts.
4. Verify production secrets, SMTP/provider credentials, media policy fallback,
   source licensing/attribution, legal copy, and the guarded rollback path.
5. Decide which deferred features (analytics, additional packs, public-scale
   abuse controls, multiplayer, and public economics) are actually in scope for
   the next release; do not silently treat them as complete.

Until those records exist, report the product as **private-beta ready pending
operational sign-off**, not as 100% production-ready.
