# KshetraNetra comprehensive review report

Date: 2026-08-18  
Review target: `<local-path>`  
Review mode: read-only; no source files were modified.

## Executive verdict

The repository is not ready for a production launch through its documented production Compose path. The highest-severity finding is a production frontend container failure: the production Compose file runs `next start`, but [`frontend/Dockerfile`](<local-path>) installs dependencies and starts the development server without building Next.js. The declared public API build arguments are also not consumed, so deployed browser realtime URLs can fall back to localhost.

The core product has a promising turn-based wargame loop, but the review found additional launch risks across onboarding, simulation integrity, trust positioning, accessibility, reduced motion, hidden map polling, async job deployment, durability, observability, and release safety.

No P0 user-safety issue was confirmed. One P0 deployment blocker was confirmed.

## Review coverage

The review used the available parallel-agent ceiling: six read-only agents ran concurrently, with overlapping lenses where useful. The applied review lenses covered:

- product flow, activation, retention, monetization, and harsh product-risk review;
- frontend craft, design system, landing-page taste, brand, visual hierarchy, and copy;
- motion, animation, reduced motion, interaction polish, and UI accessibility;
- responsive behavior, keyboard navigation, screen readers, and low vision;
- frontend/backend defects, security posture, architecture, data flow, AI quality, and performance;
- production deployment, Docker/CI, release safety, durability, realtime scale, and operational handoff.

## Priority summary

| Priority | Meaning | Count |
|---|---|---:|
| P0 | Blocks production launch or causes a severe release failure | 1 |
| P1 | Fix before private beta or before exposing real users to the flow | 15 |
| P2 | Important correctness, accessibility, performance, or polish work | 28 |
| P3 | Maintenance, consistency, or follow-up work | 3 |

## P0 — production blocker

### P0-01 — Production frontend image cannot start

Evidence: [`frontend/Dockerfile:1-16`](<local-path>), [`docker-compose.prod.yml:64-78`](<local-path>), [`frontend/.dockerignore:8`](<local-path>).

The frontend image runs `npm install`, copies source, and uses the development command. The production Compose file overrides that with `npm run start`, but the image never runs `npm run build` and excludes `.next`. The container should therefore fail because there is no production build. Compose also supplies `NEXT_PUBLIC_API_URL` and `NEXT_PUBLIC_WS_URL` as build arguments, but the Dockerfile does not declare or use them. Browser realtime code can consequently use localhost defaults.

Fix with a multi-stage production image using `npm ci`, declared build arguments, `npm run build`, a minimal runtime stage, and a production-image smoke test in CI.

## P1 — fix before private beta

### P1-01 — Onboarding flows conflict on provider requirements

Evidence: [`FirstRunWizard.tsx:32-43`](<local-path>), [`FirstRunWizard.tsx:84-119`](<local-path>), [`WargameFirstRunWizard.tsx:99-138`](<local-path>), [`layout.tsx:63-85`](<local-path>).

Composer supports no-key play, while the global first-run wizard still asks authenticated users for an Anthropic key. A new user can be blocked or misled before the first turn. Consolidate the wizards into one provider-aware activation path and defer authentication until save/share if that is the intended product model.

### P1-02 — Authoritative adjudication may be choice-blind

Evidence: [`wargame_master.py:224-278`](<local-path>), [`adjudication.py:25-61`](<local-path>), [`wargame_mechanics.py:145-235`](<local-path>).

The deterministic binding appears seeded from session/turn and prior-state mechanics rather than the player’s normalized action. The LLM can narrate different effects while authoritative readiness/score outcomes remain equivalent. Bind adjudication to normalized action inputs and add paired tests proving that materially different choices can produce different outcomes.

### P1-03 — The main map does not deliver the tactical-map promise

Evidence: [`WargameMapPanel.tsx:42-48`](<local-path>), [`TacticalMap.tsx:565-736`](<local-path>), [`wargame.ts:143-145`](<local-path>).

The wargame panel supplies highlights, while force, supply, and air-defense layers depend on structured data that the wargame scene does not provide. The visible experience is therefore mostly circles and prose despite positioning the product around operational visualization. Make structured operational map state part of the Scene contract and render it in the core turn loop.

### P1-04 — Landing copy lacks a visible fictional-simulation boundary

Evidence: [`page.tsx:53-86`](<local-path>), [`CLAUDE.md:104`](<local-path>).

The landing page uses “live crisis,” references a real missile incident, and leads with “Start a war” without clearly saying that the product is fictionalized simulation rather than forecasting or operational advice. Add a visible simulation disclaimer and label real-world triggers as historical/inspired scenarios.

### P1-05 — Marketing root is wrapped in internal-app chrome

Evidence: [`LayoutShell.tsx:11`](<local-path>), [`GlobalSidebar.tsx:254`](<local-path>).

The public root inherits the full sidebar, legacy War Room route, and static “UPLINK SECURE” status. The first impression feels like an unfinished internal cockpit rather than a focused product entry point. Use a dedicated landing layout or hide app/legacy chrome on `/`.

### P1-06 — Zoom is actively restricted

Evidence: [`layout.tsx:56-60`](<local-path>).

`maximumScale: 1` prevents browser zoom, which is especially harmful in a dense tactical interface. Remove `maximumScale`, or allow a value of at least 5.

### P1-07 — Blocking overlays are not reliable modal dialogs

Evidence: [`WargameMotionOverlay.tsx:34-48`](<local-path>), [`NuclearReleaseGate.tsx:26-64`](<local-path>), [`TutorialOverlay.tsx:208-282`](<local-path>).

The overlays do not consistently provide `aria-modal`, initial focus, focus trapping, focus restoration, background inertness, or Escape behavior. The nuclear gate is exposed as an alert dialog while focus can still escape to the background. Create one shared dialog primitive and use it for all blocking overlays.

### P1-08 — Every active wargame polls hidden OSINT data

Evidence: [`WargameMapPanel.tsx:43`](<local-path>), [`TacticalMap.tsx:193`](<local-path>), [`useOsintEvents.ts:25-40`](<local-path>), [`TacticalMap.tsx:755`](<local-path>).

Wargame mode passes an empty event list but the map still fetches up to 500 OSINT rows initially and every 30 seconds, then creates markers even when OSINT controls are hidden. Disable the hook and marker layer in wargame mode; load it only when requested and filter by viewport/source.

### P1-09 — Synchronous enrichment can block the FastAPI event loop

Evidence: [`main.py:149`](<local-path>), [`enrichment_scheduler.py:191`](<local-path>), [`enrichment_scheduler.py:237`](<local-path>).

An async task calls synchronous `run_refresh()` directly, and the refresh performs sequential external/database work. When enabled, unrelated API and WebSocket requests can stall. Run it in a dedicated worker or bounded `asyncio.to_thread` path with fresh sessions and adapter timeouts.

### P1-10 — Production Redis/RQ jobs are not deployable

Evidence: [`backend/Dockerfile:7-12`](<local-path>), [`backend/pyproject.toml:31-38`](<local-path>), [`docker-compose.prod.yml:30-56`](<local-path>), [`job_queue.py:48-83`](<local-path>).

The Compose backend builds the development image, while `redis` and `rq` are only in the prod extra. The queue code catches import/setup failures and silently falls back to in-process work. There is also no RQ worker service. Build the production extra, add a worker process, and fail loudly or alert when the configured queue is unavailable.

### P1-11 — Redis failure is not handled as a deliberate availability state

Evidence: [`rate_limit.py:64-72`](<local-path>), [`main.py:258`](<local-path>), [`health.py:116-145`](<local-path>).

Redis `incr`/`expire` failures can propagate through the rate-limit middleware, while readiness does not check Redis. Decide whether Redis is mandatory: if it is, check it in readiness and fail closed; otherwise implement a bounded, observable fallback policy.

### P1-12 — Generated media and telemetry are container-local

Evidence: [`image_gen.py:33-35`](<local-path>), [`video_gen.py:41`](<local-path>), [`object_storage.py:16-107`](<local-path>), [`wargame_telemetry.py:18-143`](<local-path>).

Media/status and telemetry are written locally; object storage is optional/best effort, and production Compose does not configure it. Redeploys or multiple instances can lose generated assets and split telemetry. Require object storage when media is enabled and persist job state/telemetry in shared services.

### P1-13 — Main-to-production deploy has no post-deploy gate or rollback

Evidence: [`.github/workflows/deploy.yml:3-13`](<local-path>), [`fly.toml:30-35`](<local-path>).

Every push to `main` deploys directly. The workflow does not poll readiness, run critical-path smoke checks, or verify/rollback the release. Add staging/approval or progressive deployment, readiness polling, smoke checks, and rollback; pin the Fly action rather than `@master`.

### P1-14 — Landing and launch positioning target too many personas

Evidence: [`page.tsx:53-76`](<local-path>), [`LANDING_PAGE_COPY.md:6-28`](<local-path>), [`USER_GUIDE.md:3-36`](<local-path>).

The product speaks simultaneously to entertainment players, defense analysts, strategists, and policymakers, including “predict outcomes” language. Choose one launch persona and one job-to-be-done, then align landing, metadata, README, user guide, and legacy copy.

### P1-15 — Responsive hero sizing is inverted

Evidence: [`page.tsx:64`](<local-path>), [`tailwind.config.ts:67`](<local-path>).

The landing hero is 96px at the base breakpoint but 56px at `md`, making mobile typography larger than desktop. This can cause wrapping and push primary actions below the fold. Use a smaller mobile base and scale upward at larger breakpoints.

## P2 — important correctness, accessibility, performance, and polish

### P2-01 — Highlight controls are inert

Evidence: [`WargameShell.tsx:386-397`](<local-path>).

Map-highlight buttons look interactive but do not focus or center the corresponding map location. Wire them to map focus/detail or render them as noninteractive labels.

### P2-02 — Map facts lack a nonvisual equivalent

Evidence: [`WargameShell.tsx:361-401`](<local-path>), [`TacticalMap.tsx:600-625`](<local-path>), [`TheaterDiagram.tsx:32-101`](<local-path>).

Leaflet markers rely on hover tooltips and the SVG is generically labelled. Provide a textual list/table of map facts and ensure each highlight has a keyboard-accessible detail path.

### P2-03 — Mobile drawer state and focus are incomplete

Evidence: [`GlobalSidebar.tsx:279-314`](<local-path>), [`GlobalSidebar.tsx:378-399`](<local-path>).

The menu trigger lacks `aria-expanded`/`aria-controls`; the closed drawer remains in the DOM and may remain keyboard-focusable; Escape does not restore focus. Add disclosure state, inert/hidden behavior, focus trapping, and focus restoration.

### P2-04 — Replay controls are not keyboard-complete

Evidence: [`TimelineScrubber.tsx:23-55`](<local-path>).

Icon-only playback controls lack accessible names, and the timeline is a clickable `div` without role, focus, or keyboard scrubbing. Use labelled buttons and an accessible range-slider interaction.

### P2-05 — Scenario textarea has no accessible name

Evidence: [`WargameHub.tsx:310-323`](<local-path>).

The textarea relies on placeholder text. Add a visible label or equivalent programmatic name.

### P2-06 — Shared API errors are visual-only

Evidence: [`ApiErrorBanner.tsx:25-55`](<local-path>).

`ApiErrorBanner` has no `role="alert"` or live region, so dynamic failures are not announced. Add an appropriate live region and move focus when an error blocks a form.

### P2-07 — Reduced-motion support misses JavaScript motion and sound

Evidence: [`TacticalMap.tsx:621-627`](<local-path>), [`wargame-sounds.ts:5-19`](<local-path>).

CSS reductions do not disable Leaflet `flyTo`/`flyToBounds` or nonessential sound. Use instant camera changes and a reduced-motion/audio preference branch.

### P2-08 — Tutorial overlay recalculates layout on every scroll/resize

Evidence: [`TutorialOverlay.tsx:135-153`](<local-path>), [`TutorialOverlay.tsx:198-224`](<local-path>).

The highlight measures on captured scroll/resize events while transitioning `top`, `left`, `width`, and `height`, forcing layout work. Animate a transform proxy or disable transitions during scrolling.

### P2-09 — Loading progress repeatedly animates layout width

Evidence: [`MissionLoadingScreen.tsx:63-83`](<local-path>), [`MissionLoadingScreen.tsx:175-180`](<local-path>).

Progress updates every 80ms while retargeting a width transition. Use a transform-based inner bar to avoid repeated layout invalidation.

### P2-10 — Motion exit timings are inconsistent

Evidence: [`useWargameMotion.ts:37-75`](<local-path>), [`WargameMotionOverlay.tsx:29-46`](<local-path>), [`globals.css:416-437`](<local-path>).

The presence hook unmounts at 280ms while the panel exit transition lasts 320ms, cutting off the final portion. Define one shared duration token.

### P2-11 — Continuous force movement has no reduced-motion rule

Evidence: [`globals.css:264-276`](<local-path>), [`TacticalMap.tsx:806-877`](<local-path>).

The infinite dash animation is absent from reduced-motion overrides. Disable it and provide a static directional cue.

### P2-12 — Toasts disappear without an exit phase

Evidence: [`ToastCenter.tsx:42-55`](<local-path>), [`useToasts.tsx:58-90`](<local-path>).

Toasts are removed immediately on timeout/dismiss despite having enter animation. Add an interruptible exit state before removal.

### P2-13 — OSINT table grows without deduplication or retention

Evidence: [`osint.py:23`](<local-path>), [`20260623_0001_osint_events.py:23`](<local-path>), [`enrichment_scheduler.py:352`](<local-path>).

Refreshes insert rows indefinitely, the query sorts/limits the whole table, and the migration adds no supporting ordering index. Upsert on a stable external event key, add retention/indexing, and return a narrow map DTO instead of raw payloads.

### P2-14 — Legacy WebSocket history grows unbounded and is repeatedly rescanned

Evidence: [`useWebSocket.ts:15-57`](<local-path>), [`useSimulation.ts:19`](<local-path>), [`useSimulationStream.tsx:101`](<local-path>).

Long simulations accumulate all messages with array copying and rescan the full history on each update, producing unbounded memory use and O(n²)-like processing. Consume messages incrementally and retain a bounded transcript.

### P2-15 — Leaflet layers are fully rebuilt on updates

Evidence: [`TacticalMap.tsx:494-517`](<local-path>), [`TacticalMap.tsx:637`](<local-path>).

Event and API layers remove/recreate all markers and polylines on changes. Maintain keyed registries and diff changes; cluster or use Canvas for large sets.

### P2-16 — Wargame turns perform avoidable N+1/full-history work

Evidence: [`wargame_context.py:56-96`](<local-path>), [`forces.py:48`](<local-path>), [`wargame_prompt_builder.py:88`](<local-path>), [`wargame_master.py:410`](<local-path>).

Each turn performs repeated force counts/queries and loads more history/scenes than the prompt uses. Batch static data, query only the recent window, and maintain incremental summaries.

### P2-17 — User session history is unpaginated

Evidence: [`wargame.py:392-409`](<local-path>).

`/api/wargame/sessions` loads every session and latest-turn data for a user. Add cursor pagination, a bounded page size, summary projection, and a `(user_id, updated_at DESC)` index.

### P2-18 — Rate limiting falls back to process-local state

Evidence: [`rate_limit.py:64-72`](<local-path>), [`config.py:105`](<local-path>).

With multiple workers/instances and no shared Redis, each process grants a full quota. Require a shared limiter in production or explicitly scope the fallback to single-process development.

### P2-19 — Readiness soft-passes migration-check exceptions and performs synchronous provider work

Evidence: [`health.py:45-85`](<local-path>), [`health.py:145`](<local-path>), [`settings.py:90-155`](<local-path>).

Migration-check exceptions are treated as current, while readiness synchronously performs external provider reachability. This can produce false-ready instances or slow health checks. Fail closed on migration errors in production and use cached/asynchronous dependency status.

### P2-20 — Realtime fan-out is process-local

Evidence: [`alert_broadcaster.py:8-26`](<local-path>), [`annotation_ws.py:66-86`](<local-path>), [`docker-compose.prod.yml:56`](<local-path>).

Connections live in Python memory, so broadcasts do not cross Uvicorn workers or Fly instances. Use Redis Pub/Sub or a managed realtime broker and test cross-process delivery.

### P2-21 — Production dependency installation is not reproducible

Evidence: [`backend/Dockerfile:7-8`](<local-path>), [`Dockerfile.prod:11-12`](<local-path>), [`frontend/Dockerfile:5-6`](<local-path>), [`.github/workflows/ci.yml:45`](<local-path>).

Lockfiles exist, but installs use broad dependency ranges, `uv pip install` without a frozen lock, and frontend `npm install` rather than `npm ci`. Enforce locked installs and lockfile drift checks.

### P2-22 — CI does not exercise the production frontend/runtime path

Evidence: [`.github/workflows/ci.yml:117-155`](<local-path>), [`playwright.config.ts:17-18`](<local-path>), [`scripts/docker-smoke.sh:29-34`](<local-path>).

CI runs lint/typecheck/Jest, Playwright uses the dev server, and Docker smoke targets development Compose. Add a production build/image check and E2E against `next start` and production Compose.

### P2-23 — Design-token audit fails on TutorialOverlay shadows

Evidence: [`TutorialOverlay.tsx:184-228`](<local-path>).

`node frontend/scripts/audit-design.mjs` reports three shadow-class violations: `shadow-lg`, a full-screen shadow mask, and `shadow-xl`. Replace them with approved tokens or explicitly update the audit contract for intentional focus treatment.

### P2-24 — Landing API mapping drops content from healthy responses

Evidence: [`page.tsx:15-25`](<local-path>), [`page.tsx:41`](<local-path>), [`WargameHub.tsx:38`](<local-path>).

The landing mapper drops `briefing` and does not derive scenario hooks, while fallback data includes hooks. Healthy API responses can therefore render less informative cards than fallback responses. Centralize the mapper.

### P2-25 — Brand assets and typography are inconsistent

Evidence: [`icon.svg:1`](<local-path>), [`globals.css:10-19`](<local-path>), [`ScenarioPresets.tsx:76`](<local-path>), [`DESIGN.md:287`](<local-path>).

The favicon/OG mark uses a different navy/blue direction than the active near-black/orange/lilac surface. Documentation names Universal Sans/Geist Mono, CSS uses Inter/JetBrains, and scenario titles request unregistered Orbitron. Choose one actual font and canonical mark, then reuse them everywhere.

### P2-26 — Landing visual language is noisy and CTA hierarchy is crowded

Evidence: [`ScenarioPresets.tsx:44-104`](<local-path>), [`page.tsx:69-106`](<local-path>).

Gradients, corner brackets, glow lines, pulsing dots, multiple semantic colors, hero CTAs, scenario actions, nav cards, sidebar, and legacy footer compete for attention. Keep one primary landing action, demote secondary navigation, reserve status colors for gameplay, and add one real tactical product visual.

### P2-27 — Variable-cost play has no implemented conversion path

Evidence: [`UNIT_COST_MODEL.md:22-44`](<local-path>), [`WargameRecap.tsx:173-180`](<local-path>).

The repository models roughly $1.39 for a typical 12-turn game and optional costly media, but no pricing, billing, checkout, subscription, or credit path is implemented. Define a paid unit and instrument cost from first turn through AAR before scaling usage.

### P2-28 — CI fails on an ignored duplicate artifact

Evidence: [`scripts/check-duplicate-files.sh`](<local-path>), ignored file [`backend/app/services/red_cell 2.py`](<local-path>).

Running `bash scripts/check-duplicate-files.sh` reports one duplicate file and exits with failure. The artifact is ignored but still detected by the CI check. Remove the artifact from the checkout and make the duplicate check ignore only intentional fixtures, if any.

## P3 — maintenance and consistency

### P3-01 — Documentation has version/status drift

Evidence: [`AGENTS.md:17`](<local-path>), [`CONVENTIONS.md:13`](<local-path>), [`frontend/package.json:25`](<local-path>), [`HANDOFF.md:9-13`](<local-path>), [`STATUS.md:319-320`](<local-path>).

Instructions still describe Next.js 14, while the source uses Next.js 15.5.20. Handoff and status documents also describe different baselines and test counts. Make one dated status document authoritative and archive stale handoff text.

### P3-02 — Deprecated/time-noisy backend test paths need cleanup

Evidence: focused test output and the broader backend run.

The backend test run emits `datetime.utcnow()` deprecation warnings, a Starlette/httpx TestClient deprecation warning, SQLAlchemy transaction/foreign-key-cycle warnings, and test-cache permission warnings. Replace deprecated time APIs, align TestClient dependencies, resolve transaction cleanup warnings, and keep test artifacts in writable temp paths.

### P3-03 — Motion values are not tokenized

Evidence: [`design-tokens.ts:38-91`](<local-path>), [`useWargameMotion.ts:37-75`](<local-path>).

Durations and easings are repeated as raw values, which has already produced mismatched overlay exit timing. Add shared motion duration/easing tokens and a reduced-motion policy.

## Needs verification before promotion

These are plausible risks that require a live browser, production-container, or external-infrastructure check before being promoted to confirmed defects:

- Mission loading auto-advances after roughly 4.2 seconds while provider resolution may still be pending. Test p95 latency and disconnect/retry behavior with live providers: [`MissionLoadingScreen.tsx:63-83`](<local-path>), [`useWargame.ts:285-307`](<local-path>).
- SSE disconnect cleanup may leave worker-thread/provider work running: [`wargame.py:336-364`](<local-path>).
- Globe, satellite tracker, ticker, weather, and theater transition components may be unreachable or missing reduced-motion behavior; confirm active route usage before prioritizing: [`Globe.tsx:25-99`](<local-path>), [`SatelliteTracker.tsx:34-37`](<local-path>), [`IntelligenceTicker.tsx:18-45`](<local-path>).
- Exact behavior at 375px, 768px, and 1280px needs browser testing. Playwright currently targets Desktop Chrome only: [`playwright.config.ts:12-18`](<local-path>).
- Contrast and readability need visual testing; several labels are 7–10px: [`ForceReadout.tsx:51-61`](<local-path>), [`TheaterDiagram.tsx:85-105`](<local-path>).
- Confirm external Fly frontend, managed Redis, RQ worker, S3, log aggregation, monitoring, and metrics retention; the repository alone does not prove these are provisioned: [`DEPLOY.md`](<local-path>).
- Confirm whether the intentionally dark-only experience is the final public decision: [`ThemeProvider.tsx:11-18`](<local-path>).
- Research and monetization assumptions remain unvalidated; the research document has blank metrics and user sessions are still pending: [`USER_RESEARCH.md:12-27`](<local-path>).

## Verification performed locally

| Check | Result |
|---|---|
| Duplicate-file check | Failed: 1 ignored `red_cell 2.py` artifact detected. |
| Frontend design audit | Failed: 3 shadow-class violations in `TutorialOverlay.tsx`. |
| Metadata theme-color check | Passed. |
| Frontend Jest | Passed: 46 suites, 183 tests; emitted React `act(...)` warnings. |
| Frontend typecheck | Passed with `npx tsc --noEmit --incremental false`; normal incremental script was blocked by the read-only checkout’s `tsconfig.tsbuildinfo` path. |
| Backend focused security/config/schema tests | Passed: 55 tests. |
| Backend full suite | 612 passed, 45 failed, 1 skipped; many failures attempted writes under read-only repository paths, so this is not treated as 45 confirmed product defects. |
| Production Docker smoke | Not executed; requires a controlled Docker/infrastructure run. |

## Recommended repair order

1. Fix the frontend production image and add a production-container smoke test.
2. Make the CI duplicate check green and build/test the production frontend path.
3. Fix Redis/RQ deployment, shared realtime fan-out, media durability, and release/readiness gates.
4. Resolve onboarding/provider contradictions and validate choice-bound adjudication with paired tests.
5. Add the simulation disclaimer, simplify landing IA/CTA hierarchy, and align launch persona/copy.
6. Fix zoom, modal semantics, map alternatives, mobile focus behavior, and reduced-motion JavaScript paths.
7. Remove hidden OSINT polling and address turn/query performance before broadening usage.
8. Consolidate design/brand tokens, mapper logic, documentation, and lower-priority motion polish.
