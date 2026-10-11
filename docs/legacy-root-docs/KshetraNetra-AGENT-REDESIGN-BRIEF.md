# BRIEF FOR THE REDESIGN AGENT — KshetraNetra

> **You are a senior product architect + wargame designer + applied-AI engineer.** Your job is NOT to start coding. Your job is to deeply understand an existing codebase, benchmark it against the best real-world conflict-intelligence and wargaming systems in existence, and produce a **superior, opinionated, end-to-end implementation plan** that turns this project into a genuinely unique, world-class product. Think first. Design hard. Then write the plan another agent will build from.
>
> Read this entire brief before doing anything. It defines the mission, the vision, the bar, what to study, what to verify, and exactly what to deliver.

---

## 1. THE PRODUCT, IN ONE PARAGRAPH

KshetraNetra should let a curious person **understand how real-world conflicts arise, how they escalate to war, and how "what-if" scenarios play out** — by *playing through them turn by turn* as a commander, against an AI that reasons like the opposing side, with rich game-like visualization, grounded in real military doctrine, force data, history, and current events. It is part **serious wargame** (RAND/CSIS rigor), part **strategy game** (Paradox/Tom-Clancy/Call-of-Duty feel), part **living intelligence system** (Palantir-style entity/relationship knowledge that refreshes from the news). The north star: *"I want to understand any conflict on Earth by playing it, and come away genuinely smarter about why things escalate."*

The owner's words, preserved (design to satisfy ALL of these):
- "Use LLMs to better understand nuance — how conflicts arise, escalate to war, what-if scenarios."
- "You need information/background context: military doctrine of these countries, past conflicts, what action could lead to what action — all this information. Create detailed data for all of this."
- "If I say *start war* — what could be the likely **trigger** of these scenarios?"
- "We'll need an LLM that searches the news or has an up-to-date DB I can refresh once a month, fetches the latest info on a conflict, and saves it to memory/disk. **What is the system prompt for that LLM** — search for conflict, know the relationships between things, save it."
- "When it runs it has to understand: *if I do this, it could happen, through that.*" (causal reasoning)
- "How can visuals be generated / use a gameplay aesthetic to show this — image gen, video gen?"
- "The system can talk back: *'Commander, this is the most likely action, because this is what would happen.'*" (an opposing-commander AI persona)
- "As an enthusiast I want to play any conflict turn by turn, understand it, and **learn from it** — with rich visualization across all of it."
- "Compare against what a Palantir or Google could do in terms of information and real conflict systems out there. Take inspiration from Tom Clancy and Call of Duty. Use real concepts like the escalation ladder."

---

## 2. YOUR MISSION (what you must produce)

A single, exhaustive **Redesign & Implementation Master Plan** (markdown) that a build agent can execute. It must:
1. **Audit reality** — what the codebase actually is today (verify by reading, don't trust summaries).
2. **Benchmark** — measure the product against the best real systems (Section 5) and articulate the gap.
3. **Design the missing intelligence + simulation + visualization architecture** (Section 6) in concrete detail: data models, knowledge ontology, agent topology, system prompts, schemas, APIs, gameplay loop, UI.
4. **Sequence** it into phases with dependencies, effort, risk, and a "thin vertical slice first" path.
5. **Be honest** about cost, latency, content-policy, and fidelity tradeoffs, and recommend specific choices.

Do not hand-wave. Where you say "add a knowledge graph," specify the schema, the storage, the queries, the ingestion, and the prompts. Where you say "the enemy talks back," write the actual system prompt and the message contract.

---

## 3. STEP ONE — AUDIT THE CODEBASE (verify, don't assume)

The repo is a Next.js 14 (TS) frontend + FastAPI (Python 3.12) backend + PostgreSQL/PostGIS, provider-agnostic LLM via litellm. A turn-based wargame MVP has been built. **Confirm everything yourself.** Specifically map:
- **Backend simulation/game engine:** `backend/app/services/` — `wargame_master.py`, `scenario_parser.py`, `world_state_builder.py`, `simulation_runner.py`, `map_layer_extractor.py`, `math_models.py`, `image_gen.py`, `video_gen.py`, `research_agent.py`; `backend/app/models/game_session.py`; `backend/app/routers/wargame.py`; the `backend/app/prompts/` tree (context/game_master/image/narration).
- **The "Scene" schema / turn contract** (`schemas/wargame.py` ↔ `frontend/src/lib/wargame.ts`) — understand exactly what the LLM emits per turn and how the UI renders it.
- **Data layer:** ~87 seed JSON datasets in `backend/app/seed/` (nuclear arsenals, air/army/naval forces, equipment specs, missiles, cyber, alliances, treaties, doctrines, historical conflicts, flashpoints, terrain, decision trees, scenario/wargame presets, strategic relationships, …) exposed via ~80 routers. Catalogue what data exists, its shape, its depth, and its gaps.
- **Frontend:** ~138 routes, ~161 components, the `/play` game shell and `components/wargame/*` (Hub, Shell, DecisionDeck, EscalationMeter/Flash, MissionLoadingScreen, SceneImagery, DomainPanels, NuclearReleaseGate, AfterActionReport, TurnLog, Replay, Recap, etc.), plus the legacy `LiveSimulationWorkspace` War Room.
- **Existing planning docs** (build on, don't duplicate): `docs/WARGAME_MASTER_PLAN.md`, `docs/LAUNCH_READINESS.md`, and the owner's Desktop files `KshetraNetra-Product-Review.md`, `KshetraNetra-MASTER-TASKLIST.md`. Treat these as prior art; your plan should supersede and deepen them, not repeat them.

Produce a crisp **"Current Reality"** section: what genuinely works, what's stubbed, what's shallow (esp. the *depth* of data and the *intelligence* of the game master), and where the architecture will not stretch to the vision.

---

## 4. THE GAP TO CLOSE (what's almost certainly missing or shallow)

Interrogate these. For each, decide: does it exist, is it deep enough, and what must be built?
1. **Causal/doctrinal reasoning.** Today the LLM likely free-associates events. The vision needs *grounded* "action → plausible reaction" reasoning constrained by real doctrine, escalation theory, and historical precedent — not vibes.
2. **A real knowledge layer.** Flat seed JSON ≠ an interconnected ontology of actors, capabilities, relationships, flashpoints, doctrines, and **causal edges**. Palantir's power is the object/relationship graph + analysis on top.
3. **Live intelligence ingestion.** No refreshable, news-grounded knowledge base. The owner explicitly wants a researcher agent + monthly refresh + its system prompt + persistent memory.
4. **Trigger generation.** "Start war" should be able to propose *plausible, sourced triggers* for a given dyad (e.g., India–China two-front), not a generic prompt.
5. **The opposing commander.** A reasoning red-cell persona that explains its most-likely / most-dangerous course of action and talks to the player in character.
6. **Escalation modeling.** A real, explicit escalation ladder (Kahn-style rungs, thresholds, off-ramps, signaling, deterrence, nuclear thresholds) — not just a 0–100 "tension" number.
7. **Generative visualization at game quality.** Image/video that actually renders (mind real content-policy limits on nuclear/war imagery) + a coherent "gameplay aesthetic."
8. **The learning loop.** Debriefs that connect the player's choices to real doctrine, history, and "what actually tends to happen," with citations — so the user comes away smarter.
9. **Adjudication rigor.** How outcomes are decided (force ratios, terrain, logistics, morale, Lanchester + doctrine + chance) and how "who wins" is computed defensibly.

---

## 5. BENCHMARK AGAINST THE BEST (study these, steal the right ideas)

Research each, extract the transferable mechanic, and say explicitly what KshetraNetra should adopt and what to consciously skip. Go deeper than this list — it's a floor, not a ceiling.

**Intelligence / analysis platforms**
- **Palantir Gotham / AIP** — object-centric ontology (entities = people, units, places, events, equipment) + typed relationships + link analysis + AI decision support + course-of-action generation. *Lesson:* the knowledge graph is the moat; reasoning sits on the ontology.
- **Structured analytic tradecraft** — Analysis of Competing Hypotheses (ACH), Indicators & Warnings (I&W), the intelligence cycle, red-teaming, "most likely vs most dangerous COA." *Lesson:* give the game master and red cell real analytic methods, not freeform guessing.
- **OSINT stack** — ACLED, GDELT, SIPRI, IISS Military Balance, Janes, news APIs, NASA/Sentinel imagery. *Lesson:* what's licensable/refreshable for the live knowledge base.

**Professional + commercial wargaming**
- **RAND / CSIS analytic wargaming** — red/blue/white cells, adjudication, BOGSAT, the CSIS Taiwan-invasion wargame. *Lesson:* multi-cell structure, defensible adjudication, "what we learned" outputs.
- **Command: Modern Operations** (the hard-sim gold standard for air/naval), **DCS**, **Combat Mission**. *Lesson:* fidelity of platforms/sensors/weapons; how much realism is fun vs tedious.
- **Hex-and-counter & matrix games** (Gulf Strike, TacOps, professional matrix games). *Lesson:* matrix-game adjudication ("argue your action, adjudicate plausibility") maps beautifully onto an LLM.

**Escalation & deterrence theory**
- **Herman Kahn's 44-rung escalation ladder**, DEFCON, Schelling (signaling, focal points, threshold), deterrence/MAD, off-ramps and de-escalation. *Lesson:* model escalation as explicit rungs with thresholds, signals, and exits — the spine of the game.

**Game design canon (for feel, not just rigor)**
- **Tom Clancy** technothrillers — plausible escalation, the "this could actually happen" tension, expert voice. *Lesson:* grounded realism as the aesthetic.
- **Call of Duty** — cinematic mission briefings, moment-to-moment intensity, the loading-screen recon map. *Lesson:* presentation and pacing of a "mission."
- **DEFCON (Introversion)** — bleak nuclear minimalism + map-as-theater. **Hearts of Iron IV / Paradox** — deep systems, decision/event cards, focus trees. **Twilight Struggle / Balance of Power (1985)** — Cold-War brinkmanship and escalation-as-mechanic. **XCOM** — turn-based command tension. **Crusader Kings** — emergent narrative. **Reigns / Papers, Please** — elegant high-stakes decision framing. *Lesson:* pull the specific mechanic that serves "understand escalation by playing," and name which.

For each adopted idea, write: *mechanic → why it serves the north star → how it maps onto LLM + the existing engine.*

---

## 6. DESIGN THESE SYSTEMS IN DETAIL (the heart of your deliverable)

For every subsystem below, specify: data model/schema, storage, the agent/prompt (write actual system prompts), the API/contract, failure handling, cost/latency, and how it reuses existing code.

### 6.1 The Conflict Knowledge Ontology (the "Palantir layer")
- Define an entity/relationship graph: **Actors** (states, alliances, non-state), **Capabilities** (forces, nuclear, cyber, space, missiles, logistics), **Geography/Flashpoints**, **Doctrines**, **Historical conflicts/precedents**, **Relationships** (alliance, rivalry, dependency, dispute), and crucially **Causal edges** ("blockade → energy shock → ...", "mobilization → security dilemma → ..."). 
- Decide storage: Postgres relational + JSONB vs a graph extension vs a vector store for retrieval — recommend and justify.
- Specify how the existing 87 seed datasets are migrated/normalized into this ontology (and where new data must be authored — see 6.2).

### 6.2 Detailed seed data the product needs (author plan)
- Country **doctrine profiles** (how each fights, red lines, nuclear posture, decision-making style).
- **Causal/escalation rule library** grounded in theory + history (action → likely reactions, with conditions and probabilities/ranges).
- **Flashpoint dossiers** (terrain, forces in theater, triggers, historical attempts).
- **Trigger libraries** per dyad (plausible casus belli with real-world analogs).
- Specify schema + an authoring/validation pipeline (how to keep it accurate and sourced; how the LLM can help generate drafts a human/curated set ratifies).

### 6.3 Live Intelligence Ingestion + Refreshable Memory
- Design a **researcher agent** that, on a monthly (or on-demand) refresh, pulls current news/OSINT on a conflict/dyad, extracts entities/relationships/recent events, reconciles them into the knowledge base, and persists to disk/DB.
- **Write its full system prompt** (the owner asked for this explicitly): instruct it to search for conflict signals, understand relationships between actors/events, structure findings to the ontology schema, cite sources, flag uncertainty, and save/update memory idempotently.
- Specify sources (ACLED/GDELT/news APIs/etc.), licensing, dedup/conflict-resolution, freshness metadata, and how stale-vs-fresh is surfaced in-game.

### 6.4 The Game Master + Multi-Agent Cell Structure
- Recommend an agent topology: **White cell** (neutral adjudicator), **Red cell** (opposing commander — reasons + talks back in character), **Blue advisors** (intel/ops/diplo/nuclear counsel to the player), **Analyst** (explains and teaches). Decide which are real separate LLM calls vs one model with roles, by cost/quality.
- **Write the system prompts** for: game master, the opposing-commander persona ("Commander, the most likely action is X because Y…", expressing most-likely vs most-dangerous COA), and the analyst/debrief voice.
- Define the **turn contract** (extend the existing Scene schema): situation, map highlights, active domains, escalation rung, force status, choices (+ free text), enemy COA + rationale, visualization directives, teaching notes, citations, outcome/score.
- Define **adjudication**: how player + enemy actions resolve (force ratios, terrain, logistics, morale, doctrine, Lanchester from `math_models.py`, bounded randomness), and how the escalation rung moves.

### 6.5 Escalation, Triggers & Outcomes
- Model an explicit **escalation ladder** (rungs, thresholds, signals, off-ramps, nuclear release gates) the UI visualizes and the engine enforces.
- **Trigger engine:** given a dyad + "start war," generate plausible, sourced triggers with branching first moves.
- **Outcome/who-wins engine:** defensible victory conditions (territorial, attrition, political will, nuclear = mutual loss) + score + decisive-factor explanation.

### 6.6 Generative Visualization & "Gameplay Aesthetic"
- Image gen: **confront content-policy reality** — providers refuse nuclear/real-war/real-country imagery. Recommend a workable approach (stylized/diagrammatic/satellite/op-map art, prompt sanitization, provider choice, designed fallbacks) so it doesn't mostly-error.
- Video: cinematic recap reel (async, opt-in, cost-bounded) from per-turn prompts.
- Optional: **TTS voice** for the opposing commander / briefings; map-as-theater motion; mission-briefing loading screens. Specify the media pipeline (async jobs, storage/CDN, caching, cost caps).
- Define the visual language: what's diagrammatic (always reliable) vs generative (best-effort) so the experience never depends on an image that may not render.

### 6.7 The Learning Loop (this is the differentiator)
- Design the **debrief**: connect each player choice to real doctrine, historical analogs, and "what actually tends to happen," with citations from the knowledge base.
- An interactive **escalation-ladder explainer**, "why did the enemy do that," and "replay with a different choice to see divergence."
- Decide how learning is surfaced *during* play (advisor notes, I&W indicators) vs *after* (AAR).

### 6.8 Gameplay Loop & Modes
- Nail the core turn-based-commander loop end to end (reuse the existing engine). Then propose modes: guided/educational, sandbox, historical recreation, "live" (uses freshest ingested intel), and difficulty tiers.
- Specify replay/branching (alternate timelines) and shareability.

---

## 7. CONSTRAINTS, REALITIES & PRINCIPLES (do not ignore)
- **Build on what exists.** Reuse the engine, Scene schema, prompts tree, 87 datasets, 161 components. Call out exactly what to keep, refactor, or replace. Don't propose a from-scratch rewrite unless you justify it hard.
- **Ground everything.** This is an *understanding* tool: outputs must be plausible and, where possible, sourced. It is explicitly a game/simulation, **not a forecast or military advice** — bake that framing in.
- **Two fidelities, never merged:** deterministic/diagrammatic core (always works) vs generative media (best-effort, async, capped). Never let the playable loop depend on a flaky generation.
- **Cost & latency are real.** One LLM call/turn minimum; multi-agent + media multiplies it. Specify per-game cost ceilings, model tiers (cheap for turns, strong for debrief/triggers), caching, and budget controls.
- **Safety/ethics/content-policy:** real-country nuclear war is sensitive. Address provider content policies, bias, inflammatory framing, prompt-injection via free-text orders, and disclaimers.
- **Accuracy with humility:** show uncertainty, cite sources, mark stale data, avoid false precision.

---

## 8. DELIVERABLE FORMAT (what to hand back)
Produce a single master markdown with:
1. **Executive vision** (1 page) — the product in its final form, vividly.
2. **Current Reality** — verified audit of what exists (with file references).
3. **Benchmark findings** — table of systems studied → mechanic adopted → how it maps here.
4. **Target Architecture** — diagrams + the subsystem designs from Section 6 (schemas, agent topology, **actual system prompts**, API/turn contracts).
5. **Phased Implementation Plan** — dependency-ordered phases, each with concrete tasks (file-level where possible), effort, risk, and acceptance criteria; a **thin vertical slice** that proves the new intelligence+causal+visualization loop on ONE dyad (recommend India–China two-front, since the owner cited it) before scaling.
6. **Cost / latency / safety model** — explicit numbers and chosen tradeoffs.
7. **Open design decisions** — the choices the owner should weigh in on, each with your recommendation.
8. **"Why this is now unique"** — what makes the finished product unlike anything else.

---

## 9. THE BAR
Aim for a plan that, if executed, makes a defense analyst say "this is shockingly close to a real COA tool" AND makes a strategy gamer say "I can't stop playing this." If your plan would produce merely "a chatbot with a map," you have failed. The unique product = **Palantir-grade knowledge + RAND-grade adjudication + Paradox-grade playability + a teacher that makes you smarter about real conflict, all driven by LLMs.** Design for that. Be bold, be specific, be honest.

---

### Worked example to design against (use end-to-end as your test case)
> The user opens KshetraNetra, picks **India vs China, two-front (with Pakistan)**, clicks **Start War**. The system proposes 2–3 plausible, sourced **triggers** (e.g., a LAC clash that spirals). The user picks one and takes command of India. Each turn: a briefing + theater map highlighting real flashpoints (Ladakh, Arunachal, the Pakistan front), advisor notes grounded in doctrine, 3–4 choices + free-text orders. The **opposing PLA commander** explains its most-likely move and why. The **escalation ladder** climbs with signaling and off-ramps; nuclear rungs gated by release authority. Key moments get generated op-map/satellite art; a cinematic recap at the end. The **debrief** ties the player's decisions to real Sino-Indian doctrine, 1962/Galwan precedents, and escalation theory — with citations — so they finish genuinely understanding how this conflict could unfold and why. Design the system that delivers exactly this, then generalizes to any dyad on Earth.
