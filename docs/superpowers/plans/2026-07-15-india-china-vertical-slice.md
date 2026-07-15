# India--China Curated Pack Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use `subagent-driven-development` to execute each task with a spec review and code-quality review.

**Goal:** ship the first cited, multi-cell curated scenario pack without introducing India--China-specific engine code.

**Architecture:** India--China/India--Pakistan content lives in the scenario-pack schema; generic Red, White, analyst, escalation, and adjudication services consume it.

**Tech Stack:** FastAPI, LiteLLM, Pydantic, existing wargame services, Next.js/TypeScript.

---

### Task 1: Curated content and escalation mechanics

**Files:** `backend/app/seed/knowledge/ind-chn.json` (new), `backend/app/services/escalation_engine.py` (new), `backend/app/services/wargame_mechanics.py`, `backend/app/services/nuclear_adjudicator.py`, tests.

- [ ] Author sourced actors, flashpoints, five or more triggers, causal rules, objectives, and a 16-rung overlay; mark every uncertain fact with confidence.
- [ ] Implement generic ladder movement validation, legal discontinuities, signals/off-ramps, and nuclear threshold mapping.
- [ ] Preserve the existing 1--10 sessions via a tested compatibility shim.
- [ ] Test legal/illegal movement, source completeness, nuclear gating, and legacy replay; commit.

### Task 2: Multi-cell and bounded adjudication

**Files:** `backend/app/services/red_cell.py` (new), `backend/app/services/adjudication.py` (new), `backend/app/services/analyst.py` (new), `backend/app/services/wargame_master.py`, prompt templates, tests.

- [ ] Add schema-validated Red commander output with deterministic rule-based fallback.
- [ ] Compute force, terrain, logistics, doctrine, and seeded bounded-roll modifiers before the White call.
- [ ] Make White narration consume binding adjudication and ladder state; reject and repair invalid outputs once, then use a safe fallback.
- [ ] Generate a cited Analyst debrief from persisted turn data only.
- [ ] Test a mocked eight-turn flow, failover, output repair, fixed-seed replay, and no LLM bypass of mechanics; commit.

### Task 3: Curated turn and learning UX

**Files:** `frontend/src/components/wargame/EnemyCommanderPanel.tsx` (new), `AdvisorNotes.tsx` (new), `AdjudicationReveal.tsx` (new), `EscalationMeter.tsx`, `WargameHub.tsx`, `WargameShell.tsx`, `AfterActionReport.tsx`, tests.

- [ ] Present cited trigger cards, Red commander MLCOA/MDCOA, 16-rung state, advisor notes, and adjudication explanation only when Scene v2 fields exist.
- [ ] Maintain accessible and visually coherent legacy rendering for v1 scenes.
- [ ] Add a cited AAR ladder trajectory and replay-from-decision entry point.
- [ ] Run component accessibility tests and end-to-end the curated flow; commit.
