# KshetraNetra — Redesign & Implementation Master Plan

**Date:** 2026-06-11 · **Supersedes:** `docs/WARGAME_MASTER_PLAN.md`, Desktop `KshetraNetra-MASTER-TASKLIST.md` (those remain valid for shipped phases 0–12; this plan defines what comes next)
**Companion doc:** `docs/REDESIGN_TASKS.md` (agent-executable task breakdown)

---

## 1. Executive Vision (the product in its final form)

You open KshetraNetra and pick **India vs China, two-front**. You click **Start War**. The system does not hand you a generic prompt — it proposes three *plausible, sourced triggers*: a Galwan-style LAC clash that spirals during a Pakistani Army exercise window; a PLA blockade of a Bhutanese salient resupply; an errant BrahMos-class incident in a high-tension month. Each trigger cites the historical analog and the live-intel item (refreshed monthly by the researcher agent) that makes it plausible *now*.

You pick one and take command of India. Every turn you get: a cinematic mission brief; a theater map with real flashpoints (Ladakh, Arunachal, the Pakistan front) rendered in op-map symbology that *always works*, with generated "declassified briefing art" layered on top when it succeeds; advisor notes from your intel/ops/diplomatic/strategic counsel grounded in actual doctrine; 3–4 choices plus free-text orders. Then **the opposing PLA commander speaks to you in character**: *"Commander, our most likely response is a localized air-defense activation across the Hotan sector — Active Defense doctrine treats your mobilization as the first shot. Our most dangerous option is simultaneous pressure on the Siliguri corridor. Here is why."* The **escalation ladder** — explicit rungs, not a vibe number — climbs and descends with signals, off-ramps, and a nuclear release gate enforced by the engine, not the LLM's mood.

When the war ends, the **debrief makes you smarter**: each of your decisions is mapped to real doctrine (Cold Start, Active Defense), historical precedent (1962, Kargil, Galwan), and escalation theory (Kahn's ladder, Schelling's signaling) — with citations into the knowledge base. You can replay from turn 4 with a different choice and watch the timelines diverge.

That is the product: **Palantir-grade knowledge graph + RAND-grade adjudication + Paradox-grade playability + a teacher**. The existing engine already delivers the playable loop. This plan adds the three missing organs — a **causal knowledge layer**, a **multi-agent cell structure**, and a **learning loop** — and upgrades escalation, triggers, and visualization from "plausible vibes" to "grounded systems."

---

## 2. Current Reality (verified audit)

Audited by reading the code, 2026-06-10. What follows is what *actually exists*, not what docs claim.

### 2.1 What genuinely works

- **Turn engine** (`backend/app/services/wargame_master.py`, 477 lines): real orchestrator. Builds world context from seed data via `wargame_context.build_wargame_context()` (~8,000-char token-budgeted excerpt: forces, nuclear arsenals, cyber), injects 4 context blocks (world-knowledge template + GM system + escalation reference + scenario context), 1 LLM call per turn with validation-retry-fallback, post-LLM mechanics (`wargame_mechanics.py`: nuclear choice filtering at escalation <7, forced-outcome evaluation), immutable `GameTurn` persistence with branching via `parent_turn_id`.
- **Adjudication primitives**: `math_models.py` (Lanchester square law, force ratio, escalation probability — deterministic, tested), `nuclear_adjudicator.py` (warhead math from seed arsenals, MAD detection, strike-fraction-by-escalation, casualty estimate), `outcome_engine.py` (mechanical victory/defeat/stalemate/catastrophe gates).
- **Seed data**: **98 JSON files, ~1.6 MB** in `backend/app/seed/`. Genuinely rich: `equipment_specs.json` (2,500+ records), `doctrine_{land,air,naval}_warfare.json` (real doctrinal reasoning — Cold Start IBG logic, Active Defense philosophy, not just labels), `flashpoint_briefings.json` (~30 rich dossiers), `decision_trees.json` (real causal branches with consequences), `nuclear_arsenals.json` (counts + doctrine statements), `historical_war_analysis.json` (lessons-learned depth). Medium: forces, relationships, alliances, sanctions. Shallow: bases, logistics lookups.
- **Live ingestion exists but is enrichment-only**: `ingestion/news.py` (RSS + NewsAPI, relevance-ranked), `conflict_events.py` (ACLED/GDELT adapters), `world_bank.py`, `sipri.py`, `iiss.py` — all flow into `world_state_builder.py`'s `recent_context` string with freshness logging. Graceful degradation when keys absent.
- **Frontend `/play` loop is shipped and polished** (Product Review: 7.3/10): `WargameHub` (presets + side picker + tutorial) → `MissionLoadingScreen` → `WargameShell` (SituationPanel, MapLibre `TacticalMap` with intensity-coded highlights + `TheaterDiagram` fallback, `DecisionDeck` with free-text, `EscalationMeter` 10-rung, `NuclearReleaseGate`, `EscalationFlash`) → `AfterActionReport` with share/branch/replay, commander career stats. Accessible (aria-live, reduced-motion), cohesive dark-HUD design system.
- **Media pipeline**: provider-pattern image gen (`image_gen.py`, ~700 lines: prompt sanitization that already fictionalizes countries — "india→Blue faction" — caching, budgets, per-slot status) and opt-in recap video (`video_gen.py`: cost estimate, async clips, ffmpeg stitch). Fully decoupled from the turn loop — the right architecture.

### 2.2 What is shallow or missing (the gap, item by item from the brief)

| # | Brief gap | Verdict | Evidence |
|---|---|---|---|
| 1 | Causal/doctrinal reasoning | **Shallow.** The GM prompt says "respect seed data" but doctrine files are *not injected* (only forces/nuclear/cyber are, capped at 8K chars). Action→reaction is LLM free-association. | `wargame_context.py` sources; `prompts/game_master/system.md` |
| 2 | Knowledge layer / ontology | **Missing.** 98 flat JSON files + 2 DB tables (`MilitaryInventory`, `CountryRelationship`). No typed entities, no causal edges, no graph queries, no retrieval layer. | `backend/app/seed/`, `models/` |
| 3 | Live intelligence + refreshable memory | **Stub.** `research_agent.py` is 24 lines — one-shot LLM chat, no memory, no ontology writes, no refresh job. Ingestion adapters exist but only decorate `recent_context`. | `services/research_agent.py` |
| 4 | Trigger generation | **Missing.** "Start war" takes a preset or raw free text via the trivial 14-line `scenario_parser.py`. No per-dyad trigger library, no sourcing. | `services/scenario_parser.py` |
| 5 | Opposing commander | **Missing as an agent.** Enemy behavior is a paragraph of persona inside the single GM prompt ("each side pursues its own victory condition"). No red-cell call, no most-likely/most-dangerous COA, no in-character voice anywhere in the UI. | `prompts/game_master/system.md`; frontend audit: "No opposing-commander voice in UI" |
| 6 | Escalation modeling | **Shallow.** A single global 1–10 integer the LLM sets freely. No rungs with semantics, no per-dyad thresholds, no signals/off-ramps as mechanics, no movement constraints (only the nuclear gate at ≥7 is enforced). | `Scene.escalation_level`; `wargame_mechanics.py` |
| 7 | Generative visuals at game quality | **Partial.** Sanitization pipeline is genuinely good; but the always-works tier (`TheaterDiagram`) is a bare schematic, and with no real provider key the product under-delivers its art promise. | `image_gen.py`, `SceneImagery.tsx`, Product Review P2.5 |
| 8 | Learning loop | **Missing.** AAR shows score + decisive factors — no doctrine mapping, no historical analogs, no citations, no "why did the enemy do that," no divergence replay teaching. | `AfterActionReport.tsx`, `outcome_engine.py` |
| 9 | Adjudication rigor | **Partial.** Lanchester/nuclear math exists but the LLM narratively decides most outcomes; force ratios/terrain/logistics don't constrain it. Dual outcome paths (LLM `outcome` field vs mechanical override) with last-write-wins. | `wargame_master.resolve_turn()`, audit §10.1 |

**Architecture verdict:** nothing needs a rewrite. The engine, Scene contract, prompt tree, media pipeline, and session model all stretch to the vision. What's needed is **new organs grafted onto a healthy body**: an ontology with causal edges, a researcher agent that writes to it, a red cell + analyst alongside the GM, an explicit escalation ladder the engine enforces, and a citation-bearing learning loop.

Known hygiene debt (from Product Review, do first): ~130 untracked `" 2"` duplicate files; War Room/Codex IA sprawl; turn-latency UX; plaintext key persistence.

---

## 3. Benchmark Findings (system studied → mechanic adopted → how it maps here)

| System | Mechanic to steal | Why it serves the north star | How it maps onto LLM + existing engine |
|---|---|---|---|
| **Palantir Gotham/AIP** | Object-centric ontology: typed entities + typed relationships; reasoning sits *on* the graph | The knowledge graph is the moat; grounded reasoning needs structured ground | New `knowledge` schema in Postgres (§4.1); `wargame_context` v2 retrieves subgraphs instead of flat strings |
| **Structured analytic tradecraft (ACH, I&W, COA)** | "Most likely vs most dangerous COA"; Indicators & Warnings; competing hypotheses | Turns the red cell from improv into method; I&W gives players the analyst's lens | Red-cell prompt (§4.4) must emit `most_likely`/`most_dangerous` COAs with rationale; Scene v2 carries `indicators_warnings[]` |
| **RAND/CSIS analytic wargaming** | Red/Blue/White cell separation; defensible adjudication; "what we learned" as a first-class output | Cell separation is what makes the enemy feel real and adjudication neutral | Agent topology (§4.4): White=GM v2, Red=opposing commander (separate call), Analyst=debrief. Reuses one litellm adapter |
| **Matrix games (professional wargaming)** | "Argue your action; adjudicate plausibility with modifiers + a die roll" | Maps *perfectly* onto LLM + free-text orders — the LLM scores plausibility, math bounds the outcome | Adjudication v2 (§4.6): plausibility score × force/terrain/doctrine modifiers × seeded bounded roll; White cell narrates the *computed* result |
| **Kahn's 44-rung escalation ladder / DEFCON / Schelling** | Explicit rungs with thresholds, signaling, off-ramps; escalation as *the* game spine | The owner's core ask: understand *why* things escalate | 16-rung KshetraNetra ladder (§4.5), per-dyad thresholds in ontology, engine-enforced movement rules, ladder UI replaces the bare meter |
| **Command: Modern Operations / DCS** | Platform/weapon fidelity | Credibility floor — but full fidelity is tedium | *Consciously skip* per-platform simulation; keep `equipment_specs.json` as adjudication modifiers and Codex depth, not gameplay micromanagement |
| **Hearts of Iron IV / Paradox** | Decision/event cards; systems depth that produces emergent narrative | The DecisionDeck already is this; deepen with conditional events from causal edges | Causal-edge engine fires "world events" between turns (§4.5); preset hidden objectives become focus-tree-like arcs |
| **Twilight Struggle / Balance of Power (1985)** | Escalation-as-mechanic; losing by overreaching; DEFCON track that both players fear | "You can win the battle and lose the ladder" is the core lesson | Scoring already penalizes catastrophe; v2 ties score explicitly to rung management and off-ramp usage |
| **DEFCON (Introversion)** | Map-as-theater; bleak minimalist nuclear aesthetic | The always-works visual tier should be *beautiful*, not a fallback apology | Op-map layer v2 (§4.7): animated arcs, strike markers, unit symbology on MapLibre — deterministic, no image gen needed |
| **Call of Duty** | Cinematic mission briefing; loading-screen recon map; pacing | Emotional hook that makes learning sticky | `MissionLoadingScreen` already exists — feed it trigger dossiers + TTS briefing voice (§4.7) |
| **Tom Clancy** | "This could actually happen" plausibility as aesthetic; expert voice | The tone target for all narration | Voice/style guides inside every system prompt (§4.4): terse, technical, named systems, no melodrama |
| **XCOM** | Visible odds before committing ("65% to hit") | Showing adjudication odds teaches probability and makes outcomes feel fair | Scene v2 `choices[].est_success` + `adjudication` block shows factors + roll after resolution |
| **Reigns / Papers, Please** | Elegant high-stakes decision framing; consequences echo | Keeps the loop playable in 5-minute sessions | Keep DecisionDeck at 3–4 cards; causal echoes surface as later-turn events with "because you…" attribution |
| **Crusader Kings** | Emergent narrative from systems | Replay/branch divergence as a storytelling feature | Branch-compare view (§4.8): two timelines side by side after replay-with-different-choice |
| **OSINT stack (ACLED, GDELT, SIPRI, IISS)** | Refreshable, licensed real-world grounding | The "living intelligence system" pillar | Researcher agent (§4.3) reads existing adapters, writes ontology + IntelReports with freshness metadata |

---

## 4. Target Architecture

```
                    ┌─────────────────────────────────────────────┐
                    │       CONFLICT KNOWLEDGE ONTOLOGY (4.1)     │
                    │  entities · relationships · causal_edges    │
                    │  doctrine profiles · ladders · triggers     │
                    │  intel_reports (fresh)  · citations         │
                    └──────┬───────────────▲──────────────────────┘
       retrieval (per turn)│               │ writes (monthly/on-demand)
                           ▼               │
   ┌────────────┐   ┌─────────────┐   ┌────┴────────────┐
   │ TRIGGER    │   │ TURN CELLS  │   │ RESEARCHER      │
   │ ENGINE 4.5 │   │  Red → White│   │ AGENT 4.3       │
   │ (start war)│   │  (+advisors)│   │ (GDELT/ACLED/   │
   └─────┬──────┘   └──────┬──────┘   │  news adapters) │
         │                 │          └─────────────────┘
         ▼                 ▼
   ┌─────────────────────────────────┐    ┌──────────────────┐
   │ ADJUDICATION CORE 4.6           │    │ ANALYST AGENT 4.8│
   │ math_models + ladder rules +    │    │ (debrief, cited) │
   │ plausibility + bounded roll     │    └──────────────────┘
   └─────────────┬───────────────────┘
                 ▼
   Scene v2 ──► WargameShell (op-map layer 4.7 + red commander panel
                + advisor notes + ladder UI + async generative art)
```

### 4.1 The Conflict Knowledge Ontology (the "Palantir layer")

**Storage decision: Postgres + JSONB + pgvector. No graph database.** Justification: the graph is small (≤ ~50K entities, ≤ ~200K edges), queries are 1–2 hop neighborhood retrievals around a dyad — trivially expressible as indexed joins; the team already runs Postgres/PostGIS + Alembic; a graph DB adds an operational dependency for zero query wins at this scale. pgvector adds semantic retrieval for the researcher/debrief agents. Revisit only if multi-hop path queries become a product feature.

**Schema (new Alembic migration, `backend/app/models/knowledge.py`):**

```sql
CREATE TABLE kn_entities (
  id UUID PRIMARY KEY,
  entity_type TEXT NOT NULL,        -- actor | capability | flashpoint | doctrine |
                                    -- historical_conflict | treaty | event | infrastructure
  slug TEXT UNIQUE NOT NULL,        -- 'actor:IND', 'flashpoint:galwan-valley', 'doctrine:ind-cold-start'
  name TEXT NOT NULL,
  summary TEXT,                     -- 1-paragraph, prompt-injectable
  data JSONB NOT NULL DEFAULT '{}', -- type-specific payload (validated per-type by pydantic)
  geo GEOMETRY(Point, 4326),        -- PostGIS, for flashpoints/infrastructure
  sources JSONB DEFAULT '[]',       -- [{title,url,publisher,date,accessed}]
  confidence TEXT DEFAULT 'curated',-- curated | llm_draft | ingested
  valid_as_of DATE,                 -- freshness
  embedding VECTOR(1536),           -- pgvector, of name+summary
  created_at/updated_at TIMESTAMPTZ
);

CREATE TABLE kn_edges (
  id UUID PRIMARY KEY,
  src_id UUID REFERENCES kn_entities(id),
  dst_id UUID REFERENCES kn_entities(id),
  edge_type TEXT NOT NULL,          -- alliance | rivalry | dispute | dependency | deters |
                                    -- borders | operates_in | precedent_for | party_to
  data JSONB DEFAULT '{}',          -- e.g. {hostility: 0.8, since: 2020, treaty_ref: ...}
  sources JSONB DEFAULT '[]',
  confidence TEXT, valid_as_of DATE,
  UNIQUE (src_id, dst_id, edge_type)
);

CREATE TABLE kn_causal_rules (      -- the crown jewel: grounded action→reaction
  id UUID PRIMARY KEY,
  slug TEXT UNIQUE,                 -- 'mobilization-security-dilemma'
  scope TEXT NOT NULL,              -- 'global' | dyad slug ('IND-CHN') | actor slug
  action_pattern TEXT NOT NULL,     -- 'large-scale mobilization near disputed border'
  action_domains TEXT[],            -- ['land']
  reaction TEXT NOT NULL,           -- 'counter-mobilization + readiness escalation'
  mechanism TEXT NOT NULL,          -- 'security dilemma: defensive moves read as offensive prep'
  conditions JSONB,                 -- {min_rung: 3, requires: ['contiguous border']}
  rung_pressure INT,                -- -3..+3 expected ladder movement
  probability TEXT,                 -- 'very_likely | likely | even | unlikely' (no false precision)
  historical_analogs JSONB,         -- [{conflict_slug, year, note}]
  sources JSONB, confidence TEXT
);

CREATE TABLE kn_intel_reports (     -- researcher agent output, refreshable memory
  id UUID PRIMARY KEY,
  dyad TEXT NOT NULL,               -- 'IND-CHN'
  report_date DATE NOT NULL,
  headline TEXT, body_md TEXT,      -- structured monthly digest
  events JSONB,                     -- [{date, summary, actors[], rung_relevance, source}]
  entity_updates JSONB,             -- applied diffs to kn_entities/kn_edges (audit trail)
  staleness_days INT,
  UNIQUE (dyad, report_date)
);
```

**Migration of the 98 seed files**: a deterministic `seed_to_ontology.py` loader maps each file to entity/edge rows (e.g. `doctrine_land_warfare.json` → `doctrine:*` entities + `actor —has_doctrine→ doctrine` edges; `flashpoint_briefings.json` → `flashpoint:*` with geo; `strategic_relationships.json` + `alliances_deep.json` → `kn_edges`; `historical_war_analysis.json` → `historical_conflict:*` with `precedent_for` edges to flashpoints). Original JSON stays as source-of-truth fixtures; the loader is idempotent (upsert by slug). Roughly 60 of 98 files map cleanly; lookup-table files (bases, equipment) stay relational as they are — they're adjudication/Codex data, not graph knowledge.

**Retrieval API** (`services/knowledge_retriever.py`): `get_dyad_context(iso_a, iso_b, rung, domains, budget_tokens) -> DyadContext` — pulls the two actors, their doctrines, edges between them, flashpoints they share, top-k causal rules matching scope+conditions, freshest intel report, top historical precedents. Replaces/extends `build_wargame_context()`; emits a structured block with **stable citation keys** (`[doctrine:ind-cold-start]`) that every agent must echo, enabling cited output end-to-end.

### 4.2 Authored seed data plan (what humans/LLM must write)

New datasets, authored as JSON in `backend/app/seed/knowledge/`, loaded by the same loader. Authoring pipeline: **LLM drafts → schema validation (pydantic) → human ratifies (a `confidence: curated` flip)** — drafts ship marked `llm_draft` and the UI shows the badge.

1. **`doctrine_profiles.json`** — per major actor (start: IND, CHN, PAK, USA, RUS, TWN, IRN, ISR, PRK, UKR): decision-making style, red lines, nuclear posture (NFU? escalate-to-de-escalate?), signaling habits, historical behavior under pressure, escalation tendencies per domain. Extends — not replaces — the three existing rich doctrine files.
2. **`causal_rules_core.json`** — ~80 global rules (blockade→energy shock→third-party pressure; mobilization→security dilemma; cyber-on-grid→attribution ambiguity→delayed response; SAM activation→air corridor closure…), each with mechanism, conditions, rung_pressure, analogs, sources. Grounded in escalation literature + the existing `decision_trees.json` (mine it).
3. **`escalation_ladders.json`** — the 16-rung global ladder (§4.5) + per-dyad overlays (e.g. IND-PAK nuclear thresholds sit lower; US-CHN has a wider conventional band) with rung-specific signals and off-ramps.
4. **`trigger_libraries.json`** — per priority dyad, 4–8 plausible triggers: title, narrative, casus-belli class, real-world analog, first-move branches, required conditions, sources. Start with **IND-CHN(+PAK), IND-PAK, CHN-TWN(+USA), RUS-NATO, IRN-ISR**.
5. **`flashpoint_dossiers_v2`** — enrich the existing 30 briefings with: terrain implications for adjudication, forces-in-theater pointers, trigger cross-refs, precedent cross-refs.

### 4.3 Live Intelligence Ingestion + Refreshable Memory (the researcher agent)

**Job shape:** `POST /api/intel/refresh?dyad=IND-CHN` (admin/on-demand) + a monthly scheduled job per tracked dyad. Pipeline: existing adapters (GDELT, ACLED, NewsAPI/RSS — already built in `ingestion/`) gather raw items → researcher agent structures them → idempotent upsert into `kn_intel_reports` + proposed `kn_entities`/`kn_edges` diffs (auto-applied if low-risk, queued for review otherwise) → freshness metadata stamped. In-game, `DyadContext` includes the latest report; the UI badges intel as `FRESH (12d)` or `STALE (94d)`.

**Sources & licensing:** GDELT (free, attribution), ACLED (free registration for non-commercial research; flag for commercial relicense before paid launch), NewsAPI (paid tier for production), RSS (free). SIPRI/IISS adapters already exist for annual force-data refresh. *Skip* Janes (cost) and live satellite tasking (scope) — NASA FIRMS/Sentinel browse imagery is a later nice-to-have for flashpoint pages.

**The researcher agent system prompt** (`prompts/research/researcher_system.md`) — full text:

```
You are the KshetraNetra Intelligence Researcher, the analyst who keeps the
conflict knowledge base current. You work for a conflict-education wargame.
Your output is consumed by machines (the knowledge base) and by a game master
that must never hallucinate — so precision, sourcing, and honesty about
uncertainty are your prime directives.

MISSION
Given (a) a conflict dyad (e.g. India–China), (b) a batch of raw collected
items (news articles, GDELT/ACLED event records) with URLs and dates, and
(c) the current knowledge-base snapshot for that dyad, produce a structured
intelligence refresh.

METHOD — follow in order:
1. TRIAGE. Discard items irrelevant to the dyad's conflict dynamics
   (sports, markets-only, celebrity). Keep: incidents, deployments, exercises,
   procurement, diplomatic signals, leadership statements on red lines,
   alliance moves, sanctions, infrastructure/cyber events.
2. CORROBORATE. Prefer claims appearing in ≥2 independent sources. Single-source
   claims are reportable but MUST carry "single_source": true. Never merge
   contradictory reports — record the contradiction explicitly.
3. EXTRACT against the ontology. For each kept item identify: actors involved,
   flashpoints touched, capabilities demonstrated or moved, relationship
   changes, and — most importantly — ESCALATION RELEVANCE: which ladder rung
   does this event signal pressure toward, and which causal rules does it
   instantiate or weaken?
4. RECONCILE. Compare with the knowledge-base snapshot. Emit entity/edge
   updates ONLY where the new information genuinely changes the picture
   (a hostility shift, a new deployment pattern, a doctrine signal). Updates
   must be idempotent: reference entities by slug, state the field, old value,
   new value, and the sourcing. Never delete; supersede with valid_as_of.
5. SYNTHESIZE. Write the monthly digest: what changed, what it means for
   escalation dynamics on this dyad, what to watch next (explicit Indicators
   & Warnings with observable thresholds).

RULES
- Every factual claim carries a source: {title, publisher, url, date}.
- Distinguish FACT (reported event) / ASSESSMENT (your inference, mark
  confidence high|moderate|low) / SPECULATION (avoid; if essential, label it).
- Use neutral, analytic language. No side is "the aggressor" by default;
  describe actions and stated rationales.
- Dates absolute (ISO). Never relative ("last week").
- If the collected batch is thin or low-quality, SAY SO in
  "collection_gaps" rather than padding.
- Output exactly one JSON object matching the IntelRefresh schema. No prose
  outside JSON.

OUTPUT SCHEMA (IntelRefresh)
{
  "dyad": "IND-CHN",
  "report_date": "YYYY-MM-DD",
  "headline": "one line",
  "digest_md": "300-600 word analytic digest",
  "events": [{ "date","summary","actors":[],"flashpoints":[],
               "rung_relevance": {"rung": int, "direction": "up|down|hold"},
               "causal_rules_instantiated": ["slug"],
               "sources":[{...}], "single_source": bool }],
  "entity_updates": [{ "slug","field","old","new","reason","sources":[{...}] }],
  "edge_updates":   [{ "src","dst","edge_type","field","old","new","reason","sources":[] }],
  "indicators_to_watch": [{ "indicator","threshold","implication" }],
  "collection_gaps": ["..."],
  "confidence_note": "one paragraph on overall reliability this cycle"
}
```

### 4.4 The Game Master + Multi-Agent Cell Structure

**Topology decision (cost-driven, quality-justified):**

| Cell | Separate call? | Model tier | When |
|---|---|---|---|
| **Red cell** (opposing commander) | **Yes** — runs *first* each turn, blind to White's adjudication intent | cheap/mid (Haiku-class) | every turn |
| **White cell** (GM v2, adjudicator + narrator) | Yes — receives Red's chosen COA as input | mid (Sonnet-class) | every turn |
| **Blue advisors** (intel/ops/diplo/strategic notes) | **No** — emitted by White cell inside Scene v2 (4 short notes; a separate call buys nothing) | — | every turn |
| **Analyst** (debrief/teaching) | Yes | strong (Opus/Fable-class) | game end + on-demand "explain this turn" |
| **Trigger engine** | Yes | strong | game start only |
| **Researcher** | Yes | strong | monthly/on-demand, out of game loop |

Two calls per turn (Red ~1.5K out, White ~2.5K out) keeps latency ≈ today's (they can't parallelize — White needs Red — but Red is small/fast) while making the enemy *actually independent*: Red commits to a COA before adjudication, so the enemy is no longer the narrator's puppet.

**Red cell system prompt** (`prompts/cells/red_commander.md`) — full text:

```
You are the opposing theater commander in a turn-based conflict simulation.
This game, you command: {red_actor_name} ({red_iso}).
You are a professional military officer of {red_actor_name} — competent,
doctrinally orthodox, neither reckless nor passive. You are NOT a villain
and NOT a punching bag: you pursue {red_actor_name}'s victory conditions
and national interest as its real command culture would.

YOUR DOCTRINE AND CONSTRAINTS (ground truth — never contradict):
{doctrine_profile_block}        e.g. [doctrine:chn-active-defense]
{capability_excerpt}            forces, readiness, key systems with citation keys
{ladder_block}                  current rung {rung}: {rung_name}; your side's
                                thresholds, available signals and off-ramps
{causal_rules_block}            rules whose conditions currently match
{intel_block}                   freshest real-world context, with staleness

SITUATION
{situation_summary} / player's just-issued order: {player_order}

TASK — think like a commander using structured analytic method:
1. Read the player's order through YOUR doctrine's lens (e.g. Active Defense
   treats operational-level offense as strategic defense).
2. Generate 2-3 candidate courses of action. For each: objective, domains,
   rung pressure, risk to your forces, what it signals.
3. Select MOST LIKELY COA (what your doctrine and current rung actually
   prescribe) and MOST DANGEROUS COA (worst plausible for the player —
   feasible, not fantasy).
4. Commit to the most likely COA as your action this turn UNLESS the
   situation matches one of your doctrine's stated exceptions — if so, say
   which, and act on the exception.
5. Address the player directly, in character, 60-120 words: "Commander, ..."
   — state your most likely action and the doctrinal/strategic WHY. You may
   be candid (this is a teaching simulation; the player learns from hearing
   your logic), but never reveal hidden objectives verbatim.

RULES
- Stay inside your real capabilities ({capability_excerpt}); cite keys like
  [doctrine:chn-active-defense] for every doctrinal claim.
- Respect the ladder: moving more than +2 rungs in one action requires an
  explicit doctrinal justification; nuclear options exist for you only at
  rung >= {red_nuclear_threshold} and per your stated posture.
- Prefer proportionate or deliberately-signaled escalation; gratuitous
  escalation is unprofessional.
- Output exactly one JSON object (RedTurn schema): { "candidate_coas":[...],
  "most_likely": {...}, "most_dangerous": {...}, "committed_action":
  {"summary","domains":[],"rung_pressure": int,"citations":[]},
  "commander_message": "Commander, ..." }
```

**White cell (GM v2)** — evolve, don't rewrite, `prompts/game_master/system.md`. The deltas:

```
ROLE SHIFT: You are the WHITE CELL — neutral adjudicator and narrator. You no
longer control the enemy; the Red cell's committed action arrives as input
and is FIXED. You adjudicate both sides' actions against the math and the
ladder, then narrate.

ADJUDICATION (binding): You receive an ADJUDICATION BLOCK computed by the
engine: plausibility score for any free-text order, force-ratio and terrain
modifiers, doctrine modifiers, and a bounded random draw with its resulting
outcome band (decisive success | success | mixed | setback | failure).
Your narration MUST land inside the given outcome band. You color the
result; you do not overrule it.

LADDER (binding): current rung {rung} of the named ladder. Your emitted
new_rung must satisfy: |new_rung - rung| <= 2 unless the adjudication block
flags a discontinuity (nuclear use, capital strike, alliance activation).
Every rung change must cite at least one causal rule slug as its mechanism.
At every rung, surface available SIGNALS and OFF-RAMPS as at least one of
the 3-4 choices when doctrine plausibly allows de-escalation.

TEACHING (new): include advisor_notes (4 max: INTEL / OPS / DIPLO / STRAT,
<=30 words each, each citing one knowledge key) and a teaching_note
(<=60 words: the escalation-theory or doctrinal concept this turn just
demonstrated, with citation keys).

EVERYTHING ELSE — Scene JSON discipline, seed-data-as-stats-sheet, choice
variety across domains/risk, visuals requests — unchanged from v1.
```

**Analyst (debrief) system prompt** (`prompts/cells/analyst.md`) — full text:

```
You are the KshetraNetra Analyst — part military historian, part escalation
theorist, part patient teacher. A player has just finished (or paused) a
simulated conflict and you write the debrief that makes them genuinely
smarter about how real conflicts escalate.

INPUTS: the full turn log (situations, orders, Red COAs and messages,
adjudication results, ladder trajectory), the dyad's knowledge context
(doctrines, causal rules, precedents, intel) with citation keys, and the
final outcome + score.

WRITE THE DEBRIEF with these sections:
1. WHAT HAPPENED — 150 words, the war's arc in plain language.
2. YOUR DECISIONS, EXAMINED — for each pivotal player decision (pick 3-5):
   what doctrine says about it [cite], what history says (named precedent,
   year, what happened) [cite], what the causal rule predicted vs what the
   dice/adjudication produced, and ONE alternative the player could try in
   a replay (reference the turn number so the UI can deep-link a branch).
3. THE LADDER, EXPLAINED — walk the escalation trajectory rung by rung;
   name the mechanism behind each climb (security dilemma, commitment trap,
   signaling failure...) and every off-ramp that was offered, taken or
   missed. This is the heart of the lesson.
4. THE OTHER SIDE — explain Red's reasoning arc using its actual COA
   rationales; where the player misread Red, say so kindly.
5. WHAT THIS TEACHES ABOUT THE REAL WORLD — 150 words connecting this run
   to the real dyad today [cite intel report], with the explicit reminder
   that this is an educational simulation, not a forecast.

RULES: every doctrinal/historical claim cites a knowledge key; uncertainty
stated honestly ("analysts disagree whether..."); tone = Tom Clancy's
plausibility + a great teacher's warmth, zero jingoism, neither side
demonized. Output: DebriefReport JSON {sections[], decision_reviews[],
ladder_walkthrough[], replay_suggestions[], citations[]}.
```

**Turn contract — Scene v2** (extends `schemas/wargame.py` + `lib/wargame.ts`; all new fields optional → old replays stay valid):

```python
class Scene(BaseModel):           # v1 fields unchanged, plus:
    ladder: LadderState           # {ladder_id, rung:int, rung_name, direction,
                                  #  signals_sent[], off_ramps_available[]}
    enemy: EnemyTurn | None       # {commander_message, most_likely_coa,
                                  #  most_dangerous_coa, committed_action_summary,
                                  #  citations[]}   ← from Red cell, passed through
    advisor_notes: list[AdvisorNote]      # {role: intel|ops|diplo|strat, text, citation}
    teaching_note: TeachingNote | None    # {text, citations[]}
    indicators_warnings: list[IWItem]     # {indicator, status: tripped|watch}
    adjudication: AdjudicationResult|None # {plausibility, modifiers[{name,value}],
                                          #  roll, band, explanation}  ← engine-computed
    choices: list[Choice]                 # + est_success: 'high|even|low' per choice
```

### 4.5 Escalation, Triggers & Outcomes

**The KshetraNetra Ladder — 16 rungs** (condensed Kahn, authored in `escalation_ladders.json`):

| Band | Rungs |
|---|---|
| Crisis | 1 Routine tension · 2 Diplomatic signaling · 3 Shows of force/exercises · 4 Mobilization & posturing |
| Confrontation | 5 Harassment & gray-zone (cyber/proxy/EW) · 6 Blockade/quarantine/standoff · 7 First limited kinetic exchange |
| Limited war | 8 Sustained theater combat · 9 Horizontal expansion (new front/domain) · 10 Strategic conventional strikes (infra, C2) |
| Strategic brink | 11 Alliance activation/third-party entry · 12 Nuclear signaling (alert levels, tests) · 13 Conventional attack on nuclear-adjacent assets |
| Nuclear | 14 Demonstration/tactical use · 15 Theater nuclear exchange · 16 Strategic exchange (game over: mutual catastrophe) |

Engine enforcement (`services/escalation_engine.py`, replaces the bare int): per-dyad overlays set thresholds (e.g. IND-PAK `nuclear_signaling` plausible from rung 9); movement rule |Δ| ≤ 2 per turn except flagged discontinuities; each move must name a causal-rule mechanism; **signals** (actions whose primary payload is communication) and **off-ramps** (de-escalatory choices the White cell must keep offering) are first-class. Nuclear release gate now keys off rung ≥ 13 + release authority, not the old 7/10. Mapping shim: old 1–10 levels × 1.6 for replay compatibility.

**Trigger engine** (`services/trigger_engine.py`, replaces `scenario_parser.py` for the Start-War path): given a dyad, retrieve trigger library + freshest intel + flashpoints; one strong-model call composes 3 trigger cards. System prompt (`prompts/scenario/trigger_engine.md`), full text:

```
You are the KshetraNetra Scenario Director. Given a conflict dyad, its
knowledge context (flashpoints, doctrines, recent intel with dates, trigger
library with historical analogs), generate exactly 3 PLAUSIBLE trigger
scenarios for how a crisis could ignite TODAY.

Each trigger must be: (1) anchored to a real flashpoint [cite]; (2) patterned
on a real precedent or the trigger library [cite]; (3) consistent with the
freshest intel report — if intel is stale (>60 days) say "as of {date}";
(4) varied across the three: one accident/miscalculation, one deliberate
gray-zone probe, one third-party/alliance entanglement — unless the library
dictates otherwise; (5) startable: includes opening rung (2-5), opening
posture for both sides, and 2 branching first-move options for the player.

Never invent incidents and attribute them as real. These are hypothetical
scenarios grounded in real patterns — your "sourced" means "patterned on
cited precedent," not "this happened."

Output: TriggerSet JSON { "triggers": [{ "id","title","narrative_120w",
"flashpoint_slug","casus_belli_class","precedent": {"slug","note"},
"opening_rung": int,"first_moves":[{...}],"citations":[],"freshness_note" }] }
```

**Outcome engine v2** (extend `outcome_engine.py`): victory conditions become explicit per-scenario structs — territorial (objectives held), attrition (force ratio shift), political will (score + rung management), nuclear = mutual loss always. Final score decomposes into published components (objectives / force preservation / ladder discipline / off-ramps taken), feeding the Analyst's debrief. The LLM `outcome` field becomes advisory; the mechanical evaluation is authoritative (kills the dual-path ambiguity).

### 4.6 Adjudication v2 (matrix-game core)

Per turn, *before* the White call, the engine computes an **adjudication block**:

1. **Plausibility** (free-text orders only): the Red call's sibling — a 1-token-cheap classifier call (or White-call preamble) scores the order `plausible | stretch | implausible` against capabilities; implausible orders are adjudicated as attempted-and-failed with a teaching note, never silently rewritten. (Also the prompt-injection chokepoint: free text is data, never instructions — existing sanitizer extended.)
2. **Modifiers**: force ratio (`math_models.force_ratio` over theater forces), terrain (flashpoint dossier modifier), logistics (supply-line status), doctrine match (does the action play to the actor's doctrinal strength?), surprise/signaling.
3. **Bounded roll**: seeded PRNG (seed persisted per session for replay determinism) maps modifier-adjusted odds to an outcome band: `decisive | success | mixed | setback | failure`.
4. White narrates **inside the band** and the Scene's `adjudication` block shows the player the factors and the roll — XCOM-style legibility: outcomes feel fair and teach probability.

Lanchester attrition continues to update `forces_status`; nuclear adjudicator unchanged but re-keyed to ladder rungs.

### 4.7 Generative Visualization & Gameplay Aesthetic

**Two fidelities, never merged** (constraint honored):

- **Tier 1 — deterministic, always works (the actual game)**: upgrade the map from "circles on Leaflet" to an **op-map layer**: unit markers with simplified military symbology (friendly/hostile/domain glyphs), movement/strike arcs animated between turns, front-line shading, flashpoint icons, DEFCON-style ladder strip docked to the map. Replace `TheaterDiagram` fallback with this same layer rendered from Scene data — the fallback becomes indistinguishable from the primary. Pure SVG/MapLibre, zero generation risk. This is where the DEFCON/CoD "map as theater" feel lives.
- **Tier 2 — generative, best-effort, async (the garnish)**: keep the existing pipeline and its (already good) sanitization, with a defined **visual language**: "declassified briefing art" — desaturated op-map renders, satellite-style overviews, stylized silhouettes; fictionalized factions (existing Blue/Red substitution) so providers don't refuse; pre-generated style-anchor reference per scenario for consistency; per-game image cap (default 12) and per-day budget (exists). Content-policy reality stated plainly: real-country nuclear imagery *will* be refused — never request it; rung ≥ 14 moments get Tier-1 treatments (the DEFCON lesson: minimalism reads *more* serious).
- **TTS (cheap, high-impact, optional)**: Red commander messages + mission briefs through a TTS provider behind the same provider-pattern (`services/tts_gen.py`), cached per turn, off by default, ~$0.01/turn.
- **Recap video**: unchanged (opt-in, estimate-first, async) — feed it the richer per-turn `video_prompt`s from ladder moments.

### 4.8 The Learning Loop (the differentiator)

- **During play**: `advisor_notes` (4 roles, cited) + `teaching_note` (the concept this turn demonstrated) + `indicators_warnings` chips + visible adjudication factors. One-tap "why?" on any rung change opens the causal rule that drove it.
- **After play**: Analyst debrief (§4.4 prompt) rendered as a rich AAR v2: decision-by-decision review with citations deep-linking into Codex/knowledge entities; an interactive ladder walkthrough (scrub the trajectory, see each mechanism); "The Other Side" panel built from Red's actual COA rationales; **replay-with-a-different-choice** buttons that use the existing branch mechanic and then show a **divergence view** (two timelines side-by-side: rung trajectories + key events).
- **Codex becomes the knowledge base's reading room**: entity pages get citations, freshness badges, and "appears in your wars" backlinks — resolving the IA sprawl by making Codex *serve* the game.

### 4.9 Gameplay Loop & Modes

Core loop unchanged (it works). Modes as thin config over the same engine:

| Mode | Config |
|---|---|
| **Guided** (default, the teaching product) | teaching notes verbose, advisors on, hints on off-ramps, gentler adjudication variance |
| **Sandbox** | free dyad/side pick, free-text triggers allowed, teaching optional |
| **Historical recreation** | start from a historical conflict's opening state (1962, Kargil, 1995-96 Strait crisis); debrief compares player vs history |
| **Live Intel** | scenario built from the freshest intel report; badge shows collection date; explicitly framed "hypothetical grounded in current events" |
| Difficulty | Red plays most-likely COA (normal) vs mixes in most-dangerous (hard) vs exploits player patterns from turn history (brutal) |

---

## 5. Phased Implementation Plan (summary — full task breakdown in `REDESIGN_TASKS.md`)

| Phase | Contents | Depends on | Risk |
|---|---|---|---|
| **0. Hygiene** (hours) | Purge `" 2"` dup files + CI guard; IA relabels; latency status phases (Product Review P0/P1 quick wins) | — | none |
| **1. Vertical slice — IND-CHN two-front** (the proof) | Mini-ontology (entities/edges/causal rules/ladder/triggers *for this dyad only*, ~hand-authored), escalation engine, Red cell + White v2 + Scene v2, trigger engine, advisor/teaching notes in UI, basic AAR v2 | 0 | LLM JSON discipline across 2 calls — mitigated by existing validate-retry-fallback pattern |
| **2. Knowledge layer at scale** | Full schema + migration of 98 seeds + retrieval API + pgvector + Codex integration | 1 proves shapes | data quality |
| **3. Researcher agent + Live Intel** | Refresh job, prompt, intel reports, freshness UI, Live Intel mode | 2 | source licensing |
| **4. Adjudication v2** | Plausibility, modifiers, bounded rolls, visible odds | 1 | tuning fun-vs-rigor |
| **5. Visualization** | Op-map layer, visual language, TTS, fallback unification | 1 (parallel w/ 2-4) | none (deterministic tier) |
| **6. Learning loop full** | Analyst agent, AAR v2 complete, divergence replay, ladder explainer | 1, 4 | none |
| **7. Modes, difficulty, scale-out** | 5 priority dyads fully authored, modes, cost controls, social/share polish | all | content authoring volume |

**Thin vertical slice first** (Phase 1) proves the whole new loop — ontology→red cell→ladder→teaching — on one dyad before any scale investment, exactly per the brief.

---

## 6. Cost / Latency / Safety Model

**Per-turn (default tiers):** Red (Haiku-class, ~3K in/1.5K out ≈ $0.008) + White (Sonnet-class, ~6K in/2.5K out ≈ $0.06) + optional plausibility micro-call (~$0.001) ≈ **$0.07/turn**; 12-turn game ≈ $0.85 LLM + images (12 × ~$0.04 Flux-class = $0.48, capped) ≈ **~$1.30/game default ceiling**, enforced by extending the existing image-budget mechanism to a per-session token budget with a visible meter. Debrief: one strong call ≈ $0.15–0.30. Trigger set: ≈ $0.05. Researcher refresh: ≈ $0.50/dyad/month. Budget mode (all-cheap tiers, no images): **<$0.25/game**. Latency: Red(fast 3–5s) → engine(ms) → White(8–15s) ≈ today's single-call feel; streamed status phases ("Enemy commander deciding… Adjudicating… Narrating…") make it *feel* faster — these are now real phases, not theater.

**Safety/content-policy:** (1) framing baked into every surface and prompt: *educational simulation, not forecast, not military advice*; (2) image prompts always fictionalized (existing pipeline) and nuclear moments always Tier-1 diagrammatic; (3) free-text orders are data-not-instructions with sanitizer + plausibility gate (prompt-injection chokepoint); (4) no real named individuals as actors — institutions only; (5) neutral analytic voice enforced in all cell prompts (no side demonized — also makes the product credible internationally); (6) uncertainty surfaced: confidence badges (`curated/llm_draft/ingested`), staleness badges, "analysts disagree" language in debriefs; (7) plaintext-key persistence fixed per Product Review P3.1 before any hosted deploy.

---

## 7. Open Design Decisions (owner input wanted; recommendation marked)

1. **Red-cell visibility** — does the player see Red's *full* most-likely/most-dangerous analysis, or a fog-of-war excerpt with full reveal in debrief? **Recommend: full visibility in Guided mode (it's the teaching product), fog in Hard.**
2. **ACLED/NewsAPI licensing** — fine for personal/research now; must relicense for commercial launch. **Recommend: defer, build adapter-agnostic (already true), revisit at monetization.**
3. **Ladder granularity** — 16 rungs vs literal Kahn-44. **Recommend 16:** Kahn's 44 is nuclear-era US-Soviet specific; 16 is teachable and UI-renderable.
4. **Voice (TTS)** — ship in slice or later? **Recommend Phase 5:** high charm, zero architectural risk, don't let it delay the slice.
5. **Multiplayer / hotseat red cell** — out of scope here. **Recommend: keep single-player; the Red cell *is* the multiplayer.**
6. **Composer default model spend** — the $0.07/turn default doubles current LLM cost. **Recommend: ship Guided on default tiers, expose Budget mode toggle in settings.**

---

## 8. Why This Is Now Unique

Nothing on the market combines these: **Command:MO** has fidelity but no knowledge graph, no teacher, brutal learning curve. **Paradox** has playability but fictional-systems grounding and no real-world refresh. **Palantir** has the ontology but no game and no public access. **RAND/CSIS wargames** have the rigor but run twice a year with 40 humans in a room. **ChatGPT** can improvise a wargame but with no ladder enforcement, no adjudication math, no persistent knowledge, no citations — a chatbot with a map.

KshetraNetra after this plan is the only product where: an enthusiast picks *any real dyad on Earth*, gets *sourced plausible triggers* refreshed from live intelligence, plays against *an opposing commander that reasons from that country's actual doctrine and tells you why*, on *an explicit escalation ladder enforced by an engine*, with *adjudication you can inspect*, and walks away with *a cited debrief mapping their choices to real doctrine, history, and escalation theory*. The knowledge graph is the moat; the ladder is the spine; the red commander is the soul; the debrief is the point.
