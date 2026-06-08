# KshetraNetra → Turn-Based War Game: Restructure & Build Plan

**Decision (locked):**
- **Product:** A strategy game for gamers/hobbyists — *"You are the commander, the LLM is the game master, the war branches on your decisions."*
- **Core loop:** **Turn-based commander.** LLM presents a situation → player picks a choice (or free text) → LLM resolves it + enemy AI responds → next turn. Infinite, branching, replayable.
- **Video:** A cinematic **recap reel** of a finished playthrough (async, optional, shareable) — NOT the live engine. Video models can't render a controllable tactical sim; they make great trailers from per-turn prompts.

---

## The Reframe

The 50+ domain pages were built as an **encyclopedia** (browse static dashboards). That's the weak, no-moat part. The differentiated product is the **simulation**. So:

> **The simulation is the product. Every existing page becomes either (a) data the LLM game master draws on, or (b) a panel that lights up contextually during a turn.**

You already built most of the game furniture — it's just scattered as static demos:

| Existing asset | Becomes (game role) |
|---|---|
| `DecisionTree` (risk cards, branching) | The per-turn **decision UI** |
| `EscalationLadder` | The **tension/stakes meter** (DEFCON-style) |
| `ForceInventoryBrowser` + equipment seeds | Player/enemy **unit stats** |
| `TacticalMap` (Leaflet, layers, heatmap) | The **game board** |
| `WargameLog` (dice, entries) | The **turn history log** |
| `RulesOfEngagement` (nuclear release authority) | **Gating** for nuclear/WMD moves |
| `CampaignTracker` (objectives, gauges) | **Victory conditions + scoring** |
| `AfterActionReport` | The **end-game screen** |
| `ScenarioBuilder` wizard | The **game setup** flow |
| Scenario **forking** infra | **Alternate-timeline** save states / branches |
| 50 domain pages (nuclear, cyber, naval, space…) | **Action palette** + browsable **Codex** |

---

## Architecture

### The Turn (Scene) schema — the heart of everything
The LLM game master emits a structured object each turn. The map + panels render from it. Define once in Pydantic (backend) + TS (frontend):

```jsonc
{
  "turn": 3,
  "situation": "Narration of the current crisis (game-master voice).",
  "map": {
    "focus_region": "Ladakh / LAC",
    "highlights": [
      { "region": "Galwan Valley", "coords": [34.7, 78.6], "intensity": "high",
        "label": "PLA armor massing", "why": "Response to your strike-corps mobilization" }
    ]
  },
  "active_domains": ["land", "air", "cyber"],   // which panels to mount this turn
  "escalation_level": 4,                          // 1–10, drives EscalationLadder
  "forces_status": {
    "IND": { "ready": 0.8, "losses": ["1 squadron"], "notable": "Strike Corps mobilized" },
    "CHN": { "ready": 0.9, "losses": [] }
  },
  "choices": [
    { "id": "c1", "label": "Launch pre-emptive air strike", "risk": "high", "domain": "air",
      "description": "..." },
    { "id": "c2", "label": "Cyber op on their comms grid", "risk": "medium", "domain": "cyber" },
    { "id": "c3", "label": "Open back-channel talks", "risk": "low", "domain": "diplomacy" }
  ],
  "allow_freetext": true,
  "outcome": null,            // null | "victory" | "defeat" | "stalemate" | "catastrophe"
  "score_delta": 0,
  "video_prompt": "Cinematic: night-time armor massing in a high-altitude desert pass…"  // Phase 4
}
```

### Turn engine flow
```
GameState (turn N) ──▶ LLM game master prompt ──▶ Turn object (Scene)
        ▲                                                │
        │                                                ▼
   player choice / free text  ◀── render: map highlights, escalation,
                                   domain panels, choice cards, log
```
- Player choice appended to state → next LLM call **resolves player move + enemy AI response** → emits next Turn.
- Each Turn is a **node**; forking a node spawns an alternate branch.

### What's static vs dynamic
- **Static:** force counts, weapon specs, map geography, panel UIs, victory-condition rules. (The "rulebook + art".)
- **Dynamic (LLM):** flashpoint highlighting, choices offered, enemy response, escalation timing, narration, per-turn video prompt.

---

## Build Phases

> Each phase is shippable. Stop after any phase and you still have something playable.

### Phase 0 — Foundations (schema + engine)
- [ ] **0.1** Define `Turn`/`Scene` Pydantic schema (`backend/app/schemas/wargame.py`) + matching TS types (`frontend/src/lib/wargame.ts`).
- [ ] **0.2** `GameSession` model + Alembic migration (player side, scenario, current turn, serialized state, parent_turn for branching). Reuse `scenarios`/`runs` patterns; link to `user_id`.
- [ ] **0.3** `wargame_master.py` service: builds the game-master system prompt (rules, side, available domains, current state) and parses the LLM response into a validated `Turn` (JSON mode; retry on invalid — reuse existing `format_llm_error_for_user`).
- [ ] **0.4** Turn endpoints: `POST /api/wargame/start` (scenario + side → first Turn), `POST /api/wargame/{id}/decide` (choice/freetext → next Turn), `GET /api/wargame/{id}` (resume). All auth-protected.
- [ ] **0.5** Seed-data accessor: a helper that pulls the belligerents' force/nuclear/etc. seed data into the game-master context so stats feel grounded.

### Phase 1 — Playable MVP loop (the core game)
- [ ] **1.1** Game setup screen — pick scenario (reuse `ScenarioBuilder` presets) + choose your side.
- [ ] **1.2** Turn view layout: situation narration (top), `TacticalMap` board (center) driven by `Scene.map`, decision cards (reuse `DecisionTree` card styling) from `Scene.choices` + a free-text order box.
- [ ] **1.3** `EscalationLadder` wired to `Scene.escalation_level`.
- [ ] **1.4** Turn round-trip: submit choice → loading → render next Turn. Optimistic "resolving your orders…" state.
- [ ] **1.5** `WargameLog` shows the running history of turns/decisions/outcomes.
- [ ] **1.6** Basic outcome handling: when `outcome != null`, show a simple end card. (Full AAR in Phase 2.)
- [ ] **1.7** Smoke test the whole loop end-to-end with OpenRouter free model.

### Phase 2 — Domains as mechanics
- [ ] **2.1** Contextual panel mounting: render domain panels (`NuclearForces`, `CyberAttackMap`, naval, space, sanctions…) **only** when present in `Scene.active_domains`. Make each accept dynamic props from `forces_status`/scene instead of seed-only.
- [ ] **2.2** Domain moves: choices tagged with a `domain` trigger the matching panel + flavor (e.g. cyber op → `CyberAttackMap` animates).
- [ ] **2.3** `RulesOfEngagement` gate: nuclear/WMD choices require an explicit "release authority" confirm step.
- [ ] **2.4** Force attrition + escalation consequences tracked across turns in `GameState`.
- [ ] **2.5** Victory conditions + scoring via `CampaignTracker` objectives; full `AfterActionReport` end screen with score, timeline, "what turned the war."

### Phase 3 — Branching & replay ("My Wars")
- [ ] **3.1** Turn-node branching: fork any past turn into an alternate timeline (reuse forking infra).
- [ ] **3.2** "My Wars" page: tree/list of playthroughs + branches, resume or replay.
- [ ] **3.3** Share a playthrough (reuse `share_token` / `/shared/{token}` read-only view).

### Phase 4 — Cinematic recap (the wow / virality hook)
- [ ] **4.1** Provider-agnostic video adapter (`backend/app/services/video_gen.py`) — Veo / Google Flow / Sora / fal, configured like the LLM provider. Per-clip prompt → clip URL.
- [ ] **4.2** Background job: on game completion, take each turn's `video_prompt`, generate clips, stitch into a 30–60s reel. Async — notify when ready (reuse push-notification infra).
- [ ] **4.3** "Watch your war unfold" button on the AAR → plays/downloads/shares the reel.
- [ ] **4.4** Cost guardrails: reel gen is opt-in, rate-limited, and shows estimated time.

### Phase 5 — Navigation restructure & Codex
- [ ] **5.1** Collapse nav to: **Play** (war game) · **Codex** (the 50 pages as reference) · **My Wars** (replays) · **Settings**.
- [ ] **5.2** Landing page = "Start a War" hero (the game), not a dashboard.
- [ ] **5.3** Move the 50 domain pages under a `/codex` section; keep them browsable but off the main path.

### Phase 6 — Game feel & onboarding
- [ ] **6.1** A guided tutorial scenario (scripted first 2–3 turns) so new players learn the loop.
- [ ] **6.2** Polish: turn transitions, map highlight animations, escalation pulse, sound cues (optional), result celebration.
- [ ] **6.3** Replayability hooks: random events, hidden victory conditions, "commander rating" progression.

---

## Honest Constraints
- **Video fidelity:** keep interactive (map+panels, real-time, deterministic) and cinematic (AI video recap, async, premium) as *two separate fidelities*. Never try to make the live sim a video.
- **LLM cost/latency:** turn-based = one LLM call per turn = cheap and controllable. Use a fast free model (OpenRouter/Groq) for resolution; reserve bigger models for the AAR narrative.
- **Grounding:** stats come from seed data so the game *feels* plausible. We are NOT claiming analytical accuracy — this is a game.

---

## Suggested First Step
Build **Phase 0 + Phase 1** as a vertical slice on one scenario (India–Pakistan, player = India) end-to-end. That proves the loop is fun before investing in domains, branching, and video. Everything after is additive.
