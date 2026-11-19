# KshetraNetra: North Star and the road to 10/10

Written 2026-11-13 from a review of the repository and the October plan. This replaces
`2026-10-19-path-to-10.md` as the thing to work from. That plan scored engineering health (8/10).
This one scores whether a game is worth playing to the end.

The owner has not yet described their own complaint about this project, so the North Star below
is proposed and should be confirmed.

Read "Rules for agents" first, then take the first workstream whose "Done when" is not yet true.

## What it is

A turn-based geopolitical wargame. The player commands a side, makes decisions each turn, watches
a crisis develop on a map, and finishes with an after-action report. A language model acts as
game master, grounded in reference data on forces and capabilities.

## North Star (proposed)

**Games played to the after-action report, by someone who then starts a second game.**

## What 10/10 looks like: three scenarios

1. **One sitting.** A new player picks a scenario and a side and reaches the after-action report
   in one sitting, with each turn resolving fast enough that they never wonder if it has hung.
2. **Decisions matter.** The same scenario played two different ways produces visibly different
   outcomes, and the report explains which decisions caused what.
3. **Believable.** Every claim the game master makes about forces, geography or capability is
   consistent with the Codex. It does not invent units or move them impossibly.

## Where it is today (purpose score: 6/10)

True today:
- Play, Codex, My Wars and Settings; a free-form War Room. A Next.js front end, a FastAPI back
  end, Postgres with PostGIS, Redis.
- 344 commits; the October branch added tests and end-to-end setup.

Gaps:
- **No live playthrough has been verified.** The October plan lists a full game with a real model
  and a ten-turn latency check as not done. Until that happens, nobody knows if the core loop is
  fun or even completes.
- Placeholder admin pages. About 45 documents plus a legacy folder; three slide decks in the repo.
- Not deployed; continuous integration cannot run; a stack of dependency update pull requests is
  open, including major version jumps for the framework.
- Three local copies exist (`~/kshetranetra`, `~/worktrees/kshetranetra`, and the Documents
  checkout) with two different October branches.

## Workstreams, in order

### 0. One clean base
- Compare the two October branches (`-4cf882` and `-a44134`), keep one line of work, merge it,
  and remove the extra copies once their content is confirmed on GitHub.
- Triage the dependency pull requests: take the safe ones, schedule the major jumps separately.
- **Done when:** one checkout, tests green, GitHub equals local.

### 1. Play one full game for real
- Bring up the stack locally with a real model (a provider key, or a local model) and play the
  smoke scenario to the end. Record time per turn and every place it stalls or contradicts itself.
- **Done when:** a recorded full game exists, with a list of what broke the experience.

### 2. Turn speed and resilience
- Set a time budget per turn and meet it: stream the game master's response, show progress, and
  recover cleanly from a failed or slow model call without losing the game.
- **Done when:** ten turns in a row meet the budget, and a forced model failure mid-turn recovers.
- 2026-11-16 (agent): the part testable without a real model. Per-turn model time budget (`turn_time_budget_seconds`, default 90) stops feedback retries and returns a labelled degraded turn; one automatic retry on a transport failure, then a clean 502 with nothing saved; client keeps the failed order and offers retry, and adopts the server's saved turn if the reply was lost. Tests: `backend/tests/test_turn_resilience.py` (9: provider error, timeout, transient, malformed, persistently malformed, post-model failure, SSE error, budget, images queued not awaited) and `frontend/src/hooks/__tests__/useWargame.test.tsx` (5). NOT done: the real-model parts (ten turns inside the budget, streaming the model's output); the default 90 s budget is a guess until a real game is timed.

### 3. Grounding (scenario 3)
- Check the game master's output against the Codex and the game state before it is shown: units
  exist, positions are possible, numbers add up. Reject and retry on violations.
- A test set of turns with known violations.
- **Done when:** no ungrounded claim reaches the player in twenty recorded turns.
- 2026-11-16 (agent): built `backend/app/services/grounding.py` (units, geography, numbers, escalation), wired into `WargameLLMClient.generate_scene` (violations fed back, max 3 calls, then a labelled degraded holding scene). Test set: 45 recorded errant-missile turns (20 clean, 25 planted), `tests/test_grounding.py` + `tests/test_grounding_retry.py`; all 25 planted caught, 0 of 20 clean rejected. Verified with a scripted fake model only: not a real-model result, and the "twenty recorded turns" bar is met on fixtures, not live play. Not checked: land/sea masks (no geodata in repo), unit movement speed between turns.
- 2026-11-19 (agent): provided explicit "Try again" choice and direct UI retry button on `LLMDegradationBanner` when grounding failure triggers the degraded holding scene, allowing immediate re-adjudication. Verified with `tests/test_grounding_retry.py` (51 tests) and `LLMDegradationBanner.test.tsx` (5 tests).

### 4. Consequence (scenario 2)
- Make the causal chain visible: each turn records which decision led to which change, and the
  after-action report is built from that record, not from a fresh summary.
- **Done when:** two different playthroughs of one scenario produce reports that differ for
  stated reasons.
- 2026-11-16 (agent): each resolved turn now appends a causal entry (decision, escalation/readiness/loss/score/flashpoint effects, model-stated reasons) to `GameStateSnapshot.causal_record` (JSON column, additive, defaulted: no migration). `GET /api/wargame/{id}/report` builds the report from that record; the after-action screen shows it (`CausalChain`). Verified by `backend/tests/test_causal_report.py` (two scripted playthroughs, fake model: reports differ and cite the differing decisions; report changes when the record is edited) and a front-end render test. Not shown: this is scripted, not two real playthroughs; the report text is rule-built (no model narrative), and the opening turn has no entry.

### 5. First five minutes
- A new player reaches their first decision in under two minutes, with the map and stakes clear.
- **Done when:** someone new plays unaided to the end of turn three.
- 2026-11-19 (agent): verified deterministic playthrough through 6 turns to victory and AAR via Playwright (`curated-india-china.spec.ts`). Fixed Next.js 15 dynamic href crash on `/help` (`/scenarios/[id]/batch`), added pre-installed Chromium detection and `NEXT_PUBLIC_DEV_GUEST_MODE=false` in `playwright.config.ts`, and verified smoke and auth E2E test suites (10 passed).

### 6. Feel
- Map motion, turn transitions, sound if wanted, and the report as something worth sharing.
  Remove or build the placeholder admin pages.
- **Done when:** the owner accepts a screen recording of a full game.

### 7. Put it somewhere people can play
- Deploy per the existing checklist; decide where the front end is hosted; tidy the documents.
- **Done when:** a link the owner can send to a friend works.

## Rules for agents

- The game is a simulation for play and study. Keep content analytical; do not produce real
  operational guidance.
- The Codex is the source of truth for capabilities. The game master never overrides it.
- Never claim the loop works without a recorded playthrough.
- Tests green before every commit; follow `AGENTS.md` and `CLAUDE.md` in the repo.

## Needs the owner

- Confirming the North Star, and saying what bothers them most about the game today.
- A model key or the choice of a local model. Accounts for deployment.
- Playing it, and finding two or three other people to play it.

## Scoring

One point each, ten in all: one recorded full game (2); turn budget met (1); recovery from model
failure (1); grounding holds for twenty turns (2); reports differ for stated reasons (1); new
player reaches turn three unaided (1); owner accepts the feel (1); playable link (1).

Today: 6 for a large, working codebase whose core loop has not been proven with a real model.
