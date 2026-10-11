# KshetraNetra — Product Review

**Date:** June 8, 2026  
**Commit reviewed:** `07efc98` (main)  
**Reviewer lens:** Structured product quality evaluation (`/product-review`)

---

## Scope

| Field | Value |
|-------|-------|
| **Product** | KshetraNetra — turn-based geopolitical wargame |
| **Target user** | Geopolitics enthusiasts, defense analysts, hobbyist commanders |
| **Core job** | Command one nation through a crisis, issue orders each turn, watch escalation on the map, finish with an after-action report |
| **Stage** | MVP / early beta (Phases 0–12 shipped; smoke path documented) |

---

## Executive Summary

KshetraNetra has crossed from "encyclopedia with simulation bolted on" to a **credible wargame product**. The `/play` loop — hub → mission brief → theater → decisions → escalation → AAR — is complete and differentiated. The biggest product risks are not missing features but **friction**: LLM turn latency, legacy War Room/Codex sprawl confusing the wargame-first story, and production auth/setup that still assumes a technical operator.

**Overall: strong MVP, not yet polished for mainstream casual users.**

---

## Addendum — Verification & New Findings (added on re-review)

**Claims verified against the repo at `07efc98`:** ✅ The wargame is genuinely shipped, not aspirational. `/play`, `WargameHub`, `WargameShell`, `DecisionDeck`, `EscalationMeter`, `MissionLoadingScreen`, the `wargame` router, `wargame_master`/`image_gen` services, the `prompts/` tree, and `game_session` models all exist on disk. The Phases 0–12 narrative is real (git history shows `feat(wargame): Phase 9/10/11`).

**🔴 NEW critical finding — repo hygiene (not in original review):** The working tree contains **~130 duplicate `" 2"` files** (`WargameHub 2.tsx`, `page 2.tsx`, `wargame_master 2.py`, `world_knowledge 2.md`, …; 99 under `frontend/src` + `backend/app`). They are **untracked** (0 are committed), so they will **not** ship — but they are an active development hazard:
- **Stale-bundler / manifest errors** — this is the most likely root cause of the *"Could not find the module … page.tsx#default in the React Client Manifest"* runtime error seen during development.
- **Wrong-copy edits** — a developer (or agent) can easily edit `WargameHub 2.tsx` and see no effect, or vice-versa.
- **Search/agent noise** — doubles grep hits and confuses automated tooling.

**Fix (safe, since all are untracked):** purge them and add a guard.
```bash
# from repo root — preview first
find . \( -path ./node_modules -o -path ./.next \) -prune -o -name '* 2.*' -print
# then delete (after eyeballing the list)
find frontend/src backend/app -name '* 2.*' -delete
```
Add `*\ 2.*` to `.gitignore` and consider a pre-commit / CI check that fails if any `" 2"` files appear.

---

## Scorecard

| Dimension | Score | Summary |
|-----------|-------|---------|
| Onboarding Flow | **7/10** | Clear landing CTA and tutorial path; auth/engine setup still blocks non-dev users |
| Core Experience | **8/10** | Turn loop delivers the vision; resolve wait is the main satisfaction killer |
| Error Handling | **7/10** | Visible errors in hub/shell; LLM/provider failures need clearer recovery |
| Information Architecture | **6/10** | Primary nav is clean; legacy surfaces and Codex depth dilute focus |
| Visual Design & Polish | **8/10** | Distinctive HUD, recent motion polish; dense theater UI on mobile |
| Performance | **6/10** | Good loading choreography; turn adjudication latency dominates |
| Accessibility | **8/10** | Skip links, ARIA on deck/meter, reduced-motion — small text sizes remain |
| Feature Completeness | **8/10** | My Wars, presets, nuclear gate, recap, settings tabs — stubs and thin catalog |
| **Overall** | **7.3/10** | **Strong MVP — fix latency UX and IA clarity to retain casual users** |

---

## Top 3 Strengths

1. **End-to-end wargame loop works** — Hub (`WargameHub`) → mission brief → `WargameShell` theater → `DecisionDeck` → escalation flash/meter → `AfterActionReport`. Matches the master-plan vision for Errant Missile.

2. **Multiple onboarding ramps** — Landing hero → **Start war**; pre-selected Errant Missile; **Start tutorial** (`/play?tutorial=1`); Composer path works without API keys — lowers time-to-first-turn for evaluators.

3. **Session continuity is real** — **My Wars** with replay, branch lineage, share tokens, commander stats — gives users a reason to return, not just one-off demos.

---

## Top 3 Improvements

1. **Turn-resolve latency UX** — Each decision triggers a full-screen "Executing orders" wait with no ETA or partial feedback. Users will bounce on turn 2–3 if resolves take 15–30s. Add progress stages, estimated wait, or streamed situation updates.

2. **Information architecture cleanup** — Sidebar is wargame-first (`PLAY · CODEX · MY WARS · SETTINGS`), but help pages, Codex cross-links, and defaults still point at **War Room** (`/war-room`). New users hit two products. Consolidate or clearly label War Room as "Advanced / Legacy."

3. **Production onboarding without dev guest** — `/play` requires sign-in when `devGuestMode` is off, with no guided "create account → pick provider → start war" flow. Add a 3-step first-run wizard and surface Composer as the zero-config default prominently in production builds.

---

## First-Time User Walkthrough

| Step | Experience | Friction / Delight |
|------|------------|-------------------|
| Landing `/` | "Start a war." + featured presets | **Clear in <5s** what the product is |
| → `/play` | Scenario cards, side picker, Start war / Start tutorial | Errant Missile pre-selected = delight |
| Auth (prod) | Must register/sign in | **Bounce risk** if no guest path |
| Engine check | Composer banner or "open LLM settings" | Confusing for non-technical users |
| Turn 1 | Mission loading → situation → map → choices | Brief + theater reveal = strong moment |
| Turn 2+ | Resolving overlay each turn | **Frustration** if LLM slow |
| War end | AAR + optional video recap | Satisfying closure; recap cost estimate helps |

**Onboarding checklist (adapted):** ~18/28 applicable items pass (crypto wallet items N/A). Rating: **Good — minor friction at auth and resolve wait.**

---

## Detailed Reviews

### Onboarding Flow (7/10)

**Working well:** Landing communicates wargame identity immediately; deep links (`?preset=errant-missile`, `?tutorial=1`); tutorial overlay on turns 1–3.

**Needs improvement:** Production auth gate; engine readiness messaging assumes Settings literacy.

**Suggested fix:** First-run modal: "Play instantly with Composer" vs "Bring your own API key" with one-click paths.

---

### Core Experience (8/10)

**Working well:** Scene-driven UI (map highlights, domain panels, nuclear gate, random events); free-text orders; escalation flash at thresholds.

**Needs improvement:** Turn resolve feels like a black box; stub image/video providers may underdeliver on "generated theater art" promise.

**Suggested fix:** Show adjudication phases ("Enemy counter-move… Escalation check…") with real status messages from the backend.

---

### Error Handling (7/10)

**Working well:** `error` surfaced in `WargameHub` and `WargameShell`; nuclear confirmation prevents accidental release; recap shows failed/rate-limited states.

**Needs improvement:** Generic LLM failures; smoke script fails silently if backend down — same UX risk for users.

**Suggested fix:** Error taxonomy: "Engine unreachable" / "Rate limited" / "Invalid scene" each with a single recovery CTA.

---

### Information Architecture (6/10)

**Working well:** Primary COMMAND nav is exactly four items; Codex is correctly secondary.

**Needs improvement:** ~80 Codex routes + War Room still linked from help/settings; sidebar subtitle says "GEOPOLITICAL INTELLIGENCE SYSTEM" not "Wargame."

**Suggested fix:** Codex hub with "Reference only" framing; move War Room under Settings → Advanced or deprecate in help docs.

---

### Visual Design & Polish (8/10)

**Working well:** Cohesive military HUD; escalation meter/flash; recent motion system (overlays, tab crossfade, AAR stagger); commander stats on hub.

**Needs improvement:** Theater grid is dense on laptop; side panel tabs compete with decision deck on smaller viewports.

**Suggested fix:** Mobile: collapse domain panels into accordion; pin decision deck above fold.

---

### Performance (6/10)

**Working well:** Mission brief timed progress; async image slots; 345 backend / 139 frontend tests passing.

**Needs improvement:** LLM turn latency is unbounded; no 10-turn latency budget in product UI; initial Codex pages can be heavy.

**Suggested fix:** Display rolling p50 resolve time in hub after first turn; cap concurrent image generation feedback.

---

### Accessibility (8/10)

**Working well:** Skip links to situation/map/decisions; `DecisionDeck` keyboard + `aria-pressed`; `EscalationMeter` meter semantics; `prefers-reduced-motion` coverage.

**Needs improvement:** 8–10px mono labels; map is pointer-centric; no i18n.

**Suggested fix:** Minimum 12px for body HUD text; map highlight list as accessible alternative to Leaflet canvas.

---

### Feature Completeness (8/10)

**Working well:** Presets, My Wars replay/branch/share, simulation settings tabs, video recap opt-in, tutorial, commander stats, admin telemetry.

**Needs improvement:** Thin scenario catalog (Errant Missile is canonical, others thin); Imagen/Veo stubs; no multiplayer (fine for MVP).

**Suggested fix:** Ship 3–5 curated presets with one-line "why play this" blurbs on hub cards.

---

### Code Health & Repo Hygiene (NEW — not scored in original 8)

**Working well:** Clean, conventional structure (`services/`, `routers/`, `models/`, `prompts/`, `components/wargame/`); the prompt/context system is centralized as planned; tests exist for new wargame surfaces.

**Needs improvement:** ~130 untracked `" 2"` duplicate files litter the working tree (see Addendum) — the single highest-leverage cleanup. Separately, `LiveSimulationWorkspace.tsx` (887 lines) and the legacy War Room remain alongside the new wargame UI, doubling the surface a maintainer must reason about.

**Suggested fix:** (1) Purge `" 2"` files + add ignore/CI guard. (2) Decide War Room's fate explicitly — fold into wargame or quarantine under `legacy/`.

---

### Production Readiness & Security (NEW)

**Working well:** Auth required on all `/api/*`; JWT in HttpOnly cookie; admin telemetry; provider-agnostic engine with Composer zero-key fallback.

**Needs improvement:** LLM/image/video API keys persist **plaintext** in `backend/data/llm_runtime_config.json` (0600, uncommitted) — acceptable for single-operator dev, risky for any shared/hosted deploy. Image/video providers (Imagen/Veo) are stubs, so the "generated theater art / recap" promise underdelivers until real keys are wired.

**Suggested fix:** Document the plaintext-key tradeoff in `LLM_SETUP.md`; for hosted deploys, move secrets to env/secret-manager only and disable on-disk key persistence. Gate the image/video "generated" claims behind a real-provider check so the UI doesn't promise art it can't render.

---

## Web3 / Crypto UX Patterns (Adapted)

KshetraNetra is **not a web3 product** — wallet patterns are N/A. Applicable analogs:

| Pattern | Status |
|---------|--------|
| Progressive disclosure (value before commitment) | ✅ Guest dev + Composer no-key |
| Fee/cost transparency | ⚠️ Video recap shows estimate; LLM token cost hidden |
| Error recovery with retry | ⚠️ Partial |
| Share-ability / deep links | ✅ `?preset=`, `?tutorial=`, `?session=`, share tokens |
| Empty states with guidance | ✅ My Wars, hub ready states |
| Activity history | ✅ My Wars + turn log |
| Social proof | ❌ Missing |
| Notifications | ⚠️ Push listener exists; no turn-ready alerts |

---

## Improvement Roadmap

### Quick Wins (< 1 day)

- [ ] **Purge ~130 untracked `" 2"` duplicate files** + add `.gitignore`/CI guard — removes the stale-manifest hazard and tooling noise (highest-leverage, lowest-risk)
- [ ] **Rename sidebar subtitle** to "Turn-based wargame" — aligns brand with product
- [ ] **Hub: "New here?" path** always visible above fold with tutorial CTA + 60s explainer
- [ ] **Resolve overlay copy** — rotate backend `statusMessage` through named phases
- [ ] **Help page** — list `/play` as primary, War Room as "Advanced simulation"
- [ ] **Preset cards** — one-sentence hook per scenario on hub

### Medium Effort (1–3 days)

- [ ] **First-run wizard** — Account → Engine (Composer default) → Start Errant Missile
- [ ] **Latency UX** — rolling resolve timer, cancel-safe queue, optimistic turn counter
- [ ] **Error recovery matrix** — typed errors with single-action fixes in hub/shell
- [ ] **Mobile theater layout** — accordion domains, sticky decision deck
- [ ] **Codex entry framing** — "Intel reference (optional)" banner when arriving from Play

### Major Investment (1+ week)

- [ ] **Streaming turn adjudication** — partial scene updates as LLM generates (WebSocket/SSE)
- [ ] **Scenario content pipeline** — 10+ curated presets with balanced sides and victory conditions
- [ ] **Production image/video providers** — wire real Imagen/Veo; remove stub warnings
- [ ] **War Room consolidation** — merge or clearly fork legacy simulation from wargame UX (also removes the 887-line `LiveSimulationWorkspace` maintenance burden)
- [ ] **Secrets hardening for hosted deploys** — env/secret-manager only, disable on-disk plaintext key persistence
- [ ] **Social layer** — public shared AAR links, leaderboards, or "community wars" for retention

---

## Agent Fix Task List (consolidated & actionable)

> Every issue from this review, turned into concrete tasks for the coding agent. Work top-down: **P0 → P1 → P2 → P3.** Tags: `[FE]` frontend · `[BE]` backend · `[DATA]` data/seed · `[INFRA]` infra/config · `[DOC]` docs. Each task lists a **fix** and **done-when** acceptance criteria.

### P0 — Critical (do first; cheap, high-leverage, unblocks everything)

- [ ] **P0.1 `[INFRA]` Purge duplicate `" 2"` files.** Delete the ~130 untracked duplicates.
  - Fix: `find frontend/src backend/app -name '* 2.*' -print` (review), then `... -delete`. Also sweep repo root, `docs/`, `backend/app/prompts/`.
  - Done-when: `find . \( -path ./node_modules -o -path ./.next \) -prune -o -name '* 2.*' -print` returns nothing; app still builds.
- [ ] **P0.2 `[INFRA]` Guard against recurrence.** Add `*\ 2.*` (and `* [0-9].*`) to `.gitignore`; add a CI/pre-commit check that fails if any `" N"` duplicate files appear.
  - Done-when: CI fails on a planted `Foo 2.tsx`; passes when clean.
- [ ] **P0.3 `[FE]` Clear the stale Next.js manifest after cleanup.** `rm -rf frontend/.next` and rebuild; confirm the "Could not find the module … #default in the React Client Manifest" error is gone.
  - Done-when: clean `next dev` + `next build` with no manifest errors.
- [ ] **P0.4 `[BE]` Verify backend + frontend green post-cleanup.** Run `pytest` (backend) and `tsc --noEmit` + Jest (frontend).
  - Done-when: 345 backend / 139 frontend tests still pass (or update counts in this doc).

### P1 — High (the retention killers: latency UX, IA, first-run)

- [ ] **P1.1 `[FE]+[BE]` Turn-resolve latency UX.** Replace the opaque "Executing orders" overlay.
  - Fix: stream named adjudication phases over WS/SSE ("Resolving your orders → Enemy counter-move → Escalation check → Rendering theater"); show a rolling p50 ETA after turn 1. Files: `wargame/MissionLoadingScreen.tsx`, `WargameShell.tsx`, `routers/wargame.py`, `services/wargame_master.py`.
  - Done-when: every turn shows real, changing status text + an ETA; user is never staring at a static spinner >3s without feedback.
- [ ] **P1.2 `[FE]` IA: make wargame the only front door.** 
  - Fix: rename sidebar subtitle "GEOPOLITICAL INTELLIGENCE SYSTEM" → "Turn-based wargame" in `GlobalSidebar.tsx`; relabel `/war-room` as "Advanced / Legacy simulation"; update `help` + `settings` links to point at `/play` first.
  - Done-when: no primary surface routes a new user to War Room as the default; help lists `/play` as primary.
- [ ] **P1.3 `[FE]` War Room consolidation decision.** Either fold `LiveSimulationWorkspace` (887 lines) into the wargame flow or quarantine under a `legacy/` route group with an explicit banner.
  - Done-when: there is exactly one obvious "play" path; War Room is clearly secondary or gone.
- [ ] **P1.4 `[FE]+[BE]` First-run setup wizard (production).** 3 steps: Account → Engine (Composer zero-key default, "or bring your own key") → Start Errant Missile.
  - Fix: modal/route shown when `devGuestMode` off and no engine configured. Files: `app/play/page.tsx`, an `EnvSetupWizard`-style component, `settings/llm`.
  - Done-when: a brand-new prod user reaches turn 1 without reading docs or visiting Settings manually.
- [ ] **P1.5 `[FE]+[BE]` Error recovery taxonomy.** Map failures to "Engine unreachable" / "Rate limited" / "Invalid scene" / "Auth expired", each with one recovery CTA.
  - Files: `WargameHub.tsx`, `WargameShell.tsx`, error parsing in `lib/api.ts` / `routers/wargame.py`.
  - Done-when: each failure class shows a specific message + single actionable button (Retry / Open settings / Sign in).
- [ ] **P1.6 `[DATA]+[FE]` Ship 3–5 curated presets with "why play this" hooks.** Beyond Errant Missile: e.g. Taiwan Strait, Kashmir flashpoint, South China Sea, Iran–Israel.
  - Fix: populate `wargame_presets.json` (balanced sides + victory conditions); add one-line hooks to hub cards (`WargameHub.tsx`).
  - Done-when: hub shows ≥4 playable presets, each with a one-sentence pitch; each is start-to-finish playable.

### P2 — Medium (polish, reach, trust)

- [ ] **P2.1 `[FE]` Mobile theater layout.** Collapse domain panels into an accordion; pin `DecisionDeck` above the fold; ensure escalation meter stays visible. Files: `WargameShell.tsx`, `wargame/DomainPanels.tsx`, `DecisionDeck.tsx`.
  - Done-when: full turn loop is usable one-handed on a 390px-wide viewport.
- [ ] **P2.2 `[FE]` Accessibility.** Bump HUD body/mono text to ≥12px; add an accessible text-list alternative to the Leaflet map highlights; keep `prefers-reduced-motion` coverage.
  - Done-when: no body text <12px; map highlights have a keyboard-navigable list equivalent.
- [ ] **P2.3 `[FE]` Codex "reference only" framing.** Add an "Intel reference (optional)" banner when arriving at `/codex/*` from Play; group the ~80 routes into Forces / Nuclear / Cyber-Space / Diplomacy / History.
  - Done-when: Codex reads as secondary reference, not a competing product.
- [ ] **P2.4 `[FE]` Codex audit & de-dupe.** Merge overlapping routes (`cyber` vs `cyber-ops` vs `cyber-warfare`, etc.); redirect removed paths.
  - Done-when: no two Codex routes render near-identical content; old URLs redirect, none 404.
- [ ] **P2.5 `[BE]+[FE]` Real image/video providers.** Wire actual Imagen/Flux (image) and Veo/Sora (video); gate the "generated theater art / recap" UI behind a real-provider check so it never promises art it can't render. Files: `services/image_gen.py`, `services/video_gen.py`, `SceneImagery.tsx`, `WargameRecap.tsx`.
  - Done-when: with a real key, turns show generated art and the recap produces a reel; without one, the UI clearly says "art disabled" instead of showing stubs.
- [ ] **P2.6 `[FE]+[BE]` Performance telemetry in-product.** Show rolling p50 resolve time on the hub after the first turn; cap concurrent image-gen feedback. Files: `WargameHub.tsx`, admin telemetry.
  - Done-when: hub displays a live resolve-time stat; image generation never floods the UI with >N concurrent spinners.

### P3 — Security / production-readiness & later bets

- [ ] **P3.1 `[BE]+[DOC]` Secrets hardening.** Document the plaintext-key tradeoff in `LLM_SETUP.md`; for hosted deploys, support env/secret-manager-only mode and disable on-disk persistence in `backend/data/llm_runtime_config.json`.
  - Done-when: a `PERSIST_KEYS_TO_DISK=false` (or env-only) path exists and is documented; hosted mode never writes plaintext keys.
- [ ] **P3.2 `[BE]` Token/cost telemetry per game.** Track LLM + image + video spend per session; surface in admin and (optionally) to the player. 
  - Done-when: admin can see per-game LLM/image/video cost.
- [ ] **P3.3 `[FE]+[BE]` Notifications.** "Turn ready" alerts via the existing push listener (for async/slow resolves).
  - Done-when: a slow-resolving turn fires a notification when ready.
- [ ] **P3.4 `[FE]+[BE]` Social layer (retention).** Public shared-AAR links, a simple leaderboard, or "community wars."
  - Done-when: a finished war can be shared as a public read-only AAR with a stable link.
- [ ] **P3.5 `[BE]` Streaming turn adjudication (deeper than P1.1).** Partial scene updates as the LLM generates (situation first, then map, then choices) over WS/SSE.
  - Done-when: situation text appears before the full scene resolves.

### Verification gate (run before declaring done)

- [ ] **V.1** `pytest` green (note final count).
- [ ] **V.2** `tsc --noEmit` clean + Jest green.
- [ ] **V.3** No `" 2"`/duplicate files anywhere; `.next` rebuilt clean.
- [ ] **V.4** Manual smoke: new prod user → wizard → Errant Missile → 5 turns with live status, reactive map, moving escalation meter → AAR. No dead ends, no stub-art promises.

---

## Verdict

KshetraNetra is a **7.3/10 MVP** — the core wargame is shippable and differentiated, and (verified) genuinely built, not aspirational. The next product leap is not more Codex pages; it's **faster perceived turns**, **clearer first-run setup**, and **tighter IA** so every new user lands in Errant Missile, not a maze of legacy routes. Before any of that, do the **one-hour hygiene pass** (purge the ~130 `" 2"` duplicate files) — it's almost free and removes a live source of dev-time bugs.

---

*Generated via `/product-review` skill — balanced product quality evaluation. Re-reviewed and verified against `07efc98`; addendum, Code Health, and Production Readiness sections added.*