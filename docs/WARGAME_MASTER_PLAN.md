# KshetraNetra — Master Implementation Plan
## From "geopolitical encyclopedia" to "visualized, turn-based war game"

> **Hand this document to the coding agent.** It is the single source of truth for what exists, what changes, and every task required to reach the target product.

---

## 0. The Vision (worked example)

The product must let a player do this:

> *"India accidentally launches a missile that lands in Pakistan (this really happened — March 2022, BrahMos misfire). I want to play out what happens next. Pakistan responds. China gets involved. Show me the series of events, how it escalates, whether it goes nuclear, what that looks like, and who 'wins' based on what each side actually has."*

The player should **command one side**, make **decisions each turn**, and **watch the war visualized** — not as a wall of text, but as a game: a map that intelligently highlights flashpoints, contextual panels that light up (nuclear, cyber, naval) only when relevant, **mission-briefing/loading screens with generated diagrammatic art** showing what's about to happen, and **live-generated images** of key moments. At the end: an after-action report, a score, and (later) a shareable cinematic recap.

**Core mechanic (decided):** Turn-based commander. LLM = game master. Player picks from choices (+ free text) each turn → LLM resolves player move + enemy AI → next turn. Branching, replayable.

**Honest scope:** This is ~40% built. Data and components exist; the **turn engine, rich visualization, image generation, centralized prompt/context system, and escalation→nuclear adjudication** are the missing 60%.

---

## 1. Current-State Inventory (DO NOT REBUILD THESE)

### 1.1 Working backend simulation pipeline
- `services/scenario_parser.py` — LLM: NL prompt → structured scenario (countries+roles, trigger, conflict_type, theaters, alliances, time horizon). **JSON mode.**
- `services/world_state_builder.py` — assembles `world_state` from seed data (forces, relationships, geography) + optional live enrichment (World Bank metrics, news, ACLED conflict events).
- `services/simulation_runner.py` — per-step LLM call → `events[]` (movement/combat/diplomatic/supply/cyber/escalation) + `state_update` (force_changes, `tension_level` 0–100, narrative_summary). 2–5 events/step.
- `services/map_layer_extractor.py` — events → map layers (force positions, supply lines, air-defense zones).
- `services/math_models.py` — Lanchester attrition, applied to events.
- `services/batch_runner.py` — Monte Carlo multi-run.
- `services/difficulty_analyzer.py`, `services/playback.py`, `services/report_exporter.py` (PDF/HTML).
- WebSocket: `/ws/simulation/{run_id}`, `/ws/annotations/{run_id}` streaming `enrichment_steps → briefing → simulation_event → complete`.
- Models: `SimulationRun`, `SimulationEvent` (PostGIS `location`, JSONB `data`). Forking + `share_token` exist.

### 1.2 Data layer (87 seed datasets — the "game stats")
Nuclear (`nuclear_arsenals.json`, `nuclear_forces.json`), forces (`air_forces`, `army_forces`, `naval_forces`, `military_units`), `equipment_specs.json`, `missiles_database.json`, `weapons_database.json`, `weapons_ranges.json`, cyber (`cyber_capabilities`, `cyber_incidents`), `alliances*.json`, `global_treaties.json`, `decision_trees.json`, `wargame_scenarios*.json`, `scenario_presets.json`, `terrain_*.json`, bases, satellites, sanctions, doctrines, `historical_conflicts.json`, `flashpoint_briefings.json`, `strategic_relationships.json`, etc. Exposed via ~80 routers.

### 1.3 Component library (161 components — the "instruments")
Game-relevant already-built: `DecisionTree`, `EscalationLadder`, `WargameLog`, `RulesOfEngagement`, `CampaignTracker`, `AfterActionReport`, `TurnTimeline`, `ConflictSimulator`, `NukeDeterrenceSim`, `BattlefieldView`, `OrderOfBattle`, `SituationRoom3D`, `TheaterTransition`, `LoadingScreen`, `MissionBriefing`, `MissionPlanner`, `TacticalMap` (+ `DrawingLayer`, `HeatmapLayer`, `AnnotationLayer`, `BasesLayer`, `AirDefenseOverlay`, `WeaponRangeOverlay`), `Globe`, `EnrichmentLoader`, `OutcomeSummary`, domain panels (`NuclearForces`, `CyberAttackMap`, `SubmarineTracker`, `SatelliteTracker`, `SanctionsTracker`, `DiplomacyPanel`, `StrategicCalculator`, `HeadToHead`, etc.), `LiveSimulationWorkspace` (887 lines, the current War Room).

### 1.4 What is NOT present (confirmed by grep)
- ❌ **No image generation** (no DALL·E/Imagen/Flux/SDXL/fal/replicate).
- ❌ **No video generation** (no Veo/Sora/Flow).
- ❌ **No turn-based command loop** (current sim auto-runs steps; player only watches + chats).
- ❌ **No centralized prompt/context system** (prompts hardcoded inline in each service).
- ❌ **No structured escalation→nuclear adjudication / win-loss scoring**.
- ❌ **No "Scene" schema** for LLM-driven contextual visualization.
- ❌ **No game shell / nav restructure** (138 routes, mostly encyclopedia).

---

## 2. Target Architecture (new systems)

1. **Prompt & Context System** (`backend/app/prompts/`) — centralized, versioned prompt templates + a world-knowledge "context file" the game master always sees.
2. **Turn Engine** (`services/wargame_master.py` + `models/game_session.py`) — game session state, turn schema, decide endpoint, enemy AI, escalation/nuclear adjudication, scoring.
3. **Scene schema** — per-turn structured output driving map highlights, active domain panels, force readouts, choices, AND visualization directives (which images to generate + loading-screen brief).
4. **Image Generation subsystem** (`services/image_gen.py`) — provider-agnostic (OpenAI Images / Google Imagen / Flux-via-fal / SDXL-via-replicate), prompt templates, async generation, caching, storage, display.
5. **Visualization/Loading-screen system** (frontend) — pre-turn "mission briefing" scene with generated art + situation brief; in-turn rich rendering.
6. **Escalation→Nuclear pipeline** — structured ladder state, ROE release-authority gate, MAD/counterforce adjudication from `nuclear_arsenals.json`, outcome.
7. **Game Shell + Nav restructure** — `Play / Codex / My Wars / Settings`; domain pages demoted to Codex; panels become contextual instruments.
8. **Cinematic Recap** (later) — per-turn video prompts → background reel.

---

## 3. THE TASK LIST

> Phases are ordered for incremental shipping. Within a phase, tasks are roughly dependency-ordered. `[BE]`=backend, `[FE]`=frontend, `[DATA]`=data/seed, `[INFRA]`=infra/config, `[DOC]`=docs.

---

### PHASE 0 — Prompt & Context System (foundation for everything)

**0.1** `[BE]` Create `backend/app/prompts/` package with `__init__.py` exposing a `load_prompt(name, **vars)` helper (reads `.md`/`.txt` templates, does safe `{var}` substitution).
**0.2** `[BE]` `prompts/context/world_knowledge.md` — the always-present context file: how to use seed data, what domains exist, escalation rules, tone, "this is a game not a forecast" framing.
**0.3** `[BE]` `prompts/game_master/system.md` — the game-master persona + output contract (emits a `Turn`/`Scene` JSON — see Phase 2).
**0.4** `[BE]` `prompts/game_master/resolve_turn.md` — template for resolving a player decision + generating enemy AI response.
**0.5** `[BE]` `prompts/game_master/opening.md` — template for the first turn from a scenario + chosen side.
**0.6** `[BE]` `prompts/scenario/parse.md` — migrate the inline `ScenarioParser` system prompt here.
**0.7** `[BE]` `prompts/image/` — image-gen prompt templates per scene type (`map_brief.md`, `combat_moment.md`, `satellite.md`, `nuclear.md`, `newsroom.md`, `mission_loading.md`).
**0.8** `[BE]` `prompts/narration/` — style guides for situation narration, AAR narrative, ticker lines.
**0.9** `[BE]` Refactor `scenario_parser.py`, `simulation_runner.py`, `research_agent.py` to load prompts via `load_prompt(...)` instead of inline strings.
**0.10** `[BE]` Add prompt unit tests: templates load, required vars present, no unresolved `{...}`.
**0.11** `[DOC]` `docs/PROMPTS.md` — how the prompt/context system works + how to tune.

---

### PHASE 1 — Turn Engine (the core game loop, backend)

**1.1** `[BE]` `schemas/wargame.py` — Pydantic models: `Choice`, `MapHighlight`, `ForceStatus`, `Scene`/`Turn`, `GameStateSnapshot`, `Outcome`. (Full Scene schema in §4.)
**1.2** `[BE]` `models/game_session.py` — `GameSession` (id, user_id, scenario_id, player_side, status, current_turn, created/updated) + `GameTurn` (id, session_id, turn_number, parent_turn_id for branching, scene JSONB, player_decision, resolved_state JSONB). 
**1.3** `[INFRA]` Alembic migration for `game_sessions` + `game_turns` (+ indexes on user_id, session_id, parent_turn_id).
**1.4** `[BE]` `services/wargame_master.py`:
- **1.4.1** `start_game(scenario_config, player_side)` → builds opening context (reuse `WorldStateBuilder`), calls LLM with `opening.md`, returns validated `Turn`.
- **1.4.2** `resolve_turn(session, choice_id|freetext)` → builds resolve context (state + decision + seed data), calls LLM with `resolve_turn.md`, validates `Turn`, persists `GameTurn`.
- **1.4.3** JSON-mode + retry-on-invalid (reuse `format_llm_error_for_user`); schema-validate every LLM output, repair/retry once.
- **1.4.4** Enemy AI: the same LLM call resolves opponent moves (game master controls all non-player sides).
**1.5** `[BE]` Seed-data accessor `services/wargame_context.py` — pulls belligerents' forces/nuclear/cyber/etc. from seed into compact game-master context (token-budgeted).
**1.6** `[BE]` `routers/wargame.py`:
- `POST /api/wargame/start` (scenario_id|prompt + side → first Turn + session_id)
- `POST /api/wargame/{id}/decide` (choice_id|freetext → next Turn)
- `GET /api/wargame/{id}` (resume: session + latest turn)
- `GET /api/wargame/{id}/turns` (full history for replay)
- All auth-protected; ownership enforced (reuse scenario ownership pattern).
**1.7** `[BE]` Register router in `main.py`; add to OpenAPI tags.
**1.8** `[BE]` Tests: start→decide→decide loop, schema validation, invalid-LLM-output retry, ownership/auth.

---

### PHASE 2 — Scene schema → drives all visualization

**2.1** `[BE]` Finalize `Scene` schema (§4) — `situation`, `map{focus, highlights[]}`, `active_domains[]`, `escalation_level` (1–10), `forces_status{}`, `choices[]`, `allow_freetext`, `outcome`, `score_delta`, `visuals{loading_brief, image_requests[]}`, `video_prompt`.
**2.2** `[FE]` `frontend/src/lib/wargame.ts` — TS types mirroring the Pydantic Scene (keep in sync; add a contract test).
**2.3** `[FE]` `lib/api.ts` — `startWargame`, `decideWargame`, `getWargame`, `getWargameTurns` typed fns.
**2.4** `[FE]` `hooks/useWargame.ts` — client state machine (idle → starting → awaiting_decision → resolving → turn_ready → complete), holds current Scene + history.
**2.5** `[BE]` Game-master must populate `map.highlights` with **real coords** (reuse geography enrichment) and choose `active_domains` from the scenario (the "intelligent highlighting").
**2.6** `[BE]` Escalation rules in context: define the 1–10 ladder (skirmish → conventional → strategic → nuclear) and thresholds that unlock nuclear choices.

---

### PHASE 3 — Game Shell & Turn UI (the playable MVP, frontend)

**3.1** `[FE]` New route `/play` — game hub: scenario picker (reuse `ScenarioPresets`/`ScenarioBuilder`) + **side selector** (your nation) + "Start War".
**3.2** `[FE]` `components/wargame/WargameShell.tsx` — top-level in-game layout (HUD frame, turn counter, escalation meter, side identity).
**3.3** `[FE]` `components/wargame/SituationPanel.tsx` — renders `scene.situation` (game-master narration) with typographic drama.
**3.4** `[FE]` `components/wargame/DecisionDeck.tsx` — renders `scene.choices` as cards (reuse `DecisionTree` card styling) + free-text order box; disables during resolve.
**3.5** `[FE]` Wire `TacticalMap` to `scene.map` — fly-to `focus_region`, render `highlights[]` with intensity-coded markers + labels + hover "why".
**3.6** `[FE]` Wire `EscalationLadder` to `scene.escalation_level` (animated climb, pulse on change).
**3.7** `[FE]` `components/wargame/ForceReadout.tsx` — `scene.forces_status` (readiness bars, losses) using existing chart components.
**3.8** `[FE]` `components/wargame/TurnLog.tsx` — reuse `WargameLog` for rolling history of turns/decisions/outcomes.
**3.9** `[FE]` Resolve loop: submit decision → optimistic "Resolving your orders…" → render next Scene.
**3.10** `[FE]` Outcome card on `scene.outcome != null` (full AAR in Phase 6).
**3.11** `[FE]` Smoke-test full loop on the errant-missile preset with a free OpenRouter model.
**3.12** `[FE]` Mobile/responsive pass for the game shell.

---

### PHASE 4 — Image Generation subsystem (the "live images")

**4.1** `[BE]` `services/image_gen.py` — provider-agnostic adapter; providers: OpenAI Images (`gpt-image-1`), Google Imagen, Flux (fal.ai), SDXL (replicate). One interface: `generate_image(prompt, size, style) → url/bytes`.
**4.2** `[INFRA]` Config: `IMAGE_PROVIDER`, `IMAGE_API_KEY` (+ provider-specific env keys), surfaced in Settings UI (reuse the LLM settings pattern).
**4.3** `[BE]` Storage: save generated images to `backend/data/generated/{session}/{turn}_{slot}.png` (or object storage); serve via `/api/wargame/{id}/image/{turn}/{slot}`.
**4.4** `[BE]` Caching/dedupe by prompt hash; never regenerate identical prompts.
**4.5** `[BE]` `scene.visuals.image_requests[]` — game master specifies {slot, type, prompt_hint}; backend expands via `prompts/image/*` templates into full image prompts.
**4.6** `[BE]` Async generation: kick off image jobs on turn resolve; stream readiness over WS or poll `GET /image/...`; turn UI shows placeholders → fades in images.
**4.7** `[BE]` Guardrails: per-session image budget, rate limit, cost log, graceful fallback to a static placeholder art set on failure.
**4.8** `[FE]` `components/wargame/SceneImagery.tsx` — renders `image_requests` slots with skeleton loaders → generated art.
**4.9** `[BE]` Tests with a mock image provider (no real API calls in CI).
**4.10** `[DOC]` `docs/IMAGE_SETUP.md` — providers, keys, costs, how prompts are templated.

---

### PHASE 5 — Mission-Briefing / Loading-Screen system (game-feel)

**5.1** `[FE]` `components/wargame/MissionLoadingScreen.tsx` — the "what happens next" pre-turn screen: generated diagrammatic art (from `visuals.loading_brief` image) + the LLM's mission brief text + objectives. (Reuse `LoadingScreen`/`MissionBriefing`/`TheaterTransition` aesthetics.)
**5.2** `[BE]` Game master emits `visuals.loading_brief` per turn: a one-paragraph "next mission" brief + an image prompt for the diagrammatic map/scene.
**5.3** `[FE]` Transition choreography: decision → loading screen (art + brief, ~2–4s, skippable) → reveal new Scene. Make the wait *feel intentional*, masking LLM/image latency.
**5.4** `[FE]` `components/wargame/EscalationFlash.tsx` — dramatic full-screen interstitial when escalation crosses a threshold (esp. nuclear).
**5.5** `[FE]` Optional sound cues (toggle in settings): turn resolve, escalation, nuclear warning.
**5.6** `[FE]` Map "intelligent highlight" animation: camera morph + pulse on new flashpoints (reuse globe→map morph if relevant).

---

### PHASE 6 — Domains as mechanics + Escalation→Nuclear + Win/Loss

**6.1** `[FE]` Contextual panel mounting: render domain panels **only** when in `scene.active_domains` — `NuclearForces`, `CyberAttackMap`, `SubmarineTracker`, `SatelliteTracker`, `SanctionsTracker`, `AirDefenseOverlay`, etc. Make each accept **live props** from the scene, not seed-only.
**6.2** `[BE]` Domain moves: choices tagged `domain` (air/naval/cyber/space/nuclear/diplomacy/economic) trigger matching panel + mechanical effect.
**6.3** `[BE]` Escalation→nuclear pipeline:
- **6.3.1** Structured ladder state in `GameState` (current rung 1–10, drivers, history).
- **6.3.2** Nuclear-threshold unlock: nuclear choices only appear at high rungs.
- **6.3.3** `RulesOfEngagement` gate (FE): nuclear/WMD choice requires explicit "release authority" confirmation step.
- **6.3.4** Nuclear adjudication `services/nuclear_adjudicator.py` — uses `nuclear_arsenals.json` (warheads, delivery, C2) + counterforce/countervalue logic to compute strike outcomes, casualties, MAD detection.
**6.4** `[BE]` "Who wins" engine `services/outcome_engine.py` — victory conditions per scenario (territorial, attrition via Lanchester, political will, nuclear=mutual loss), score, decisive factors.
**6.5** `[FE]` `CampaignTracker` → live objectives/victory-condition tracking during play.
**6.6** `[BE/FE]` Full `AfterActionReport` end screen: outcome, score, casualty tally (`CasualtyTracker`), turn-by-turn timeline (`TurnTimeline`), "what turned the war," "what each side had" (force comparison via `HeadToHead`).
**6.7** `[BE]` Persist final outcome to `GameSession`; expose for replay/sharing.

---

### PHASE 7 — Branching, Replay & Sharing ("My Wars")

**7.1** `[BE]` Branch a `GameTurn` → new `GameSession` lineage (reuse forking infra/patterns).
**7.2** `[FE]` `/my-wars` — list + tree view of playthroughs and branches; resume or replay.
**7.3** `[FE]` Replay mode: step through a completed war turn-by-turn (reuse `playback.py` + `TimelineScrubber`).
**7.4** `[BE]` Shareable playthrough via `share_token` → read-only `/shared/{token}` war view.
**7.5** `[FE]` "Branch from here" affordance on any past turn in replay.

---

### PHASE 8 — Presets, Datasets & the canonical scenario

**8.1** `[DATA]` Curate `wargame_presets.json` — narrative-rich, game-ready presets with side options, briefings, and seeded flashpoints. Include:
- **8.1.1** "Errant Missile" (BrahMos misfire India→Pakistan, March 2022) — the canonical test/demo case.
- **8.1.2** India–Pakistan–China three-front, Taiwan Strait, Kashmir flashpoint, South China Sea, Iran–Israel, etc.
**8.2** `[DATA]` Verify belligerent coverage in `nuclear_arsenals`, force, missile, cyber datasets for the preset nations (fill gaps).
**8.3** `[BE]` Preset loader feeds directly into `start_game` (skip free-text parse when a preset is chosen).
**8.4** `[DATA]` `prompts/context/scenarios/*.md` — optional per-scenario context augmentation (history, doctrine, known flashpoints) the game master loads when that preset runs.
**8.5** `[DATA]` Fallback placeholder art set for image-gen failures (per domain).

---

### PHASE 9 — Navigation restructure (encyclopedia → game)

**9.1** `[FE]` Rebuild `GlobalSidebar` nav to: **Play** · **Codex** · **My Wars** · **Settings** (+ Admin for admins).
**9.2** `[FE]` Landing page (`/`) = "Start a War" hero featuring the game + featured presets (not a dashboard).
**9.3** `[FE]` `/codex` index — the 138 domain pages reorganized as a searchable reference library (grouped: Forces, Nuclear, Cyber/Space, Domains, Diplomacy, History).
**9.4** `[FE]` Keep domain routes working under `/codex/*` (redirects from old paths) so nothing 404s.
**9.5** `[FE]` In-game "open in Codex" deep-links from any active domain panel.
**9.6** `[FE]` Remove/merge dead or duplicate pages (audit the 138 for overlap — e.g. `cyber` vs `cyber-ops` vs `cyber-warfare`).

---

### PHASE 10 — Cinematic Recap (video, the virality hook)

**10.1** `[BE]` `services/video_gen.py` — provider-agnostic (Veo / Google Flow / Sora / fal video). Per-clip prompt → clip URL.
**10.2** `[BE]` Game master emits `scene.video_prompt` per turn (cinematic, broadcast-style).
**10.3** `[BE]` Background job: on completion, generate clips from turn prompts → stitch 30–60s reel; notify when ready (reuse push-notification infra).
**10.4** `[FE]` "Watch your war unfold" on the AAR → play/download/share reel.
**10.5** `[BE]` Opt-in + rate-limited + cost-estimate UI (video is slow/expensive).
**10.6** `[DOC]` `docs/VIDEO_SETUP.md`.

---

### PHASE 11 — Onboarding, polish & game-feel

**11.1** `[FE]` Scripted tutorial scenario (first 2–3 turns guided) teaching the loop.
**11.2** `[FE]` Turn transitions, map highlight animations, escalation pulse, result celebration.
**11.3** `[FE]` "Commander rating"/progression + post-war stats.
**11.4** `[FE]` Random events + hidden victory conditions for replayability.
**11.5** `[FE]` Accessibility pass (keyboard nav, reduced-motion, color-contrast).
**11.6** `[DOC]` Update `docs/STATUS.md`, `README`, `CLAUDE.md` to reflect the game product. ✅

---

### PHASE 12 — Hardening & verification

**12.1** `[BE]` `pytest` green incl. new wargame, image (mock), outcome, nuclear tests.
**12.2** `[FE]` `tsc --noEmit` clean + Jest for new hooks/components.
**12.3** `[INFRA]` Token/cost telemetry per game (LLM + image + video) surfaced in admin.
**12.4** `[INFRA]` Load/latency check: a full 10-turn game stays responsive; image gen is async and never blocks the turn.
**12.5** `[DOC]` End-to-end manual smoke script for the errant-missile playthrough. ✅ → `docs/SMOKE_ERRANT_MISSILE.md`, `scripts/smoke-errant-missile.sh`

---

### DEFERRED — Simulation Engine Settings (post-milestone)

> **Saved 2026-06-08.** Do **after** Phases 6–12 core gameplay. Do **not** block current pipeline.

Expand **Settings → Simulation Engine** into a **tabbed control panel**:

| Tab | Purpose |
|-----|---------|
| **Simulation** | LLM game master (existing `/settings/llm` — Composer, OpenRouter, etc.) |
| **Image generation** | Provider + model for per-turn theater art (`scene.visuals.image_requests`) |
| **Video generation** | Provider + model for cinematic recap (`scene.video_prompt` → Phase 10) |

**Auth options per tab:**
- OAuth / “Log in with” flows where available (e.g. **xAI Super Grok**, **Google** for Imagen/Veo) — auto-provision credentials when the platform supports it.
- Manual **API key** fallback (same pattern as LLM settings today).

**Runtime behavior:** image/video jobs fire asynchronously on turn resolve (already architected in Phases 4 & 10); settings only choose the provider/model — no change to turn loop blocking.

**Depends on:** Phase 4.2 (image settings UI stub), Phase 10 (video subsystem).

---

### PROGRESS SNAPSHOT (2026-06-08)

| Phase | Status | Notes |
|-------|--------|-------|
| 0 Prompts | ✅ Done | `prompts/`, `load_prompt`, tests |
| 1 Turn engine | ✅ Done | `wargame_master`, API, DB |
| 2 Scene schema | ✅ Done | TS contract, `useWargame` |
| 3 Game shell | ✅ Done | `/play`, shell, map, decisions, ops log |
| 4 Images | ✅ Done | Pipeline + mock + `SceneImagery`; settings tab at `/settings/simulation?tab=image` |
| 5 Mission brief | ✅ Done | Loading screen, escalation flash, sounds |
| 6 Domains/nuclear/AAR | ✅ Done | Domain panels, nuclear gate, adjudicator, outcome engine, AAR |
| 7 My Wars | ✅ Done | Branch lineage, `/my-wars`, replay scrubber, share token |
| 8 Presets/data | ✅ Done | `wargame_presets.json`, preset loader API, scenario context MD, dataset gaps |
| 9 Nav restructure | ✅ Done | Play / Codex / My Wars / Settings; landing hero; /codex/* redirects |
| 10 Video recap | ✅ Done | `video_gen.py`, opt-in recap API, AAR `WargameRecap`, `VIDEO_SETUP.md` |
| 11 Polish/game-feel | ✅ Done | Tutorial, commander stats, a11y, random events, hidden objectives; **11.6 docs** |
| 12 Hardening | ✅ Done | 337 pytest + 131 Jest green; admin telemetry; async image/video jobs; smoke script |
| Deferred settings | ✅ Done | Tabbed `/settings/simulation` (LLM / Image / Video) |

**Milestone complete.** Optional follow-up: live-stack manual smoke (`docs/SMOKE_ERRANT_MISSILE.md`), wire real Imagen/Veo providers.

---

## 4. The Scene Schema (canonical contract)

```jsonc
{
  "turn": 3,
  "sim_time": "Day 2, 0600",
  "situation": "Game-master narration of the current crisis.",
  "map": {
    "focus_region": "Punjab border / LoC",
    "highlights": [
      { "region": "Sialkot sector", "coords": [32.49, 74.53], "intensity": "high",
        "label": "PAF scrambles", "why": "Response to your strike-corps alert" }
    ]
  },
  "active_domains": ["land", "air", "cyber"],        // which panels mount this turn
  "escalation_level": 4,                              // 1–10 → EscalationLadder
  "forces_status": {
    "IND": { "readiness": 0.82, "losses": ["1 BrahMos battery"], "notable": "Strike Corps alerted" },
    "PAK": { "readiness": 0.90, "losses": [] }
  },
  "choices": [
    { "id": "c1", "label": "Issue public apology + hotline call", "domain": "diplomacy", "risk": "low",
      "description": "De-escalate; admit the misfire." },
    { "id": "c2", "label": "Raise air-defense readiness nationwide", "domain": "air", "risk": "medium" },
    { "id": "c3", "label": "Pre-position strike corps at the border", "domain": "land", "risk": "high" }
  ],
  "allow_freetext": true,
  "outcome": null,                                    // null | victory | defeat | stalemate | catastrophe
  "score_delta": 0,
  "visuals": {
    "loading_brief": { "text": "Next: Pakistan weighs its response as both air forces go to alert.",
                       "image_prompt_hint": "diagrammatic map of Punjab border, air-defense rings activating, tense" },
    "image_requests": [
      { "slot": "hero", "type": "satellite", "prompt_hint": "night satellite view of mobilizing armor near Sialkot" }
    ]
  },
  "video_prompt": "Broadcast-style: breaking-news desk reports a missile incident on the India–Pakistan border."
}
```

---

## 5. Constraints & Sequencing Notes

- **Two fidelities, never merged:** interactive sim = deterministic map+panels (real-time); cinematic = AI video recap (async, premium). Image gen sits in between (per-turn art, async, non-blocking).
- **Turn-based = cheap & controllable:** one LLM call per turn. Use a fast free model (OpenRouter/Groq) for resolution; reserve a stronger model for the AAR narrative and image prompts.
- **Grounding, not forecasting:** stats come from seed data so play *feels* plausible. This is explicitly a game, not an analytical prediction. State this in the world-knowledge context file.
- **Latency masking:** the mission-loading screen exists partly to hide LLM+image latency behind intentional game-feel.
- **Ship vertically:** Phases 0→3 on the errant-missile preset is the first playable slice. Prove the loop is fun before Phases 4+ (images), 6 (nuclear), 10 (video). If text+map isn't gripping, images won't save it.

---

## 6. First Milestone (definition of "it works")

A logged-in player opens `/play`, picks **"Errant Missile (BrahMos 2022)"**, chooses **India**, and plays ≥5 turns: each turn shows a situation, a map that highlights the right border sectors, an escalation meter that moves, 3–4 real choices + free text, and a resolved outcome — ending in victory/stalemate/catastrophe with an after-action report. (Phases 0–3 + 6.3–6.6 + 8.1.1.) Everything else is additive.
```
