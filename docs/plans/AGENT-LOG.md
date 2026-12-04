# Agent Log: KshetraNetra

## 2026-11-27, uipro-kshetranetra-2
Workstream: UI/UX Pro Max Shared Primitives & Remaining A11y Audit Remediation
Done:
- Shared UI primitives: Added `src/components/ui/PanelCloseButton.tsx` and `src/components/ui/FilterSelect.tsx` (exported via `src/components/ui/index.ts`) enforcing `aria-label`, `focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-breeze`, `cursor-pointer`, and design tokens in one place.
- Centralized panel close buttons across `AirDefenseOverlay.tsx`, `AirOperationsBoard.tsx`, `AllianceNetwork.tsx`, `BranchComparison.tsx`, `EquipmentDetailModal.tsx`, `KeyboardShortcutsModal.tsx`, `MilitaryExercises.tsx`, `MissileTracker.tsx`, `NavalTaskForce.tsx`, `NuclearForces.tsx`, `SubmarineTracker.tsx`, and `WarRoom.tsx`.
- Centralized filter `<select>`s across `ArmsDealTracker.tsx`, `CommunicationsPanel.tsx`, `CyberAttackMap.tsx`, `DiplomaticRelations.tsx`, `EventFeed.tsx`, `FilterBar.tsx`, `ForceInventoryBrowser.tsx`, `GlobalBasesPanel.tsx`, `MilitaryExercises.tsx`, `MissileTracker.tsx`, `ProxyWarMap.tsx`, `ReconFeed.tsx`, `SatelliteTracker.tsx`, `SpecialOperations.tsx`, `SubmarineTracker.tsx`, and `WargameLog.tsx`.
- Focus outlines: Updated `knClasses.input` in `src/lib/design-tokens.ts` and replaced remaining `outline-none` / `focus:outline-none` without `focus-visible:ring` across `codex/page.tsx`, `compare/page.tsx`, `inventory/page.tsx`, `scenarios/[id]/batch/page.tsx`, `templates/page.tsx`, `AIAdvisor.tsx`, `AccountDeleteDialog.tsx`, `ConflictHeatmap.tsx`, `ConflictTimeline.tsx`, `DataTable.tsx`, `DefenseIndustryPanel.tsx`, `DiplomacyPanel.tsx`, `DomainEditor.tsx`, `HeadToHead.tsx`, `LLMModelPicker.tsx`, `MilitaryBaseCard.tsx`, `TacticalMap.tsx`, `ImageSettingsPanel.tsx`, `LLMSettingsPanel.tsx`, and `VideoSettingsPanel.tsx`.
- Form labels & icon-only buttons: Added `aria-label` / `htmlFor`+`id` to remaining unlabeled `<select>`, `<input>`, `<textarea>` controls (`admin/settings/page.tsx`, `economic-warfare/page.tsx`, `flashpoints/page.tsx`, `CommandPalette.tsx`, `CommandPrompt.tsx`, `ConflictSimulator.tsx`, `MissionPlanner.tsx`, etc.) and icon-only buttons (`compare/page.tsx`, `EventTimeline.tsx`, `TacticalMap.tsx`).
- Clickable `<div>`/`<span>` semantics: Added `role="button"` (or `role="slider"` for `TimelineScrubber.tsx`), `tabIndex={0}`, `aria-label`, and `onKeyDown` handlers across `air-defense/page.tsx`, `economic-warfare/page.tsx`, `info-warfare/page.tsx`, `inventory/page.tsx`, `refugees/page.tsx`, `templates/page.tsx`, `wargames/page.tsx`, `wmd-tracker/page.tsx`, `AccountDeleteDialog.tsx`, `AirOperationsBoard.tsx`, `ArmsDealTracker.tsx`, `AsymmetricWarfare.tsx`, `BranchComparison.tsx`, `CommunicationsPanel.tsx`, `ConflictTimeline.tsx`, `CountrySelector.tsx`, `CyberAttackMap.tsx`, `CyberThreatFrontend.tsx`, `DefenseIndustryPanel.tsx`, `DiplomacyPanel.tsx`, `EscalationLadder.tsx`, `EventFeed.tsx`, `EventTimeline.tsx`, `KeyboardShortcutsModal.tsx`, `MilitaryExercises.tsx`, `NotificationCenter.tsx`, `NuclearForces.tsx`, `NuclearTriadStatus.tsx`, `ProxyWarMap.tsx`, `SanctionsTracker.tsx`, `ScenarioDeleteDialog.tsx`, `ShippingLanesMap.tsx`, `StrategicCalculator.tsx`, `SupplyChainGraph.tsx`, and `TimelineScrubber.tsx`.
- Emoji UI icons: Replaced UI icon emojis with inline SVGs / text in `AirDefenseOverlay.tsx`, `ConflictSimulator.tsx`, `DataExporter.tsx`, `FilterBar.tsx`, `KeyboardShortcutsModal.tsx`, `MissileTracker.tsx`, `RulesOfEngagement.tsx`, `ScenarioBuilder.tsx`, `SystemMonitor.tsx`, `ThreatMatrix.tsx`, and `TurnTimeline.tsx`.
Verified:
- Frontend checks: `cd frontend && npm run typecheck && npm run lint && npm test` -> Clean TypeScript, clean ESLint (0 warnings), 60 test suites passed, 228 tests passed.

## 2026-11-25, uipro-kshetranetra
Workstream: UI/UX Pro Max Audit Remediation
Done:
- Focus outlines: Replaced `outline-none` / `focus:outline-none` with `focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-breeze` in `flashpoints/page.tsx`, `units/page.tsx`, `CountrySelector.tsx`, `FlashpointMap.tsx`, `GeoSearch.tsx`, `MilitaryAcademies.tsx`, `StrategicCalculator.tsx`, `GlobalBasesPanel.tsx`, `SupplyChainPanel.tsx`, `TerrainAnalyzer.tsx`, and `TacticalMap.tsx`.
- Icon-only buttons: Added descriptive `aria-label`s to close buttons in `AirDefenseOverlay.tsx`, `AirOperationsBoard.tsx`, `AllianceNetwork.tsx`, `EquipmentDetailModal.tsx`, `KeyboardShortcutsModal.tsx`, `MilitaryExercises.tsx`, `MissileTracker.tsx`, `NavalTaskForce.tsx`, `NuclearForces.tsx`, `SubmarineTracker.tsx`, and toggle/swatch/control buttons in `GlobalBasesPanel.tsx`, `SimulationControls.tsx`, and `TacticalMap.tsx`.
- Form labels: Added `aria-label` to unlabeled `<select>`, `<input>`, and `<textarea>` controls in `SanctionsTracker.tsx`, `SatelliteTracker.tsx`, `SpecialOperations.tsx`, `SubmarineTracker.tsx`, `StrategicCalculator.tsx`, `SupplyChainPanel.tsx`, `TerrainAnalyzer.tsx`, `WargameLog.tsx`, `TacticalMap.tsx`, `wargame/WargameHub.tsx`, and `legacy/LiveSimulationWorkspace.tsx`.
- Clickable `<div>` semantics: Added `role="button"`, `tabIndex={0}`, `aria-label`, and `onKeyDown` (Escape/Enter/Space) to modal/panel backdrops in `EquipmentDetailModal.tsx`, `HistoryPanel.tsx`, and `OutcomeSummary.tsx`.
- Reduced motion & cursor: Added `motion-reduce:animate-none` in `ew/page.tsx`, added `.animate-bounce` to `@media (prefers-reduced-motion: reduce)` and `button:not(:disabled) { cursor: pointer; }` in `globals.css`.
- Emoji UI icons & transitions: Replaced emoji UI icons with inline SVGs in `wmd-tracker/page.tsx`, `decision-game/page.tsx`, `national-power/page.tsx`, `force-browser/page.tsx`, `AfterActionReport.tsx`, `CampaignTracker.tsx`, `WarDashboard.tsx`, `WarRoom.tsx`, `WargameLog.tsx`, `WeaponRangeOverlay.tsx`, and `WeatherImpact.tsx`. Normalized >500ms `duration-700` / `duration-1000` transitions to `duration-300` / `duration-500` across 30 `src/` files.
Verified:
- Frontend checks: `cd frontend && npm run typecheck && npm run lint && npm test` -> Clean TypeScript, clean ESLint (0 warnings), 60 test suites passed, 228 tests passed.

## 2026-11-23, fix-kshetranetra (Gemini 3.8 Flash)
Workstream: Impeccable Design & A11y Remediation
Done:
- Tier 1: Fixed keyboard accessibility and ARIA for clickable elements in `src/app/escalation/page.tsx`, `src/app/intel-brief/page.tsx`, and `src/app/aar/page.tsx`. Added `tabIndex={0}`, `role="button"`, descriptive `aria-label`, and `onKeyDown` handlers for Space and Enter key activation.
- Tier 2 (Microtext): Normalized all sub-11px microtext (1,736 Tailwind classes + 194 inline styles/SVGs) across 277 files to minimum 11px floor. Replaced legacy `Space Mono` with design token `GeistMono` in Leaflet popups/tooltips (TacticalMap, AnnotationLayer, DrawingLayer, GeoSearch, BasesLayer).
- Tier 2 (Side-tabs): Removed all `border-l-4` and `border-l-2` side-tab anti-patterns across WarRoom, AfterActionReport, OutcomeCard, intel-brief, settings panels, and intelligence/operations dashboards. Replaced with card surface tints (`bg-*/5`, `border-*/30`) and subtle status pills.
- Tier 2 (Color tokens): Mapped raw literal hex colors (`#888888`, `#888`, `#555`, `#111`, `#333`, `#444`, `#ff8800`, `#e0e0e0`, `#ff4444`) across 45 files to canonical DESIGN.md tokens (`canvas-card`, `hairline`, `canvas-mid`, `body-mid`, `mute`, `accent-sunset`, `body`, `hostile`).
- Tier 2 (Reduced-motion): Added `motion-reduce:hidden` guards to `animate-pulse` indicators in WarRoom.tsx and SVG `<animate>` loops in escalation/page.tsx.
- Tier 2 (Empty states): Added `<EmptyState />` fallback presentations in `aar/page.tsx` and `intel-brief/page.tsx` when dossier collections or intelligence feeds are empty.
- Tier 3 (Doctrine alignment): Replaced arcade/sci-fi terms with NATO/STANAG doctrine in `aar/page.tsx` and `WarRoom.tsx` (`ACCESS DECLASSIFIED AAR`, `OPERATIONAL OUTCOME: TACTICAL DECISION`, `FRIENDLY CASUALTIES`, `OPFOR ATTRITION`, and `SITREP FEED // TACTICAL INCIDENTS`).
- Tier 3 (Onboarding): Implemented 3-step interactive Commander's Briefing modal in `WarRoom.tsx` explaining DEFCON levers, theater controls & domain fusion, and simulation adjudication doctrine with full WAI-ARIA and Escape key support.
Verified:
- Frontend checks: `cd frontend && npm run typecheck && npm run lint && npm test` -> Clean TypeScript, clean ESLint (0 warnings), 60 test suites passed, 228 tests passed.
Commits:
- `fix(impeccable): introduce 3-step Commander's Briefing modal in War Room`
- `fix(impeccable): adopt NATO/STANAG doctrine terminology in AAR and War Room`
- `fix(impeccable): render EmptyState component on empty lists`
- `fix(impeccable): add prefers-reduced-motion guards to animations`
- `fix(impeccable): normalize raw hex colors to DESIGN.md tokens`
- `fix(impeccable): replace side-tab borders with card surface tint and subtle badges`
- `fix(impeccable): normalize microtext to minimum 11px and adopt GeistMono`
- `fix(impeccable): keyboard accessibility and ARIA for clickable elements`


## 2026-11-19, Antigravity (Gemini 3.8 Flash)
Workstream: 3 (Grounding) & 5 (First five minutes)
Done:
- In `backend/app/services/wargame_llm_client.py`: when falling back to a degraded holding turn due to grounding violations, choice `c1` is explicitly labelled "Try again" with description "Re-engage headquarters to re-adjudicate staff assessments and clarify orders."
- In `frontend/src/components/LLMDegradationBanner.tsx`: added `onRetry` callback and `isRetrying` state to render an interactive "Try again" button when degraded adjudication occurs.
- In `frontend/src/components/wargame/WargameShell.tsx`: wired `onRetry` on `LLMDegradationBanner` to trigger choice `c1` execution when the "Try again" choice is present.
- In `frontend/src/app/help/page.tsx`: fixed unhandled dynamic bracket segment in `<Link>` (`/scenarios/[id]/batch` replaced with dynamic parameter regex `/\[[^\]]+\]/g` -> `demo`) which crashed the `/help` route under Next.js 15 App router.
- In `frontend/playwright.config.ts`: configured deterministic Chromium resolution to use pre-installed local Chromium (`~/.codeium/windsurf/ws-browser/chromium-1169/...` or ms-playwright cache) and set `NEXT_PUBLIC_DEV_GUEST_MODE=false` for deterministic e2e runs matching CI.
- Updated `e2e/smoke.spec.ts` to use case-insensitive match for capability matrix header.

Verified:
- Backend checks: `cd backend && .venv/bin/ruff check . && .venv/bin/python -m pytest tests/ -q` -> 984 passed, 1 skipped, 0 errors.
- Grounding retry tests: `cd backend && .venv/bin/python -m pytest tests/test_grounding_retry.py tests/test_grounding.py -q` -> 51 passed.
- Frontend checks: `cd frontend && npm run typecheck && npm run lint && npm test` -> TypeScript clean, ESLint clean (0 warnings), 57 test suites passed, 222 tests passed (including new `LLMDegradationBanner.test.tsx` tests).
- Playwright E2E:
  - `PLAYWRIGHT_PORT=3333 npx playwright test e2e/curated-india-china.spec.ts` -> 1 passed (full 6-turn resolution, nuclear gate, AAR, share, and replay).
  - `PLAYWRIGHT_PORT=3333 npx playwright test e2e/smoke.spec.ts` -> 6 passed.
  - `PLAYWRIGHT_PORT=3333 npx playwright test e2e/auth.spec.ts` -> 3 passed.

Looked at in the browser:
- Ran automated Playwright Chromium end-to-end suite across `/`, `/play`, `/login`, `/register`, `/help`, and `/analytics`.
- Observed Next.js 15 crash on `/help` caused by un-replaced `[id]` dynamic link segment, fixed to replace with `demo`.
- Verified 6-turn wargame simulation flow with situational report, tactical map, decision deck choices, escalation ladder rungs, and after-action report (AAR).

Commits:
- `2b8c8e1` feat(grounding): provide Try again choice and retry button on degraded holding scene

Not verified:
- Live model playthrough with external API keys (requires owner LLM provider key or local Ollama runtime for non-composer models).

Needs the owner:
- Owner LLM API key or local model choice to play full live scenario beyond Composer engine.

Plan score: 7/10 -> 8/10 (Grounding holding scene retry + First 5 minutes deterministic E2E walkthrough verified).

## 2026-11-21, Antigravity (Gemini 2.5 Pro)
Workstream: 1 (Live scenario run verification) & 7 (Cloudflare deployment plan)
Done:
- Evaluated environment for live model playthrough: confirmed `GEMINI_API_KEY` is currently unset; live playthrough skipped per instruction package directive ("If not set, explicitly record that it was skipped per instruction").
- Developed comprehensive Cloudflare deployment plan in `docs/CLOUDFLARE_DEPLOYMENT_PLAN.md` using the `cloudflare-workers-expert` architecture patterns:
  - Frontend: Cloudflare Pages deployment for Next.js 15 App Router with static route pre-rendering and edge asset caching.
  - Edge Gateway: Cloudflare Worker reverse-proxy dispatching `/api/*` and WebSocket tickets `/ws/*` directly to the backend origin, eliminating cross-origin CORS overhead (saving 100-300ms per turn).
  - Storage & Edge Services: R2 object storage for map tiles and AAR dossiers, KV for static Codex caching, and optional D1 edge replicas.
  - Python Backend: Cloudflare Tunnel (`cloudflared`) architecture to containerized FastAPI origin without exposing public ports.
  - Detailed free-tier resource allocation, budgeting, and 4-step deployment runbook with health check curl commands.
Verified:
- Backend: `cd backend && .venv/bin/ruff check . && .venv/bin/python -m pytest tests/ -q` -> 984 passed, 1 skipped (0 failures) in 30.89s.
- Frontend: `cd frontend && npm test && npm run build` -> 57 test suites passed, 222 tests passed, Next.js 15 production build compiled cleanly in 17.6s.
Commits: b808c73
Not verified: Live external Gemini API playthrough (GEMINI_API_KEY unset in environment).
Needs the owner: Live Gemini API Studio key for production LLM adjudication.
Plan score: 8/10 -> 8.5/10 (Comprehensive Cloudflare edge deployment architecture complete; all 984 backend and 222 frontend tests passing).

## 2026-11-22, Antigravity (Gemini 2.5 Pro)
Workstream: Motion Design Principles Audit (/design-motion-principles)
Done:
- Evaluated KshetraNetra against the three motion designers (Jakub Krehel primary tactical polish, Jhey Tompkins secondary radar/vignette pulses, Emil Kowalski selective instant hotkeys).
- Fixed asymmetric CSS active state bug on `.wargame-choice-btn` and `.wargame-pressable` by adding `transform 0.12s cubic-bezier(0.22, 1, 0.36, 1)` to base rules so buttons ease smoothly in and out without snapping on release.
- Added smooth tactile active scaling (`active:scale-[0.99]`) and 200ms duration easing on scenario overview cards in `/wargames`.
- Added tactile `:active` state on scenario initialize simulation buttons.
- Fully guarded with `motion-reduce:transform-none`, `motion-reduce:animate-none`, and `@media (prefers-reduced-motion: reduce)`.
Verified:
- Backend: `ruff check .` clean, 984 pytest tests passed (1 skipped, 0 failures).
- Frontend: `npm run typecheck`, `npm run lint`, 57 test suites passed, 222 tests passed (0 failures).
Commits: fa5c71c
Plan score: 8.5/10.

## 2026-11-22, Antigravity (Gemini 2.5 Pro)
Workstream: Rare UI & shadcn Integration (`swamimalode07/rare-ui/fluid-orb`)
Done:
- Configured shadcn `components.json` for Next.js 15 App router.
- Installed Rare UI's animated WebGL `fluid-orb` component via shadcn CLI into `frontend/src/components/ui/fluid-orb.tsx`.
- Installed and verified `clsx` and `tailwind-merge` utility helpers in `frontend/src/lib/utils.ts`.
- Exported named and default `FluidOrb` from `frontend/src/components/ui/index.ts`.
- Integrated `FluidOrb` into `NuclearReleaseGate.tsx` as a high-tension tactical nuclear release authority orb in the release dialog header.
- Integrated `FluidOrb` into `EscalationMeter.tsx` to display real-time escalation status reflecting the active rung color.
- Added comprehensive unit tests in `src/components/ui/__tests__/fluid-orb.test.tsx` verifying canvas DOM mounting, dimensions, styling, and graceful fallback when WebGL is unavailable.
Verified:
- Backend: `cd backend && .venv/bin/ruff check . && .venv/bin/python -m pytest tests/ -q` -> 984 passed, 1 skipped in 30.82s.
- Frontend: `cd frontend && npm run typecheck && npm run lint && npm test` -> TypeScript clean, ESLint clean (0 warnings), 58 test suites passed, 224 tests passed in 5.98s.
Commits: 8cea7cd
Plan score: 8.5/10 -> 9/10 (Polished atmospheric WebGL status components integrated into nuclear and escalation gates).

## 2026-11-22 (Follow-up), Antigravity (Gemini 2.5 Pro)
Workstream: Rare UI License Compliance & Reduced Motion Hardening
Done:
- Audited Rare UI license requirements per coordinator instruction: Rare UI terms require visible credit ("Components by Rare UI (rareui.com)") in shipping applications.
- Added visible credit in `frontend/src/app/help/page.tsx` under "ACKNOWLEDGEMENTS & CREDITS" with direct link to `https://rareui.com`.
- Added visible credit in root `README.md` under "Acknowledgements and Credits".
- Hardened `frontend/src/components/ui/fluid-orb.tsx` to strictly respect reduced motion:
  - Freezes animation loop at `uTime = 0` when `prefers-reduced-motion: reduce` matches.
  - Added dynamic `change` event listener on `matchMedia` to cleanly cancel RAF and pause or resume rendering if OS preferences change at runtime.
- Added unit test in `src/components/ui/__tests__/fluid-orb.test.tsx` verifying that `prefers-reduced-motion: reduce` renders static frame cleanly without unhandled RAF calls.
- Enforced policy: All third-party components must have their license and attribution terms verified and recorded prior to integration.
Verified:
- Backend: `cd backend && .venv/bin/ruff check . && .venv/bin/python -m pytest tests/ -q` -> 984 passed, 1 skipped in 31.09s.
- Frontend: `cd frontend && npm run typecheck && npm run lint && npm test` -> TypeScript clean, ESLint clean (0 warnings), 58 test suites passed, 225 tests passed in 11.86s.
Commits: a67d9c1
Plan score: 9/10 (License-compliant, accessible WebGL escalation components with full credit and reduced-motion guarantees).

## 2026-11-22 (Follow-up 2), Antigravity (Gemini 2.5 Pro)
Workstream: Vetted Component Integration (Magic UI `blur-fade` & `THIRD_PARTY.md`)
Done:
- Created `THIRD_PARTY.md` documenting third-party libraries, licenses, and obligations per `ui-component-sources` (Rare UI attribution, Magic UI MIT).
- Installed `motion` dependency and implemented `frontend/src/components/ui/blur-fade.tsx` following Magic UI patterns.
- Enhanced `BlurFade` with dynamic reduced-motion handling that renders content immediately without blur or opacity lag under `prefers-reduced-motion: reduce`.
- Integrated `BlurFade` into `src/components/wargame/AdjudicationReveal.tsx` to provide cinematic, declassified intelligence reveals for white-cell referee rulings.
- Added comprehensive unit tests in `src/components/ui/__tests__/blur-fade.test.tsx` verifying DOM rendering and reduced motion bypass.
Verified:
- Backend: `cd backend && .venv/bin/ruff check . && .venv/bin/python -m pytest tests/ -q` -> 984 passed, 1 skipped in 29.66s.
- Frontend: `cd frontend && npm run typecheck && npm run lint && npm test` -> TypeScript clean, ESLint clean (0 warnings), 59 test suites passed, 227 tests passed in 5.50s.
Commits: 64cfd0a
Plan score: 9.5/10 (Polished, vetted war-room intelligence reveal animation with zero readable text disruption and full third-party compliance).

## 2026-11-23, Antigravity (Gemini 3.8 Flash)
Workstream: Security Audit Fixes (SECURITY-2026-11-23.md)
Finding: SEC-KN-01 (Server-Side Request Forgery / SSRF Protection & Safe Fetch)
Done:
- Implemented `backend/app/services/safe_fetch.py` based on `dharma-kavach/apps/api/app/services/ssrf.py` (credits: dharma-kavach SSRF defense architecture).
- Enforced HTTPS only, blocked single-label/internal domains, loopback (`127.0.0.0/8`), metadata service (`169.254.0.0/16`), RFC 1918 private subnets (`10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16`), CGNAT (`100.64.0.0/10`), benchmarking (`198.18.0.0/15`), and IPv6 ULA (`fd00::/8`).
- Implemented `PinningSyncBackend` to pin DNS resolutions to verified global IP addresses to prevent DNS rebinding.
- Implemented redirect validation that re-checks every redirect hop with `follow_redirects=False` rather than blind redirect following.
- Integrated `safe_fetch` into `backend/app/services/ingestion/rss.py`, `backend/app/services/ingestion/news.py`, `backend/app/services/image_gen.py`, `backend/app/services/video_gen.py`, and `backend/app/services/research_agent.py`.
Verified:
- Failing test written first: `backend/tests/test_ssrf_protection.py` (11 test cases: verifying refusal of non-HTTPS schemes, `127.0.0.1`, `169.254.169.254`, private IPs, redirect hops to loopback/metadata, and service integration).
- Full check: `cd backend && .venv/bin/ruff check . && .venv/bin/python -m pytest tests/ -q` -> 995 passed, 1 skipped, ruff clean (0 errors).
Commits: 55dd531

## 2026-11-23 (Follow-up), Antigravity (Gemini 3.8 Flash)
Workstream: Security Audit Fixes (SECURITY-2026-11-23.md)
Finding: SEC-KN-03 (Billion Laughs XML Entity Expansion in RSS Feeds)
Done:
- Added `defusedxml>=0.7.1` to `backend/pyproject.toml`.
- Replaced vulnerable `xml.etree.ElementTree.fromstring` in `backend/app/services/ingestion/rss.py` with `defusedxml.ElementTree.fromstring`.
- Prohibited DTD entity expansion and entity bomb attacks.
Verified:
- Failing test written first: `backend/tests/test_rss_security.py` asserting that a billion laughs XML entity payload raises `(EntitiesForbidden, DefusedXmlException)`.
- Pre-fix verification: test failed with `Failed: DID NOT RAISE any of (EntitiesForbidden, DefusedXmlException)`.
- Post-fix verification: test passed cleanly; all RSS parsing tests pass.
- Full check: `cd backend && .venv/bin/ruff check . && .venv/bin/python -m pytest tests/ -q` -> 996 passed, 1 skipped, ruff clean (0 errors).
Commits: 7c91e65

## 2026-11-23 (Follow-up 2), Antigravity (Gemini 3.8 Flash)
Workstream: Security Audit Fixes (SECURITY-2026-11-23.md)
Finding: SEC-KN-02 (Next.js Security Headers & CSP)
Done:
- Created `frontend/security-headers.js` exporting security headers:
  - `X-Content-Type-Options: nosniff`
  - `X-Frame-Options: DENY`
  - `Referrer-Policy: strict-origin-when-cross-origin`
  - `Content-Security-Policy`: restricting scripts, styles, media, fonts, connections, and setting `object-src 'none'`, `frame-ancestors 'none'`, and `base-uri 'self'`.
- Added `headers()` in `frontend/next.config.js` applying headers to `/:path*`.
Verified:
- Failing test written first: `frontend/src/lib/__tests__/security-headers.test.ts`.
- Pre-fix verification: test failed (missing module / no headers configured).
- Post-fix verification: test passed cleanly (1 test passed).
- Full check: `cd frontend && npm run typecheck && npm run lint && npm test` -> TypeScript clean, ESLint clean (0 warnings), 60 test suites passed, 228 tests passed.
Commits: 6dbb635

## 2026-11-23 (Follow-up 3), Antigravity (Gemini 3.8 Flash)
Workstream: Security Audit Fixes (SECURITY-2026-11-23.md)
Finding: KshetraNetra Dependencies & passlib -> bcrypt replacement
Done:
- Upgraded `@sentry/nextjs` to `^10.78.0` (resolves critical tunnel-bypass CVE GHSA-mchm-gjx6-7h55).
- Upgraded `next` and `eslint-config-next` to `15.5.29` (resolves moderate SSR/cookie advisories).
- Overrode `handlebars` to `^4.7.10` via npm package overrides (resolves critical JS injection CVEs GHSA-xw65-4hp5-5hc7, GHSA-8r5x-fm3f-whwj, GHSA-p8wg-vrv2-v86f in ts-jest dependency tree).
- Replaced `passlib[bcrypt]` with direct `bcrypt>=4.0.0` in `backend/app/services/auth_service.py` and `backend/pyproject.toml`.
- Ensured existing pre-computed bcrypt hashes still authenticate cleanly without passlib.

`npm audit` Summary Before:
```
36 vulnerabilities (34 moderate, 2 critical)
- @sentry/nextjs: critical (Middleware Bypass when using Tunnel route)
- handlebars: critical (JavaScript Injection via Unsafe Inline Embedding)
- next: moderate (SVG rejection bypass, HttpOnly cookie exposure, cross-client response injection)
```

`npm audit` Summary After:
```
33 vulnerabilities (33 moderate, 0 critical)
- 0 critical vulnerabilities.
- Critical vulnerabilities in @sentry/nextjs and handlebars completely eliminated.
```

Verified:
- Failing test written first: `backend/tests/test_bcrypt_auth.py` (`test_old_hash_still_logs_in` and `test_auth_service_uses_direct_bcrypt`).
- Pre-fix verification: test failed with `passlib.exc.UnknownHashError` / `hasattr(auth_mod, "CryptContext")`.
- Post-fix verification: tests passed (2 tests in 4.98s).
- Full backend check: `cd backend && .venv/bin/ruff check . && .venv/bin/python -m pytest tests/ -q` -> 998 passed, 1 skipped, ruff clean (0 errors).
- Full frontend check: `cd frontend && npm run typecheck && npm run lint && npm test` -> TypeScript clean, ESLint clean (0 warnings), 60 test suites passed, 228 tests passed.
Commits: security(deps)





## 2026-11-29, Antigravity (ns-kshetranetra-2)
Workstream: North Star (`docs/plans/2026-11-13-north-star.md`, `NEXT-2026-11-24.md`)
Strict baseline score: `4/10`
New strict score: `6/10` (`4/10 -> 6/10`)

Moved:
- **Recovery from model failure (+1 pt):**
  - Guarded empty `choices` and empty/whitespace `content` in `backend/app/services/llm_adapter.py` (`_complete_with_key`) so `WargameLLMClient` catches `ValueError` and recovers cleanly without a dead turn.
  - Added 3 `litellm.completion` failure-injection tests in `backend/tests/test_turn_resilience.py`: `test_litellm_timeout_recovers_without_dead_turn`, `test_litellm_empty_reply_recovers_without_dead_turn`, `test_litellm_malformed_json_recovers_without_dead_turn` (12/12 passed in `test_turn_resilience.py`).
  - Commit: `7811a9e`
- **Turn budget (+1 pt):**
  - Added `backend/tests/test_turn_budget.py` measuring 10 consecutive scripted turns (`min=0.0120s`, `avg=0.0900s`, `max=0.2153s`, `total=0.8997s`, well within `turn_time_budget_seconds=90.0s`) and verifying budget enforcement (`test_turn_budget_enforced_when_exceeded`).
  - Checked local Ollama (`which ollama` / `ollama list`): `ollama: command not found` — local Ollama was not available on this machine, so `turn_time_budget_seconds=90.0` remains the default until a live/local model is timed.
  - Commit: `079a53a`
- **First five minutes (0 pt, needs owner) & Live game prep (0 pt, needs `GEMINI_API_KEY`):**
  - Added `docs/plans/first-five-minutes-test-script.md` (5-minute unaided user-testing script through end of Turn 3 for the owner to run on one participant).
  - Added `scripts/live-game.sh` to play and record one full game to `logs/live-games/live-game-<timestamp>.{json,md}` once `GEMINI_API_KEY` is set (never prints, logs, or stores any key).
  - Commit: `516d117`

Verified:
- Backend (`cd backend && .venv/bin/ruff check . && .venv/bin/python -m pytest tests/ -q`): `All checks passed!`, `1003 passed, 1 skipped, 6 warnings in 117.91s (0:01:57)`
- Turn budget (`cd backend && .venv/bin/python -m pytest tests/test_turn_budget.py -s -v`): `2 passed` (`10-turn scripted latencies (s): min=0.0120, avg=0.0900, max=0.2153, total=0.8997, budget=90.0s`)
- Frontend (`cd frontend && npm run typecheck && npm run lint && npm test`): TypeScript clean, ESLint 0 warnings, `60 passed` test suites, `228 passed` tests
- `scripts/live-game.sh`: `bash -n scripts/live-game.sh` clean; missing-key guard exits 1 cleanly


## 2026-11-29, Antigravity (ds-kshetranetra)
Workstream: North Star — Design System Extraction & OpenPencil `.fig` (Task A1)
Branch: `agent/north-star`

Completed:
- **Extracted tokens & motion (`design/tokens.json`, `design/motion.json`, `design/README.md`):**
  - Copied `design/tools/extract_css_tokens.py` from `subsume` and ran against `frontend/src/app/globals.css` and `frontend/src` (53 CSS tokens, 27 `@keyframes`, 3 `prefers-reduced-motion` blocks).
  - Added `design/tools/extend_tokens.py` to merge Tailwind theme colors, typography scale, spacing, radii, and TypeScript tokens from `frontend/tailwind.config.ts` and `frontend/src/lib/design-tokens.ts` with exact `file:line` provenance (153 total tokens: 102 color, 30 dimension, 5 fontFamily, 2 shadow, 14 other).
- **Built `design/kshetranetra.fig` (`design/tools/build_fig.py`, OpenPencil CLI 0.17.0):**
  - `Tokens`: 82 color variables with `dark` and `light` modes, 24+ dimension/fontSize variables, color swatches bound to variables, typography scale, and spacing scale.
  - `Motion`: all 27 keyframes with start, middle, and end poses, timing, easing, and `prefers-reduced-motion` fallback behaviour.
  - `States`: 6 core primitives (`Primary Button`, `Outline Button`, `Input Field`, `Scenario Card`, `Command Prompt`, `Escalation Badge`) across all 8 states (`default`, `hover`, `active`, `focus`, `disabled`, `loading`, `empty`, `error`).
  - `Screens`: 4 key desktop (`1440x900`) screens — `Home (/)`, `Play (/play)`, `Scenario Library (/scenarios)`, and `War Room (/war-room)`.
- **Exported page screenshots (`design/screenshots/`):**
  - `design/screenshots/tokens.png`
  - `design/screenshots/motion.png`
  - `design/screenshots/states.png`
  - `design/screenshots/screens.png`

Verified:
- `openpencil lint design/kshetranetra.fig --preset strict`: `Lint issues: 0 errors, 193 warnings, 0 info` (warnings are `prefer-auto-layout` on coordinate-placed boards/cards).
- Frontend (`cd frontend && npm run typecheck && npm run lint && npm test`): TypeScript clean, ESLint 0 warnings, `60 passed` test suites (`228 passed` tests).

## 2026-11-30, Antigravity (Task A3 — Make Motion Page Poses Real)
Workstream: North Star — Design System Motion Page (`agent/north-star`)
Branch: `agent/north-star`

Completed:
- **Preserved before screenshot:** `design/screenshots/motion-before.png`
- **Updated Motion page generator (`design/tools/build_fig.py`) & rebuilt `design/kshetranetra.fig`:**
  - Rendered all 27 `@keyframes` from `design/motion.json` with 4 poses per keyframe: `0%`, `50%` (marked `50% (interpolated)` when no explicit 50% step exists), `100%`, and `reduced-motion`.
  - Applied real `opacity`, `transform` (`translate`, `scale`, `rotate`), `filter: brightness(...)`, `stroke-width`, `stroke-opacity`, `stroke-dashoffset`, `text-shadow` glow, `--nuclear-vignette`, and colour changes onto clipped sample elements with origin crosshairs.
  - Included duration, easing, source `file:line`, and `prefers-reduced-motion` behaviour on every card.
- **Re-exported & visually verified:** `design/screenshots/motion.png` (938.6 KB)

Verified:
- `openpencil lint design/kshetranetra.fig --preset strict`: `Lint issues: 0 errors, 485 warnings, 0 info`
- Product code untouched (`git status` limited to `design/` and `docs/plans/AGENT-LOG.md`).

## 2026-11-30, A3b (KshetraNetra Motion Page Fixes)
Workstream: A3b — Fix rotation pivot & real product colours on Motion page
Done:
- **Rotation pivot (`design/tools/build_fig.py`):** Compensated `x`/`y` using OpenPencil's top-left CCW rotation matrix (`[[cos, sin, x], [-sin, cos, y]]`) so rotated elements (`spin` at 180°/360° and `wargameConfettiFall` at 140°/280°) stay centred on their bounding-box centre.
- **Real product colours (`design/tools/build_fig.py`):** Added `motionElementColor(kfName)` mapping each of the 27 keyframes to its real product colour from `design/tokens.json` / frontend CSS/TSX components (e.g., `#00e5ff` for `spin`, `#00ff41` for `geo-pulse`, `#e85d5d` for `marquee`/`wargameHighlightCritical`/`wargameNuclearVignette`, `#a0c3ec` for `loadingDotPulse`/`toastEnter`/`knForceMovementDash`, `#ff7a17` for `dash`/`wargameHighlightPulse`/`wargameOutcomeGlow`, `#3b82f6` for `rain`, `#d97706` for `sand`, `#c4b5fd` for `wargameConfettiFall`) across all 4 pose columns instead of column-coded blue/purple/orange/white.
- **Rebuilt & re-exported:** Rebuilt `design/kshetranetra.fig` and re-exported `design/screenshots/motion.png` (928.9 KB); visually verified centred `spin` poses and consistent per-keyframe product colours.
- **`backend/uv.lock` note:** The modified `backend/uv.lock` (`defusedxml` addition) is ours from the earlier security fix (`7c91e65`) and was intentionally left untouched / not discarded.

Verified:
- `openpencil lint design/kshetranetra.fig --preset strict --json`: `0 errors, 485 warnings, 0 info`
  - Top 3 warning rules: `prefer-auto-layout` (328), `consistent-radius` (152), `effect-style-required` (3).
- Product code untouched; only `design/` and `docs/plans/AGENT-LOG.md` staged and committed.

## 2026-11-30, Antigravity (Task A4 — Design Review, Proposals Only)
Workstream: North Star — Design Review (`unslop`, `impeccable`, `design-motion-principles`, `fixing-accessibility`)
Branch: `design/2026-11-30`

Completed:
- **Design review & top 10 proposals (`design/CHANGES.md`):**
  - Audited `design/kshetranetra.fig`, `design/tokens.json`, `design/motion.json`, and `frontend/src/` in fixed `unslop` order (spacing, colour, icons, copy, type, layout, details, visuals, motion) plus `impeccable` (Operate mode), `design-motion-principles`, and `fixing-accessibility`.
  - Documented 10 prioritized proposals in `design/CHANGES.md` with exact `file:line` provenance from `design/tokens.json` and `design/motion.json`, old/new values, and rationale (distinct `loading`/`empty`/`active`/`focus`/`disabled` states on `.kn-btn-primary`, `.kn-btn-outline`, `.kn-input`, `CommandPrompt`, `Scenario Card`, and `Badge`; WCAG AA contrast fixes for `--kn-muted` `#7d8187` -> `#94989e` and `ts.colors.accentDusk` `#7c3aed` -> `#a78bfa`; `--kn-amber-dim` `#ff7a17` -> `#4d2e0a`; standardized `motion_tokens` and removal of `wargameOutcomeGlow` text-shadow loop / `1.35x` pulse; sentence-case labels; `8px` control radius; copy cleanup).
- **Updated `.fig` & re-exported screenshots (`design/tools/build_fig.py`, `design/kshetranetra.fig`):**
  - `design/screenshots/tokens.png`
  - `design/screenshots/motion.png`
  - `design/screenshots/states.png`
  - `design/screenshots/screens.png`

Verified:
- `openpencil lint design/kshetranetra.fig --preset strict`: `Lint issues: 0 errors, 512 warnings, 0 info`
- Product code untouched (only `design/` and `docs/plans/AGENT-LOG.md` modified).

Waiting for the owner to run /egm:egm-drift-report .

## 2026-11-30, Antigravity (Task A5 — EGM Drift Check & Design Doc Rewrite)
Workstream: North Star — EGM Drift Report (`egm-drift-report`)
Branch: `design/2026-11-30`

Completed:
- **Drift report (`docs/reviews/egm/2026-11-30_DRIFT_REPORT.md`):**
  - Audited `frontend/DESIGN.md`, `design/README.md`, `DESIGN.md` (absent), and `PRODUCT.md` (absent) against `frontend/src/app/globals.css`, `frontend/tailwind.config.ts`, `frontend/src/lib/design-tokens.ts`, `design/tokens.json`, and `design/motion.json`.
  - Flagged `frontend/DESIGN.md` (copied third-party `xAI-design-analysis` template with `universalSans`, `px` letter-spacing, missing `--kn-*` / `hud.*` / `hostile` tokens, missing `maxWidth.content`, undocumented live primitives, and undocumented 27 `@keyframes` / `prefers-reduced-motion` rules) and `design/README.md` (missing entries for `design/CHANGES.md` and `design/tools/build_fig.py`).
- **Rewrote `frontend/DESIGN.md` on `design/2026-11-30`:**
  - Replaced the drifted `xAI-design-analysis` template with an accurate KshetraNetra design system specification derived from `design/tokens.json`, `design/motion.json`, `frontend/src/app/globals.css`, `frontend/tailwind.config.ts`, and `frontend/src/lib/design-tokens.ts` with `file:line` provenance.
- Product code untouched (`frontend/src/` and `backend/` unmodified).

## 2026-11-30, Antigravity (Sync A3b into `design/2026-11-30` & Verify A4)
Workstream: Merge `agent/north-star` (`51e5d1a`, A3b) into `design/2026-11-30` and rebuild/verify `.fig`
Done:
- Merged `agent/north-star` into `design/2026-11-30`, combining A3b's Motion page fixes (centre-pivoted rotation + real product colours) with A4/A5 updates (`States`, `Tokens`, `CHANGES.md`, `AGENT-LOG.md`).
- Rebuilt `design/kshetranetra.fig` via `python3 design/tools/build_fig.py .` and re-exported `design/screenshots/{tokens,motion,states,screens}.png`.
- Left `backend/uv.lock` untouched; staged only `design/` and `docs/`.

Verified:
- `openpencil lint design/kshetranetra.fig --preset strict --json`: `0 errors, 512 warnings, 0 info`.
- Top 3 warning rules check (no hidden real problems):
  - `prefer-auto-layout` (339): coordinate-placed frames/swatches generated by `build_fig.py` (`Tokens Board`, `Swatch --kn-*`, etc.).
  - `consistent-radius` (158): `Dash Seg dash` (`3px` corner radius on tiny animated dash segments in the Motion page), intentional micro-geometry rather than a UI control token issue.
  - `effect-style-required` (2): `Vignette Box wargameNuclearVignette` (`DROP_SHADOW 7px`, `14px`), intentional inline shadow preview for the nuclear vignette animation pose.
  - (Remaining warnings: `no-empty-frames` 11, `pixel-perfect` 2.)

## 2026-12-04, Antigravity (Full Design Capture on `design/full`)
Workstream: Full Design Capture (`DESIGN-FULL-2026-11-30.md`) for KshetraNetra
Done:
- Created `design/inventory.md` from `frontend/src/app/**/page.tsx` and `frontend/src/components/**` with `file:line` citations: **149 screens, 44 components, 129 variants/states, 12 flows**.
- Built `design/tools/build_full_fig.mjs` and regenerated 6-page `design/kshetranetra.fig` (preserving `Tokens` and `Motion`, adding `FLOAT` spacing/radius/text tokens and AA-contrast `text-secondary-aa` to `KshetraNetra Dimensions` / `KshetraNetra Colors`, and building `Components`, `States`, `Screens`, `Flows` with 9,602 total nodes).
- Generated `design/component-map.json` (44 component sets, 129 variants, 149 screen frames, 12 flows) and `design/fig.json`.
- Updated `design/README.md` with the 100% Coverage Table and Regenerate commands.
- Exported all 6 pages as PNG (`-s 0.5`) to `design/screenshots/{tokens,motion,components,states,screens,flows}.png`.
- Left `backend/uv.lock` and all product code (`frontend/src/`, `backend/`) untouched.

Verified:
- `openpencil lint design/kshetranetra.fig --preset strict`: **0 errors, 3367 warnings, 0 info**.
