# KshetraNetra Redesign — Agent Task Document

**Source of truth for design:** `docs/REDESIGN_VISION.md` (read its §4 before starting any task — schemas, prompts, and contracts are specified there; do not re-derive them).
**How to use this doc:** each Workstream (WS) is sized for one coding agent. Workstreams within a phase marked ∥ can run in parallel — their file footprints are disjoint by design. Every task lists files, work, and **Done-when** acceptance criteria. Run the verification gate at the end of every workstream.

**Global rules for all agents**
- Build on existing code; never rewrite a working module when extending works. Existing patterns to reuse: provider adapters (litellm), prompt files under `backend/app/prompts/`, validate→retry→fallback for LLM JSON, immutable `GameTurn` persistence, async media jobs.
- All new Scene fields are **optional** with defaults — old sessions/replays must keep rendering.
- Backend: add pytest coverage for every new service; `pytest` must stay green. Frontend: `tsc --noEmit` clean, Jest green.
- Every new prompt file gets a test in `tests/test_prompts.py` style (renders without missing variables).
- Conventional commits, one workstream = one branch.

---

## PHASE 0 — Hygiene & quick wins (do first, single agent, ~half day)

### WS-0: Repo hygiene + latency UX + IA
1. **Purge duplicate files.** `find frontend/src backend/app docs backend/app/prompts -name '* 2.*' -print` → review → delete; also sweep repo root. Add `* [0-9].*` patterns to `.gitignore`; add CI step failing on any `" N"` duplicate.
   *Done-when:* find returns nothing; CI fails on a planted `Foo 2.tsx`; `rm -rf frontend/.next` then `next build` clean.
2. **Resolve-overlay phases.** Backend emits named phases during `resolve_turn` (`enemy_deciding → adjudicating → narrating → rendering`); `WargameShell` rotates them with rolling p50 ETA. (These become real phases in Phase 1 — name them correctly now.) Files: `routers/wargame.py`, `WargameShell.tsx`.
   *Done-when:* no static spinner >3s; phase names visible per turn.
3. **IA relabels.** Sidebar subtitle → "Turn-based wargame"; `/war-room` labeled "Advanced / Legacy"; help points to `/play` first.
   *Done-when:* no primary surface defaults a new user to War Room.
4. **Verify green.** `pytest`, `tsc --noEmit`, Jest.

---

## PHASE 1 — VERTICAL SLICE: India–China two-front (the proof)

Goal: one dyad (IND–CHN, with PAK as third actor) runs the **entire new loop**: knowledge context → trigger cards → Red cell → ladder engine → White v2 → advisor/teaching notes → AAR v2 (basic). Schema-first: WS-1A lands its contracts before 1B–1D start coding against them (1A publishes within day 1; mocks unblock parallel work).

### WS-1A: Knowledge slice + escalation engine (backend, foundation)
1. **Models + migration.** `backend/app/models/knowledge.py` per VISION §4.1: `kn_entities`, `kn_edges`, `kn_causal_rules`, `kn_intel_reports` (pgvector column nullable/deferred — plain migration now, embedding backfill in Phase 2). Alembic migration.
   *Done-when:* migration up/down clean; pydantic schemas in `schemas/knowledge.py` validate per-type payloads.
2. **Hand-authored slice data** in `backend/app/seed/knowledge/`: `doctrine_profiles.json` (IND, CHN, PAK — mine existing `doctrine_*_warfare.json` + `nuclear_arsenals.json` doctrine fields), `causal_rules_core.json` (≥25 rules incl. ≥8 IND-CHN/IND-PAK scoped), `escalation_ladders.json` (16-rung global + IND-CHN and IND-PAK overlays per VISION §4.5), `trigger_libraries.json` (≥5 IND-CHN triggers, ≥4 IND-PAK). Every record carries `sources[]` and `confidence`. LLM-draft then self-review for accuracy; mark `llm_draft` where not verifiable.
   *Done-when:* `seed_to_ontology.py` loader (idempotent, upsert-by-slug) loads all files; re-running produces zero diffs.
3. **Retrieval API.** `services/knowledge_retriever.py`: `get_dyad_context(iso_a, iso_b, rung, domains, budget_tokens) -> DyadContext` returning structured blocks with stable citation keys (`[doctrine:ind-cold-start]`). Unit-tested with the slice data.
   *Done-when:* returns doctrines, matching causal rules (condition-filtered by rung/domain), ladder overlay, triggers, precedents for IND-CHN inside the token budget; deterministic ordering.
4. **Escalation engine.** `services/escalation_engine.py`: `LadderState`, movement validation (|Δ|≤2 except flagged discontinuities), per-dyad thresholds, signals/off-ramps catalog, nuclear gate re-key (rung ≥13), v1 shim (`legacy_level × 1.6`, rounded, clamped).
   *Done-when:* unit tests cover movement rules, discontinuities, dyad overlays, shim; `nuclear_adjudicator` + `wargame_mechanics.filter_nuclear_choices` use rungs via the shim without behavior change for old sessions.
5. **Publish contracts:** `schemas/wargame.py` Scene v2 fields (VISION §4.4) + `RedTurn`, `AdjudicationResult`, `TriggerSet`, `DebriefReport` schemas, all optional/backward-compatible. Mirror in `frontend/src/lib/wargame.ts`.
   *Done-when:* old recorded scenes still validate; new fields typed both sides; this lands within day 1 so 1B–1D unblock.

### WS-1B ∥: Multi-agent turn loop (backend)
Depends on 1A contracts (mock `DyadContext` until 1A-3 lands).
1. **Red cell.** `prompts/cells/red_commander.md` (full text in VISION §4.4), `services/red_cell.py`: builds Red context from `DyadContext`, one cheap-tier call, validate→retry→fallback (fallback = doctrinally-default COA from causal rules, no commander_message). Wire model tier via existing litellm config (`red_model` setting, default cheap).
   *Done-when:* returns valid `RedTurn` for IND-CHN fixtures; fallback path tested; tokens recorded in existing telemetry.
2. **White v2.** Update `prompts/game_master/system.md` + `resolve_turn.md` per VISION §4.4 deltas (adjudicator-not-enemy role, binding adjudication block placeholder, binding ladder, advisor/teaching notes). White receives `RedTurn.committed_action` as fixed input.
   *Done-when:* emitted Scene v2 includes `ladder`, `enemy` (passed through from Red), `advisor_notes` (≤4, cited), `teaching_note`; rung moves validated by escalation engine — engine **rejects & repairs** (one retry with violation message) on illegal moves, clamps on second failure.
3. **Orchestration.** `wargame_master.resolve_turn()`: sequence = Red call → escalation/mechanics pre-compute → White call → engine validation → persist. Phase events emitted for WS-0.2's status UI. `start_game()` gains the same for turn 1 (Red provides opening posture).
   *Done-when:* full 5-turn IND-CHN game runs via pytest against recorded/mocked LLM; per-turn LLM calls = 2; old single-call path remains as fallback flag (`multi_cell_enabled`, default on for new sessions).
4. **Trigger engine.** `services/trigger_engine.py` + `prompts/scenario/trigger_engine.md` (full text VISION §4.5); endpoint `POST /api/wargame/triggers {dyad}` → `TriggerSet` (3 cards, cited, cached 24h per dyad). Start-war accepts `trigger_id`.
   *Done-when:* IND-CHN returns 3 varied, cited trigger cards; picking one seeds `scenario_config` + opening rung; free-text start path unchanged.

### WS-1C ∥: Frontend — the new turn experience
Depends on 1A-5 types (build against mocked scenes first).
1. **Opposing Commander panel.** New `components/wargame/EnemyCommanderPanel.tsx`: in-character message, expandable most-likely/most-dangerous COA cards with rationale + citation chips. Prominent slot in `WargameShell` (desktop: right column top; mobile: after situation).
   *Done-when:* renders from `scene.enemy`; absent for v1 scenes; citation chips link to Codex (stub link OK until Phase 2).
2. **Ladder UI v2.** Upgrade `EscalationMeter` → 16-rung ladder with band colors, rung names, direction arrow, signals/off-ramps badges; tap a rung-change → popover naming the causal mechanism. Docked compact strip on map.
   *Done-when:* renders `scene.ladder`; legacy scenes shim (×1.6); `EscalationFlash` shows rung names not numbers.
3. **Advisors + teaching.** `AdvisorNotes.tsx` (4 role-tagged notes with citations) + `TeachingNote` ribbon; `indicators_warnings` chips in SituationPanel; choice cards show `est_success` badge.
   *Done-when:* all render conditionally; aria-live preserved; mobile layout holds (390px).
4. **Start-War trigger flow.** `WargameHub`: picking a dyad/preset now fetches `/triggers` → 3 trigger cards (title, narrative, precedent line, freshness note) → pick → first-move choice → start. Free-text path stays as "Custom scenario".
   *Done-when:* IND-CHN two-front start flows hub→trigger cards→turn 1; loading/error states styled; tutorial unaffected.
5. **Adjudication reveal.** After resolve, collapsible "How this was decided" block: modifiers, roll band, explanation (renders `scene.adjudication`; works with stub data until Phase 4 fills it).

### WS-1D ∥: Analyst debrief (basic)
1. `prompts/cells/analyst.md` (full text VISION §4.4), `services/analyst.py`: strong-tier call over full turn log + `DyadContext`; `POST /api/wargame/sessions/{id}/debrief` (cached on session, generated once).
   *Done-when:* finished IND-CHN game yields `DebriefReport` with ≥3 cited decision reviews + ladder walkthrough; failure falls back to current AAR content.
2. **AAR v2 (basic).** Extend `AfterActionReport.tsx`: debrief sections, decision reviews with "Replay from turn N" buttons (existing branch mechanic), ladder trajectory sparkline.
   *Done-when:* AAR shows cited debrief; replay button branches to the named turn; share/replay regression-free.

### Phase 1 integration gate (run before calling the slice done)
- Full manual run: hub → IND-CHN two-front → trigger cards → 8+ turns with Red commander speaking, ladder moving legally with named mechanisms, advisors citing, nuclear gate at rung 13 → AAR v2 with citations → replay-from-turn-4 branch works.
- `pytest` + Jest + `tsc` green; old session replay unaffected; per-turn cost logged ≤ $0.10 at default tiers.

---

## PHASE 2 — Knowledge layer at scale ∥-able with Phases 4–5

### WS-2A: Full migration + retrieval hardening
1. Extend `seed_to_ontology.py` to map the ~60 graph-suitable seed files (mapping table per VISION §4.1; lookup files stay relational). Idempotent; provenance recorded in `sources`.
2. pgvector embeddings backfill job + semantic retrieval in `knowledge_retriever` (top-k precedents/rules by similarity when exact filters are thin).
3. Authoring pipeline: `scripts/author_knowledge.py` — LLM drafts records to schema, validates, writes with `confidence: llm_draft`; `/admin` review queue page to ratify → `curated`.
   *Done-when:* dyad context for any of 10 priority actors returns rich grounded blocks; draft→ratify flow demonstrated.

### WS-2B: Codex ↔ knowledge integration
Entity pages render from `kn_entities` (citations, freshness/confidence badges, "appears in your wars" backlinks); citation chips across game UI deep-link here; Codex route groups consolidated (Product Review P2.3/P2.4).
*Done-when:* clicking any in-game citation lands on a Codex entity page; no Codex route 404s; duplicate routes redirected.

## PHASE 3 — Researcher agent + Live Intel (after 2A)

### WS-3: Live intelligence
1. `prompts/research/researcher_system.md` (full text VISION §4.3); rewrite `services/research_agent.py` as the pipeline: adapters (existing `ingestion/*`) → batch → researcher call → `IntelRefresh` validation → upsert `kn_intel_reports` + low-risk entity/edge diffs auto-applied (`ingested`), risky diffs to admin review queue.
2. `POST /api/intel/refresh?dyad=` (admin) + monthly scheduled job per tracked dyad; freshness surfaced: hub preset cards + in-game intel badge (`FRESH 12d / STALE 94d`).
3. **Live Intel mode:** trigger engine consumes freshest report; scenario banner states collection date + hypothetical framing.
   *Done-when:* refresh on IND-CHN with live keys produces a cited report + applied diffs, idempotent on re-run; without keys, degrades gracefully; staleness visible in hub and in-game.

## PHASE 4 — Adjudication v2 ∥ (after Phase 1)

### WS-4: Matrix-game core
1. `services/adjudication.py`: plausibility gate for free-text (cheap classifier call; `implausible` → attempted-and-failed + teaching note), modifiers (force ratio via `math_models`, terrain from flashpoint dossiers, logistics, doctrine match), seeded bounded roll (seed persisted on session → deterministic replays), outcome band.
2. Inject the adjudication block into White's prompt as **binding**; populate `scene.adjudication`; `choices[].est_success` computed pre-emptively for the deck.
3. Outcome engine v2: per-scenario victory structs; mechanical outcome authoritative, LLM field advisory; score decomposition (objectives/force/ladder discipline/off-ramps) persisted for the Analyst.
   *Done-when:* same session seed + same choices ⇒ identical bands; White narration never contradicts band (validation test on 20 recorded turns); free-text "teleport my carriers" gets adjudicated-as-failed with teaching note; AAR shows score components.

## PHASE 5 — Visualization ∥ (after Phase 1; frontend-heavy)

### WS-5: Op-map + visual language + TTS
1. **Op-map layer** in `TacticalMap.tsx` + new `OpMapLayer.tsx`: unit symbology markers (friendly/hostile × domain), animated movement/strike arcs between turns, front shading, flashpoint icons, docked ladder strip. Pure SVG/MapLibre from Scene data.
2. **Fallback unification:** `TheaterDiagram` replaced by the same OpMapLayer over a neutral grid — fallback ≈ primary.
3. **Visual language for gen art:** style-anchor prompt fragments per scenario ("declassified briefing art"); rung ≥14 never requests imagery (Tier-1 only); per-game image cap (12) enforced in `image_gen.py`.
4. **TTS (optional, flag-gated):** `services/tts_gen.py` provider-pattern; Red commander message + mission brief audio, cached per turn, off by default; player toggle in settings.
   *Done-when:* a full game with image provider disabled still looks intentional (op-map everywhere); with provider, art slots in without layout shift; TTS plays Red's message when enabled; reduced-motion respected on arcs.

## PHASE 6 — Learning loop, full (after 1, 4)

### WS-6: Teaching surfaces
1. "Why?" affordance on every rung change → causal-rule popover (rule, mechanism, analogs, sources).
2. Interactive ladder walkthrough in AAR (scrub trajectory; each move shows mechanism + the off-ramp that existed).
3. **Divergence view:** after replay-with-different-choice, side-by-side timeline compare (rung trajectories + key events + outcome) `components/wargame/DivergenceView.tsx`; entry from My Wars branch tree.
4. On-demand "explain this turn" (Analyst, single-turn scope) from the TurnLog.
   *Done-when:* a player can finish a war, branch turn 4, and see the two timelines diverge with explanations; every ladder move in any session is explorable.

## PHASE 7 — Scale-out & productization (last)

### WS-7
1. Author knowledge packs for remaining priority dyads (IND-PAK, CHN-TWN+USA, RUS-NATO, IRN-ISR) via the Phase-2 pipeline; each gets curated triggers + ladder overlays; hub shows 5 rich presets with hooks.
2. Modes config (Guided default / Sandbox / Historical recreation ×2 scenarios: Kargil, 1995-96 Strait / Live Intel) + difficulty (Red most-likely / mix most-dangerous / pattern-exploiting).
3. Cost controls: per-session token budget meter (extend image-budget mechanism), Budget-mode toggle, per-game cost in admin telemetry + optional player display.
4. Production posture: secrets env-only mode (Product Review P3.1), disclaimer/framing audit across all surfaces, content-policy regression tests on image prompts.
   *Done-when:* 5 dyads playable end-to-end in all modes; per-game cost visible and capped; hosted deploy writes no plaintext keys.

---

## Final integration & review gate (the session owner runs this with the reviewing agent)
1. `pytest` full suite green (note count vs baseline 345); Jest green (baseline 139); `tsc --noEmit`, `ruff`, `next build` clean.
2. Scripted E2E (extend `scripts/smoke-errant-missile.sh` → `smoke-two-front.sh`): start → triggers → 8 turns (incl. 1 free-text, 1 off-ramp, 1 nuclear-gate attempt pre-rung-13 expecting refusal) → AAR → debrief → branch → divergence.
3. Replay compatibility: a pre-redesign session replays without errors.
4. Cost audit: log shows ≤ $0.10/turn default tiers, ≤ $1.50/game with images.
5. Grounding spot-check: 10 random citations resolve to real knowledge entities with real sources.
6. Voice check: Red never breaks character; White never demonizes a side; every debrief contains the educational-simulation disclaimer.
