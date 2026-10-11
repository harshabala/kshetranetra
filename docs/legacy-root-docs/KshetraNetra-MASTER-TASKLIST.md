# KshetraNetra — Master Task List (Consolidated)

> **Single source of truth for the coding agent.** Merges and de-duplicates: the Product-Review fix list, the Launch-Readiness audit, and the still-open items from `REMAINING_ROADMAP.md`. Grounded in the repo at `07efc98`.
>
> **Status of the product:** the turn-based wargame is built and the UX fix-list is done. What's left is (a) a few product-polish items and (b) everything between "it works" and "it's a launchable, operable, legally-safe product."
>
> **Tags:** `[FE]` frontend · `[BE]` backend · `[DATA]` data/seed · `[INFRA]` infra/ops · `[LEGAL]` legal/compliance · `[AI]` AI safety/quality · `[DOC]` docs.
> **Each task:** `fix` + `done-when`. Work the tiers top-down: **🔴 P0 Blockers → 🟠 P1 High → 🟡 P2 Medium → ⚪ P3 Later.**

---

## How to use this list
1. Start with **§A (P0)** — cheap, unblocks launch, removes live bugs.
2. Do **§B (P1)** — security holes + the things that make users bounce or get you sued.
3. **§C (P2)** and **§D (P3)** are hardening, reach, and growth.
4. Finish with the **§E Verification Gate** before declaring "100%."

---

## 🔴 §A — P0 BLOCKERS (do first)

### A1. Repo hygiene
- [ ] **A1.1 `[INFRA]`** Purge ~130 untracked `" 2"` duplicate files.
  - Fix: `find frontend/src backend/app docs backend/app/prompts -name '* 2.*' -print` (review) → `... -delete`; sweep repo root too.
  - Done-when: `find . \( -path ./node_modules -o -path ./.next \) -prune -o -name '* 2.*' -print` returns nothing; app builds.
- [ ] **A1.2 `[INFRA]`** Add guard: `*\ 2.*` (+ `* [0-9].*`) to `.gitignore` + a CI/pre-commit check that fails on any `" N"` duplicate.
  - Done-when: CI fails on a planted `Foo 2.tsx`, passes clean.
- [ ] **A1.3 `[FE]`** `rm -rf frontend/.next` and rebuild; confirm the "Could not find module … #default in React Client Manifest" error is gone.
- [ ] **A1.4 `[BE/FE]`** Confirm `pytest` + `tsc --noEmit` + Jest all green post-cleanup (record counts).

### A2. Legal & compliance (cannot launch publicly without these)
- [ ] **A2.1 `[LEGAL][FE]`** Terms of Service (`/legal/terms`): acceptable use, AI-content disclaimer, no-warranty, liability limits, termination. Accept-checkbox at registration (store timestamp).
- [ ] **A2.2 `[LEGAL][FE]`** Privacy Policy (`/legal/privacy`): data collected (email, gameplay, IP, prompts), retention, third parties (LLM/image providers), cookies. Linked in footer + signup.
- [ ] **A2.3 `[LEGAL][FE]`** **Content disclaimer/framing** — this simulates real nations in nuclear war. Persistent "Fictional simulation; not a forecast, not military advice, no government affiliation" on first run + AAR + every shared page.
- [ ] **A2.4 `[LEGAL][BE]`** GDPR/CCPA: account **data export** + **account deletion** (right to erasure), cascade-delete/anonymize games/sessions/shares.
- [ ] **A2.5 `[LEGAL][DATA]`** **Data-source licensing audit** — World Bank/ACLED/SIPRI/IISS have redistribution restrictions. Verify each; add `DATA_SOURCES.md` with attributions; remove/replace non-compliant sources.

### A3. Security holes
- [ ] **A3.1 `[BE]`** Secrets off disk for hosted deploys: `backend/data/llm_runtime_config.json` stores keys plaintext. Add env/secret-manager-only mode (`PERSIST_KEYS_TO_DISK=false`). Rotate the dev-exposed `AQ.…` Gemini key.
- [ ] **A3.2 `[BE]`** **SSRF guard on user-settable `base_url`** — block private/loopback/link-local + cloud-metadata IPs (169.254.169.254); allowlist schemes/hosts.
  - Done-when: requests to internal/metadata addresses are refused; tested.
- [ ] **A3.3 `[AI][BE]`** **Prompt-injection defense** on player free-text orders + scenario text — can't exfiltrate system prompt, break JSON, or jailbreak content rules. Schema-validate every LLM output; reject/repair.
  - Done-when: a red-team injection suite can't extract the system prompt or force out-of-policy output.

### A4. AI reality + cost (product-specific blockers)
- [ ] **A4.1 `[AI][BE]`** **Image-gen content-policy reality check** — OpenAI/Imagen will refuse nuclear-strike/real-war/real-country imagery. Choose: stylized/diagrammatic framing, prompt pre-sanitization, or designed placeholder art. Don't ship a feature that mostly errors.
  - Done-when: image slots reliably return art OR a graceful "art unavailable" state for canonical scenarios; no policy-violation crashes.
- [ ] **A4.2 `[AI][BE]`** **Per-user cost caps + abuse controls** — cap LLM/image/video spend per user/day; queue + backpressure; block runaway loops.
  - Done-when: a single user cannot exceed a configured daily cost ceiling.
- [ ] **A4.3 `[INFRA]`** **Unit-cost model** — compute $/game (turns + images + video); set free-tier limits vs BYO-key so a viral spike can't bankrupt the bill.
  - Done-when: max cost per user/day is bounded and documented.

### A5. Ops minimums
- [ ] **A5.1 `[INFRA]`** Automated DB backups + a **tested restore drill** (verify in scratch env).
- [ ] **A5.2 `[FE]`** Frontend error tracking (Sentry browser SDK + source maps) — currently backend-only.

---

## 🟠 §B — P1 HIGH (retention + robustness)

### B1. Core gameplay UX
- [ ] **B1.1 `[FE/BE]`** **Turn-resolve latency UX** — replace opaque "Executing orders" overlay with streamed named phases ("Resolving orders → Enemy counter-move → Escalation check → Rendering theater") + rolling p95 ETA after turn 1. Files: `wargame/MissionLoadingScreen.tsx`, `WargameShell.tsx`, `routers/wargame.py`, `services/wargame_master.py`.
- [ ] **B1.2 `[FE/BE]`** **Streaming turn adjudication** — situation text streams first, then map, then choices (WS/SSE), so users see progress before the full scene resolves.
- [ ] **B1.3 `[FE/BE]`** **Error recovery taxonomy** — map failures to "Engine unreachable / Rate limited / Invalid scene / Auth expired", each with one recovery CTA (Retry / Open settings / Sign in). Files: `WargameHub.tsx`, `WargameShell.tsx`, `lib/api.ts`, `routers/wargame.py`.

### B2. Information architecture
- [ ] **B2.1 `[FE]`** Make wargame the only front door: sidebar subtitle → "Turn-based wargame"; relabel `/war-room` as "Advanced/Legacy"; help+settings link `/play` first. File: `GlobalSidebar.tsx`.
- [ ] **B2.2 `[FE]`** War Room consolidation decision — fold `LiveSimulationWorkspace` (887 lines) into wargame, or quarantine under `legacy/` with a banner. One obvious "play" path.

### B3. Accounts & onboarding
- [ ] **B3.1 `[BE/FE]`** Account lifecycle: email verification, password reset (signed/expiring tokens), change email, login throttling/lockout, account deletion (pairs with A2.4).
- [ ] **B3.2 `[FE/BE]`** First-run wizard (prod): Account → Engine (Composer zero-key default, "or BYO key") → Start Errant Missile, with disclaimer (A2.3) inline. Shown when `devGuestMode` off / no engine configured.

### B4. AI quality & resilience
- [ ] **B4.1 `[AI][BE]`** Output validation + repair everywhere the LLM emits structured data (Scene, parse, AAR): schema-validate → one repair retry → safe fallback turn. Malformed output never crashes a game.
- [ ] **B4.2 `[AI][BE]`** Provider failover: primary→secondary key→alternate provider, with user-visible degradation.
- [ ] **B4.3 `[AI][BE]`** Game-master **eval suite** — golden scenarios + assertions (valid Scene JSON, plausible escalation, coherent choices, nuclear gate respected) run in CI on a cheap model.

### B5. Security hardening (CI + headers + rate limits)
- [ ] **B5.1 `[INFRA]`** Dependency/image scanning in CI: Dependabot/Renovate + `pip-audit` + `npm audit`/Snyk + Trivy; fail on high/critical.
- [ ] **B5.2 `[BE]`** CSP/security-header audit (tighten `SecurityHeadersMiddleware`: CSP, HSTS, Referrer-Policy, Permissions-Policy) → securityheaders-style scan ≥ A.
- [ ] **B5.3 `[BE]`** Per-surface rate-limit tuning (wargame start/decide, image/video, auth) with `Retry-After`.

### B6. Reliability & data
- [ ] **B6.1 `[BE]`** Migration safety: forward-only/reversible; CI runs migrations on a fresh DB + `alembic check` for model/migration drift.
- [ ] **B6.2 `[BE]`** Graceful degradation: LLM/image/video outage shows a clear state and resumes — never a 500 that loses a game.
- [ ] **B6.3 `[BE]`** Idempotency on `decide` (no double-resolve on retry/double-click) + optimistic concurrency on turn writes.

### B7. Testing
- [ ] **B7.1 `[FE]`** E2E golden path in CI (Playwright): register → wizard → Errant Missile → 5 turns → nuclear gate → AAR → share.
- [ ] **B7.2 `[FE/BE]`** **Scene-schema contract test** keeping `schemas/wargame.py` ↔ `lib/wargame.ts` in sync (fail CI on drift).
- [ ] **B7.3 `[BE]`** Nuclear-adjudication + outcome-engine unit tests (deterministic) — the part users scrutinize most.

### B8. Performance & scale
- [ ] **B8.1 `[BE]`** Real async job queue (Celery/RQ/Arq) for image/video so turns never block; current approach won't survive load.
- [ ] **B8.2 `[INFRA]`** Uptime + alerting on `/api/health` (downtime, error-rate, p95 latency, cost spike) that pages someone.
- [ ] **B8.3 `[BE]`** Split health into liveness vs readiness (DB, provider reachable, migrations applied); wire to nginx/fly.

### B9. SEO & discoverability (virality)
- [ ] **B9.1 `[FE]`** `app/robots.ts`, `app/sitemap.ts`, per-route `generateMetadata`, OpenGraph/Twitter cards — esp. shared-AAR pages so war links unfurl richly on social.
- [ ] **B9.2 `[FE]`** Favicon, app icons, `manifest.json`, theme-color, apple-touch-icons.

### B10. Content completeness
- [ ] **B10.1 `[DATA]`** Ship 5–8 balanced, tested presets (beyond Errant Missile) with victory conditions + one-line hub hooks (e.g. Taiwan Strait, Kashmir, South China Sea, Iran–Israel).

---

## 🟡 §C — P2 MEDIUM (polish, reach, trust)

- [ ] **C1 `[FE]`** Mobile theater layout: accordion domain panels, sticky `DecisionDeck`, escalation meter always visible; usable one-handed at 390px.
- [ ] **C2 `[FE]`** Accessibility: HUD/mono text ≥12px; keyboard-navigable list alternative to the Leaflet map highlights; keep reduced-motion coverage; axe tests on `/play`.
- [ ] **C3 `[FE]`** Codex "reference only" framing + grouping (Forces/Nuclear/Cyber-Space/Diplomacy/History); banner when arriving from Play.
- [ ] **C4 `[FE]`** Codex audit/de-dupe: merge overlapping routes (`cyber` vs `cyber-ops` vs `cyber-warfare`, etc.); redirect removed paths; none 404.
- [ ] **C5 `[BE/FE]`** Real image/video providers wired (Imagen/Flux + Veo/Sora); UI clearly says "art disabled" without a key instead of stubs.
- [ ] **C6 `[INFRA]`** Metrics (Prometheus/OTel) + dashboard: request rate/latency/errors, turns/min, LLM+image+video cost, queue depth.
- [ ] **C7 `[BE]`** Correlation/request IDs through logs + LLM calls (extend `request_context`) to trace one game; log aggregation + PII-scrubbed retention.
- [ ] **C8 `[BE]`** DB: pooling sized for prod, statement timeouts, index audit on hot paths (`game_sessions`, `game_turns`, `simulation_events`, ownership filters); N+1 audit.
- [ ] **C9 `[INFRA]`** Move generated media off local disk → object storage (S3/R2) + CDN + lifecycle/expiry.
- [ ] **C10 `[FE]`** Bundle/code-split audit so 138 Codex routes don't bloat `/play`; `/play` Lighthouse ≥80 on mid-tier mobile.
- [ ] **C11 `[INFRA]`** Load test full loop (k6/Locust): N concurrent games × M turns; set autoscaling.
- [ ] **C12 `[FE/BE]`** Failure-injection tests (LLM timeout, invalid JSON, 429, image 403) asserting graceful UX.
- [ ] **C13 `[FE]`** Global empty/loading/error-state audit across `/play`, My Wars, Codex, Settings; consistent skeletons + recovery CTAs.
- [ ] **C14 `[FE]`** Responsive/browser matrix QA (Safari/Chrome/Firefox; iOS/Android; 390→1440px) on the wargame loop.
- [ ] **C15 `[BE/FE]`** Transactional email (verification, reset, "turn ready") with deliverability (SPF/DKIM).
- [ ] **C16 `[FE]`** In-app feedback/support channel + bug capture with Sentry event id.
- [ ] **C17 `[DATA]`** Difficulty levels (enemy aggressiveness, resource asymmetry) + commander-rating curve.
- [ ] **C18 `[DATA]`** Data-accuracy/sourcing pass on canonical scenarios' force/nuclear numbers (cite in `DATA_SOURCES.md`).
- [ ] **C19 `[FE]`** Tutorial completeness: decisions, escalation, nuclear gate, outcome, replay/branch.
- [ ] **C20 `[AI][BE]`** Deterministic replay: store exact model + inputs per turn so replays/branches reproduce (or mark re-generated).
- [ ] **C21 `[BE]`** **Phase-4 tail (from old roadmap):** finish CRUD on remaining seed routers + admin re-seed UI (weapons/alliances edits) so Codex data is editable, not read-only seed.
- [ ] **C22 `[INFRA]`** CI/CD: harden `ci.yml` (lint+tsc+pytest+jest+e2e+migration+security gates); health-gated deploy + auto-rollback; PR preview envs.
- [ ] **C23 `[BE]`** Audit log for sensitive actions (login, key change, account deletion, admin ops).

---

## ⚪ §D — P3 LATER (nice-to-have, growth, deeper hardening)

- [ ] **D1 `[FE/BE]`** Social/retention: public shared-AAR links, leaderboard, "community wars," "replay this war" deep links.
- [ ] **D2 `[FE/BE]`** "Turn ready" push notifications for async/slow resolves (push listener exists).
- [ ] **D3 `[FE]`** i18n scaffolding (English-only at launch) — wrap wargame UI strings.
- [ ] **D4 `[FE]`** PWA/installable + offline shell; print stylesheet for AAR/PDF.
- [ ] **D5 `[INFRA]`** Public/internal status page; incident-response + on-call + SLA/SLO doc.
- [ ] **D6 `[BE]`** Data-retention job: prune abandoned anonymous/guest sessions (configurable TTL).
- [ ] **D7 `[AI][DATA]`** Content-sensitivity review of prompts/narration (real-country bias, inflammatory framing) — keep "strategy game," not propaganda.
- [ ] **D8 `[AI][BE]`** Token-budget guards: trim world-state/context to a hard ceiling to avoid 400s on big scenarios.
- [ ] **D9 `[DATA]`** Random-event + hidden-objective libraries for replayability.
- [ ] **D10 `[LEGAL]`** AI-content ownership terms (who owns generated art/AAR; provider TOS pass-through); cookie-consent banner if analytics added; age-appropriateness statement; repo `LICENSE` + third-party license inventory.
- [ ] **D11 `[FE]`** Product analytics (PostHog/Plausible) funnel: landing → start → turn 1 → turn 5 → AAR (consent-gated).
- [ ] **D12 `[INFRA]`** Container hardening: non-root user, pinned base images, multi-stage minimal (verify `Dockerfile.prod`); secret rotation runbook.
- [ ] **D13 `[INFRA]`** Real-time tail (from old roadmap): finish any remaining live-map/event-feed broadcasting not already shipped.

---

## §E — VERIFICATION GATE (run before declaring "100%")

- [ ] **E1** `pytest` green (record final count).
- [ ] **E2** `tsc --noEmit` clean + Jest green.
- [ ] **E3** No `" 2"`/duplicate files anywhere; `.next` rebuilt clean.
- [ ] **E4** E2E golden path passes in CI.
- [ ] **E5** Manual smoke: new prod user → ToS/disclaimer → wizard → Errant Missile → 5 turns with live status, reactive map, moving escalation meter, nuclear gate → AAR → share. No dead ends, no stub-art promises, no 500s.
- [ ] **E6** Security: SSRF blocked, injection suite passes, secrets not on disk in hosted mode, dep scan clean.
- [ ] **E7** Ops: backup restored in scratch env, FE+BE errors flow to Sentry, uptime alert fires on induced downtime, per-user cost cap enforced.
- [ ] **E8** Legal: ToS/Privacy/disclaimer live and linked; account export+delete work; `DATA_SOURCES.md` complete.

---

## Recommended sequencing
**§A (all P0) → §B security/AI/reliability first, then UX/SEO/content → §C → §D.**
Cheapest-highest-leverage start: **A1 (hygiene) + A2 (legal) + A4.3 (cost ceiling)** — a day or two, and they unblock a safe public launch. Then close the security holes (A3, B5), then observability/backups (A5, B8), then the image-policy reality (A4.1) before leaning on generated art.

*Sources consolidated: `KshetraNetra-Product-Review.md` (Agent Fix List), `KshetraNetra-LAUNCH_READINESS.md`, `REMAINING_ROADMAP.md`.*
