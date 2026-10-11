# KshetraNetra — Agent task list & implementation plan

> **Give this entire file to one agent (or one session). Work only on this product until ship criteria are met.**

| Field | Value |
|-------|--------|
| **Product** | KshetraNetra |
| **Priority** | P2 — niche / systems showcase |
| **GitHub** | https://github.com/harshabala/KshetraNetra |
| **Local clone (preferred)** | `~/Documents/Projects/KshetraNetra` |
| **If missing, clone to** | `~/Documents/Projects/KshetraNetra` via `gh repo clone harshabala/KshetraNetra` |
| **Default branch** | `main` |
| **Work branch** | `feat/flow-metrics-2026-07` (create from latest default if needed) |
| **Stack** | Full-stack: frontend Next.js + backend FastAPI; docker-compose; private repo |
| **Task IDs** | KN-1, KN-2, KN-3 |
| **Fable plan status** | Complete Fable plan (100% included below) — note much already shipped; plan extends |
| **Work already done** | None for this initiative (base product is mature) |

## Agent instructions (start here)

1. **Read this whole file** before editing.
2. **cd** to the local clone path above. If the path does not exist, clone the GitHub repo there.
3. `git fetch origin && git checkout -B feat/flow-metrics-2026-07 origin/main` (or continue existing feature branch if present).
4. Implement tasks in the **recommended commit sequence** at the bottom of the plan section.
5. After each commit: run the **verify commands** listed below.
6. Create/update **`docs/TASKS.md`** with every task ID and status.
7. Complete the **README dual-section rewrite**.
8. Run design + code + security self-review on the diff; fix critical/high issues.
9. Push branch and open a PR against `main`. Do **not** force-push. Do **not** merge unless the user asked for auto-merge.
10. Do **not** touch other portfolio repos in this session.

## What “done” means for this product

All task IDs listed above are implemented **or** explicitly documented as infeasible with a narrow alternative. Metrics are local-first, activation is a named constant, scoreboard is user-visible with method + privacy copy, README is dual-section, `docs/TASKS.md` is accurate, tests/build green, PR open.


## Global constraints (apply to ALL work)

Source: `~/Desktop/portfolio-implementation-plan-2026-07-10.md` and `~/Desktop/product-flow-metrics-task-list.md`.

1. **Local-first metrics** — counters/estimates on device or extension storage only. Nothing leaves unless user explicitly exports or opts in. **No cloud analytics in v1.**
2. **One activation event** — named constant in code (e.g. `ACTIVATION_EVENT = '...'`).
3. **User-visible scoreboard** on the natural success screen (ParseKit token-savings pattern), with **method + caveat microcopy**. Honest estimates; never fake precision.
4. **Privacy line on every stats surface:** e.g. *"Stored only on this device. Never uploaded."* (wording may adapt slightly per product).
5. **Zero-AI default** where relevant — core loop works without API keys; AI is optional upgrade.
6. **README rewrite required** in every repo (see below).
7. **`docs/TASKS.md`** committed checklist; update checkboxes as you finish task IDs.
8. **Ship path:** branch `feat/flow-metrics-2026-07` → push → open PR → (if user requested auto-merge and reviews pass) squash-merge to default branch and delete feature branch.

### README overhaul (mandatory for every product)

Rewrite `README.md` with **two top sections**:

#### Start here (novice)
Plain everyday words, zero jargon:
- What it is
- What problems it solves
- Step-by-step install and first use
- Edge cases and how to still use it when you hit them

#### For technical users
- Mermaid architecture diagram (GitHub-native render)
- How it works under the hood
- Metrics / activation definition
- Dev install, test commands, storage/privacy notes

### Ship checklist per repo

- [ ] All task IDs for this product implemented or honestly deferred with reason in PR
- [ ] `docs/TASKS.md` updated (checkboxes match reality)
- [ ] README novice + technical sections done
- [ ] Build/tests pass (commands in this file)
- [ ] Design pass (hierarchy, motion, empty states, reduced-motion)
- [ ] Code pass (edge cases, no regressions)
- [ ] Security pass (secrets, XSS, storage, permissions, no accidental egress)
- [ ] Branch pushed; PR opened with body mapping commits → task IDs → metrics
- [ ] Merge only if user wants auto-merge **or** explicitly asks

### Related docs (read if needed)

| File | Why |
|------|-----|
| `~/Desktop/product-flow-metrics-task-list.md` | Original product task specs + metrics definitions |
| `~/Desktop/pm-portfolio-analysis-lenny.md` | Why these metrics matter (senior PM framing) |
| `~/Desktop/portfolio-implementation-plan-2026-07-10.md` | Multi-repo orchestration notes |
| `~/Desktop/fable-portfolio-handoff/STATUS.md` | What Fable completed (mostly plans only) |



## Work already completed

Product already has tutorial, AAR, commander stats, guest mode, telemetry estimates. **Flow-metrics tasks still open** per Fable plan (activation constant, soft-gate custom, AAR enhancements, spend transparency UI).

**Verify:**
```bash
cd backend && uv sync --extra dev && uv run pytest tests/ -q
cd frontend && npm ci && npm run typecheck && npx jest --silent
# Full stack: docker compose up
```

## Original product task spec

# P2 — KshetraNetra

## Product in one line

Turn-based geopolitical wargame with LLM game master + after-action report.

## Current gap

Deep system; portfolio only if you show **complete a first war** and **return for war #2**.

---

### Task KN-1 — Tutorial war is the only first path

| Field | Detail |
|-------|--------|
| **Flow change** | New users: **Start tutorial** (Errant Missile, first 3 turns guided) before free-form / custom prompt. Custom locked until tutorial complete (or soft-gated with warning). |
| **How it helps** | Activation = finished tutorial war or first full war. |
| **Metric: Activation** | `activated = completed_war OR completed_tutorial` |
| **Privacy** | Game state on your backend/DB as product requires — be explicit in UI: *what is stored (orders, scenarios)* vs *LLM provider if user BYOK*. |
| **Acceptance** | Guest can finish tutorial without account friction if you allow guest play. |

### Task KN-2 — After-action report as the scoreboard

| Field | Detail |
|-------|--------|
| **Flow change** | End of war: commander rating, escalation arc, 3 decision highlights, CTA **Play again / Branch from turn N / Share read-only**. |
| **How it helps** | Engagement + share loop; clear “session outcome.” |
| **Metric: Engagement** | Turns per war; wars completed |
| **Metric: Retention** | User starts war #2 within 7 days (if accounts exist) |
| **User understanding** | Rating rubric in plain language (objectives met, escalation control, etc.). |
| **Acceptance** | No war ends on a blank screen. |

### Task KN-3 — Privacy / model spend transparency

| Field | Detail |
|-------|--------|
| **Flow change** | Settings: which model, estimated tokens/cost per turn if applicable, data sent to provider. |
| **How it helps** | Senior PM honesty for LLM products. |
| **Acceptance** | Visible before first paid-model call. |

**KshetraNetra north star:** wars completed per activated user per month.  
**User-facing:** wars finished + commander rating history.

---

## Full Fable implementation plan (100%)

# KshetraNetra — Implementation Plan (KN-1, KN-2, KN-3)

Branch: `feat/flow-metrics-2026-07` (default branch: `main`)
Repo root: `scratchpad/portfolio/KshetraNetra`

## Codebase reality check (what already exists)

This repo is far more mature than the tasks.md gap analysis assumed. Much of KN-1/KN-2 is
partially shipped; the plan below **extends** the existing surfaces rather than building new ones.

| Already shipped | Where |
|---|---|
| "Start tutorial (Errant Missile)" CTA, guided turns 1–3 overlay, `?tutorial=1` mode | `frontend/src/components/wargame/WargameHub.tsx`, `TutorialOverlay.tsx`, `WargameShell.tsx`, `app/play/PlayPageClient.tsx` |
| Tutorial-done flag in localStorage (`kn_wargame_tutorial_done`) | `frontend/src/lib/wargame-tutorial.ts` |
| After-action report: outcome, final score, decisive factors, turn timeline, share link, "Start new war", celebration | `frontend/src/components/wargame/AfterActionReport.tsx` |
| Commander rating (S–D grade, 0–100 score, breakdown bars) + **local-first** career store in localStorage (`kn_commander_stats`) | `frontend/src/lib/commander-stats.ts`, `components/wargame/CommanderStats.tsx` |
| Branch-from-turn API + "Branch from here" in replay view | `backend/app/routers/wargame.py` (`POST /{session_id}/branch`), `WargameReplayView.tsx` |
| Per-session LLM/image/video token+cost telemetry (server-side, JSONL, no third-party analytics) | `backend/app/services/wargame_telemetry.py` (`ESTIMATED_TOKENS_PER_LLM_CALL=500`, `USD_PER_TOKEN`, `USD_PER_IMAGE`) |
| Hub community summary endpoint (`GET /api/wargame/telemetry/summary`) shown as "Community avg: N LLM calls/turn" | `routers/wargame.py:358`, `WargameHub.tsx:96` |
| Recap cost estimate before video generation | `GET /{session_id}/recap/estimate`, `WargameRecap.tsx` |
| Guest play without account friction | `POST /api/auth/dev-guest`, `AuthManager.ensureGuestBackendSession()`, `NEXT_PUBLIC_DEV_GUEST_MODE=true` in `docker-compose.yml` |
| LLM provider/model settings with free-tier catalog | `frontend/src/components/settings/LLMSettingsPanel.tsx` (858 lines), `/settings/simulation` tabs |

**What's genuinely missing** (the real work):

- KN-1: no soft-gate on the custom-scenario prompt for new users; no named activation constant; no "what is stored where" privacy disclosure on the hub.
- KN-2: AAR has no escalation arc, no "3 decision highlights", no Branch CTA, no plain-language rating rubric, no privacy/method microcopy; My Wars has no commander-rating history surface.
- KN-3: Settings never says what data is sent to the provider or what a turn costs; nothing cost-related is visible **before** the first paid-model call; no per-war usage line in the AAR.

## Design decisions (respecting global constraints)

- **Local-first metrics:** the activation flag, wars-completed counter, and commander rating history stay in `localStorage` (`kn_commander_stats`, `kn_wargame_tutorial_done`) exactly as today. War transcripts (orders + scenes) necessarily live in the product DB — the spec explicitly allows this ("Game state on your backend/DB as product requires — be explicit in UI"). We add the explicitness, not new server-side user analytics. No new telemetry endpoints that receive client data; the two read-only GETs added below only *serve* numbers the backend already has.
- **One activation event, named constant:** `frontend/src/lib/wargame-activation.ts` exporting `ACTIVATION_EVENT` + `isActivated()` (spec: `activated = completed_war OR completed_tutorial`). Derived from the two existing localStorage stores — no new key needed.
- **Scoreboard = the AAR** (already the natural success screen). We make it the full emotional payoff: rating + escalation arc + decision highlights + wars-finished history, each with method caveat + privacy line.
- **Honest estimates:** all cost numbers reuse the backend's existing single source of truth (`wargame_telemetry.py` constants) — never re-declared in the frontend.

---

## KN-1 — Tutorial war is the only first path

### 1a. New activation module (named constant)

**Create `frontend/src/lib/wargame-activation.ts`:**

```ts
import { loadCommanderStats } from '@/lib/commander-stats';
import { isWargameTutorialDone } from '@/lib/wargame-tutorial';

/**
 * The single activation event for KshetraNetra.
 * A user is "activated" when they have completed the tutorial war
 * OR finished any full war (any outcome). Evaluated purely from
 * localStorage — never reported anywhere.
 */
export const ACTIVATION_EVENT = 'completed_tutorial_or_first_war' as const;

export function isActivated(): boolean {
  if (isWargameTutorialDone()) return true;
  return loadCommanderStats().wars.length > 0;
}
```

`loadCommanderStats().wars` only contains **finished** wars (records are written by
`CommanderStats` on the AAR mount), so `wars.length > 0` ⇔ `completed_war`.

**Create `frontend/src/lib/__tests__/wargame-activation.test.ts`:** jest test — not activated
initially; activated after `markWargameTutorialDone()`; activated after `recordCommanderWar(...)`
(use existing `clearCommanderStats()` / `clearWargameTutorialDone()` helpers between cases).

### 1b. Soft-gate the custom scenario until activated

**Modify `frontend/src/components/wargame/WargameHub.tsx`:**

- Import `isActivated` and compute `const activated = isActivated()` inside the existing
  `useEffect(() => { setTutorialDone(...) ... }, [])` (client-only, same pattern as `tutorialDone`)
  into a new `const [activated, setActivated] = useState(false)`.
- Preset selection stays fully open (presets are the guided path). Only the **free-text custom
  prompt** is soft-gated: when `!activated`, collapse the `<textarea>` behind a disclosure
  `<details>`/toggle row styled like the existing engine cards:
  - Toggle label: `Custom scenario — recommended after the tutorial`
  - Warning shown when expanded (never a hard lock, per spec "soft-gated with warning"):
    > *Custom wars skip the guided ramp — the game master improvises the whole theater.
    > You can play one now, but the 3-turn tutorial (about 5 minutes) teaches the turn loop first.*
  - Once `activated`, render the textarea exactly as today (no disclosure).
- Reorder the "New here?" card CTA so **Start tutorial** is visually primary for `!activated`
  users: swap `variant="outline-sm"` → `variant="primary"` on the tutorial button in the
  "New here?" card when `!activated` (keep `Start war` primary in the bottom bar — presets are
  still one click).

### 1c. "What's stored where" privacy disclosure on the hub

**Modify `frontend/src/components/wargame/WargameHub.tsx`** — add one microcopy block at the
bottom of the main scenario `Card` (below the start bar), `font-mono text-[10px] hud-text-readable`,
matching existing hub microcopy style:

> **What's stored where** — Your orders, turn scenes, and outcomes are saved to your
> KshetraNetra account so you can replay, branch, and share. Your commander rating history
> is stored **only in this browser** — never uploaded. Each turn sends the scenario briefing,
> a world-state summary, and your orders to the LLM provider you chose in Settings; nothing else.

(Also referenced from Settings in KN-3 — same wording, single source: put the three strings in
`frontend/src/lib/i18n/wargame.ts` under new keys `privacy.storedWhere`, `privacy.localOnly`,
`privacy.sentToProvider` and use `tWargame()` in both places.)

### 1d. Guest acceptance path (verify, no code expected)

Guest flow already exists (`AuthManager.ensureGuestBackendSession()` on `decide`, dev-guest
enabled in `docker-compose.yml`). Acceptance check only: with the stack up
(`docker compose up`), open `/play` in a fresh profile → Start tutorial → finish 3 guided
turns → tutorial marked done → `isActivated() === true`, no login wall. If the start call (not
just decide) requires auth, mirror the `ensureGuestBackendSession()` guard from
`useWargame.decide` into `useWargame.start` (small change in `frontend/src/hooks/useWargame.ts`).

### KN-1 tests / acceptance

- `frontend/src/app/play/__tests__/` or a new `WargameHub` test: renders disclosure + warning
  when not activated; plain textarea when activated (mock `wargame-activation`).
- Existing `TutorialOverlay.test.tsx` must stay green (no changes to overlay).
- Acceptance (manual, `docker compose up`): guest finishes tutorial without account friction;
  custom prompt reachable but warned for a brand-new user.

---

## KN-2 — After-action report as the scoreboard

### 2a. Escalation arc

**Create `frontend/src/components/wargame/EscalationArc.tsx`** (small, presentational):

- Props: `turnHistory: GameTurnRecord[]`, `finalScene: Scene`, `resolvedState?: GameStateSnapshot | null`.
- Data: `escalation_level` per turn from `turnHistory[].scene`, falling back to
  `resolvedState?.escalation_history` (both already exist — same sources as
  `computeEscalationPeak()` in `lib/commander-stats.ts`; extract a shared
  `getEscalationSeries()` helper into `lib/commander-stats.ts` and reuse it in
  `computeEscalationPeak`).
- Render: inline SVG bar strip (one bar per turn, height ∝ level/10, `bg-hostile` tint ≥7,
  `accent-sunset` 5–6, `accent-breeze` ≤4), turn number on hover via `<title>`. Header row:
  `Escalation arc · peak N/10`. No chart library — repo has none for this and doesn't need one.

**Modify `frontend/src/components/wargame/AfterActionReport.tsx`:** render `<EscalationArc …/>`
in the existing two-column grid (third card next to Final score / Belligerents, or full-width
row directly under the grid).

### 2b. Three decision highlights

**Add to `frontend/src/lib/commander-stats.ts`:**

```ts
export interface DecisionHighlight {
  turnNumber: number;
  turnId: string;          // GameTurnRecord.id — used by the Branch CTA
  decision: string;        // humanized player_decision
  scoreDelta: number;      // scene.score_delta of the *resolved* turn
  escalationAfter: number;
}
export function computeDecisionHighlights(turnHistory: GameTurnRecord[], limit = 3): DecisionHighlight[]
```

Logic: for each turn `i ≥ 1` with `turnHistory[i-1].player_decision != null`… actually the
decision that *produced* turn `i` is stored on record `i` (`player_decision` on the resolved
record — verify against `TurnLog.tsx` which already renders decisions per turn and copy its
convention). Rank by `Math.abs(scene.score_delta)`, tie-break by `escalation_level` change,
take top `limit`, sort chronologically. Reuse `parseChoiceId()`; humanize `choice:x — label`
strings the way `TurnLog` does.

**Modify `AfterActionReport.tsx`:** new card **"Decision highlights"** above the Turn timeline:
each row `Turn N · "<decision>" · ΔScore +X / −X · escalation Y/10` plus a per-row
**`Branch from turn N`** outline button.

**Add jest coverage** in `frontend/src/lib/__tests__/commander-stats.test.ts` (existing file):
`computeDecisionHighlights` picks the largest |Δ| turns, handles <3 decisions, handles empty history.

### 2c. Branch CTA on the AAR

**Modify `AfterActionReport.tsx`:**

- Import `branchWargame` from `@/lib/api` (already exported) and `useRouter`.
- Per-highlight button calls `branchWargame(sessionId, { turn_id: highlight.turnId })` then
  `router.push('/play?session=' + response.session.id)` — mirror the exact handling in
  `WargameReplayView.tsx:69` (toast on success/failure via `useNotificationStore`, `branching`
  state). Extract nothing yet; the two call sites are small.
- Add a fourth CTA in the bottom button row: `Branch last stand` → branches from the final
  turn (`turnHistory.at(-1)`). Button order becomes: `Play again` (rename of
  `aar.startNewWar` — see i18n below) · `Branch from turn N` (last turn) · `Copy link` ·
  `Share` · `Return to hub`.

**Modify `frontend/src/lib/i18n/wargame.ts`:** add keys
`aar.decisionHighlights: 'Decision highlights'`, `aar.branchFromTurn: 'Branch from turn {n}'`
(follow existing interpolation convention — check `tWargame` signature; if no interpolation
support, build the string at the call site), `aar.escalationArc: 'Escalation arc'`,
`aar.ratingMethod`, `aar.privacyLine` (copy below).

### 2d. Plain-language rating rubric + privacy line

**Modify `frontend/src/components/wargame/CommanderStats.tsx`** — under the breakdown bars add
a collapsible `<details>` "How this rating works" plus a fixed privacy strip:

Method copy (`aar.ratingMethod`):

> **How this rating works** — Outcome (up to 40 pts): did you win, stall, or lose the war.
> Performance (25): score accumulated per turn and how fast you closed it out. Escalation
> discipline (15): the lower your peak escalation, the more points. Nuclear restraint (10):
> passing on nuclear options scores highest. It's a fixed rubric computed from your turn
> history on this device — a game heuristic, not a military judgment.

Privacy strip (`aar.privacyLine`, rendered `font-mono text-[10px]` under the career record —
this is the required scoreboard privacy line, adapted to this product):

> Rating and career record are computed and stored **only in this browser**. Never uploaded.
> The war transcript itself lives in your KshetraNetra account for replay and sharing.

### 2e. Commander rating history in My Wars (user-facing north star surface)

**Modify `frontend/src/app/my-wars/page.tsx`:**

- At the top of the sessions list render a **"Commander career"** card (reuse the exact
  markup pattern from `WargameHub.tsx:255-287`): wars finished, victories, avg score, best
  rating — from `getLifetimeSummary(loadCommanderStats())`.
- Under it, a compact **rating history** strip: last 10 `CommanderWarRecord`s as grade chips
  (`GRADE_STYLES[grade].color`) with scenario title + date tooltip, newest first, plus
  `Last war: X days ago` computed from `recordedAt` (local retention proxy — no server call).
- Same privacy strip as 2d beneath it.
- Optional dedupe: since war records key on `sessionId`, cross-link chip → `/my-wars/replay/[sessionId]`.

**Engagement metrics (local, already captured):** turns per war (`turnsPlayed` per record) and
wars completed (`wars.length`) are both in `kn_commander_stats` — the My Wars card surfaces
them; nothing is sent anywhere.

### KN-2 acceptance

- Finish Errant Missile (or force an outcome via mock provider): AAR shows rating + escalation
  arc + up to 3 decision highlights + Branch CTA — no war ends on a blank screen (already
  guaranteed by phase machine; new sections must render safely with 1-turn wars — test empty/short
  histories in jest).
- Branch button creates a new session and lands in `/play` resumed at that turn.
- `npm run typecheck`, `npx jest` green; `docs/STATUS.md` updated (repo rule).

---

## KN-3 — Privacy / model spend transparency

### 3a. Backend: expose the existing estimate constants + per-session usage (read-only)

**Modify `backend/app/schemas/wargame.py`:** extend `WargameHubTelemetrySummary` with
`estimated_tokens_per_turn: int = 500` and `estimated_usd_per_turn: float = 0.0`; add:

```python
class WargameSessionTelemetry(BaseModel):
    session_id: UUID
    llm_calls: int = 0
    estimated_llm_tokens: int = 0
    actual_llm_tokens: Optional[int] = None
    images_generated: int = 0
    videos_generated: int = 0
    estimated_usd: float = 0.0
```

**Modify `backend/app/services/wargame_telemetry.py`:**

- `get_hub_telemetry_summary()` additionally returns
  `estimated_tokens_per_turn = ESTIMATED_TOKENS_PER_LLM_CALL` and
  `estimated_usd_per_turn = round(ESTIMATED_TOKENS_PER_LLM_CALL * USD_PER_TOKEN, 4)` —
  single source of truth stays in this module.
- New `get_session_telemetry_snapshot(session_id) -> dict | None`: return the in-memory
  `SessionTelemetry` if present, else the latest JSONL record for that session (reuse the
  parsing loop from `list_recent_session_telemetry`, filtered by id) — survives restarts.

**Modify `backend/app/routers/wargame.py`:** new endpoint below the summary route:

```python
@router.get("/{session_id}/telemetry", response_model=WargameSessionTelemetry)
def get_wargame_session_telemetry(session_id: UUID, db=Depends(get_db), current_user=Depends(get_current_user)):
    # 404 if session not found; 403/404 if session.user_id != current_user.id (copy the
    # ownership check used by share/branch endpoints in this file)
```

Returns zeros (not 404) when no telemetry exists yet, so the AAR line renders honestly as
"~0 recorded". **This is read-only** — no new data collection; JSONL telemetry already exists.

**Tests: `backend/tests/test_wargame_telemetry_api.py`** (new, follow style of existing
router tests): summary includes per-turn estimate fields; session endpoint enforces ownership;
falls back to JSONL after `reset_telemetry_state()` (use `set_telemetry_file` helper).

### 3b. Settings: "Data & spend transparency" section (visible before first paid call)

**Modify `frontend/src/components/settings/LLMSettingsPanel.tsx`** — add a bordered section
between the provider form and the failover block (same `border-t border-hairline pt-2` pattern):

Heading: `Data & spend transparency`

- **Active engine line:** `Game master: {provider} · {model}` (from current form state).
- **Cost line** (fetch `getWargameTelemetrySummary()` — the panel is authed; reuse the call
  pattern from `WargameHub.tsx:96`):
  > *Estimated spend: ~{estimated_tokens_per_turn} tokens ≈ ${estimated_usd_per_turn} per turn,
  > typically 8–12 turns per war. This is a flat heuristic, not your provider's meter — real
  > usage varies with scenario length and retries. Models ending in “:free” and the mock
  > provider never bill.*
- **Data sent** (`tWargame('privacy.sentToProvider')`, shared with hub copy from KN-1c):
  > *Each turn sends your chosen provider: the scenario briefing, a world-state summary, and
  > your orders — under your own API key (BYOK). It never sends your email, account ID, or
  > your other wars. Providers may log requests per their own policies.*
- **Stored where** (`tWargame('privacy.storedWhere')` — same string as hub).

This satisfies "visible before first paid-model call": the only way to leave the free/composer
default is this panel, and the hub engine card (3c) covers users whose provider was already
configured.

### 3c. Hub pre-flight cost line

**Modify `frontend/src/components/wargame/WargameHub.tsx`:** the hub already fetches
`getWargameTelemetrySummary()` and `getLLMSettings()`. Extend the existing meta row
(`Typical turn resolve … · Community avg …`) with, for non-composer/non-free providers:
`Engine: {provider} — est. ~{tokens}/turn (≈ ${usd})` linking to
`/settings/simulation` (title tooltip: `Estimate only — see Settings → Data & spend transparency`).
Store `estimated_tokens_per_turn`/`estimated_usd_per_turn` in state from the summary response;
add the fields to the frontend response type in `frontend/src/lib/api.ts` /
`frontend/src/lib/wargame.ts` (`WargameHubTelemetrySummary` mirror — keep in sync note at
`lib/wargame.ts:1` applies; update `wargame-contract.test.ts` if it asserts this shape).

### 3d. AAR usage line (per-war outcome honesty)

**Modify `frontend/src/lib/api.ts`:** add
`getWargameSessionTelemetry(sessionId) => apiGet<WargameSessionTelemetry>('/api/wargame/${sessionId}/telemetry')`.

**Modify `AfterActionReport.tsx`:** fetch on mount (non-blocking, hide on error) and render one
mono line above the bottom CTAs:

> *This war: {llm_calls} game-master calls · ~{tokens} tokens ≈ ${estimated_usd} est.
> {images_generated} images. Estimates use a flat per-call heuristic — check your provider
> dashboard for exact billing.*

### KN-3 acceptance

- `/settings/simulation` (Simulation tab) shows model + per-turn estimate + data-sent copy with
  **no war started yet** (backend summary endpoint requires only login — guest token works).
- Hub shows engine estimate line for a paid provider before Start war.
- AAR shows per-war usage after a completed war.
- `uv run pytest tests/ -q` green including new telemetry API tests.

---

## Commit sequence (conventional commits, small)

1. `feat(play): add named activation event and soft-gate custom scenarios pre-tutorial` (KN-1a/1b + tests)
2. `feat(play): add storage/privacy disclosure to wargame hub` (KN-1c, i18n keys)
3. `feat(aar): add escalation arc and decision highlights to after-action report` (KN-2a/2b + tests)
4. `feat(aar): add branch-from-turn CTA and plain-language rating rubric` (KN-2c/2d)
5. `feat(my-wars): surface commander career and rating history` (KN-2e)
6. `feat(wargame): expose per-turn cost estimate and per-session telemetry endpoints` (KN-3a + backend tests)
7. `feat(settings): add data & spend transparency section to LLM settings` (KN-3b)
8. `feat(play,aar): show engine cost estimate pre-war and usage line post-war` (KN-3c/3d)
9. `docs: update STATUS.md for flow-metrics work` (repo rule: update `docs/STATUS.md` after work)

## Build / test / typecheck commands (verified on this checkout)

| What | Command | Verified result |
|---|---|---|
| Backend deps | `cd backend && uv sync --extra dev` | OK (uv 3.12 venv) |
| Backend tests | `cd backend && uv run pytest tests/ -q` | **567 passed, 1 skipped** (~40s, in-memory SQLite, no Docker needed) |
| Frontend deps | `cd frontend && npm ci` | OK (873 packages) |
| Frontend typecheck | `cd frontend && npm run typecheck` | clean |
| Frontend unit tests | `cd frontend && npx jest --silent` | **43 suites / 176 tests passed** |
| Full stack (manual acceptance) | `docker compose up` then `./scripts/smoke-errant-missile.sh` | not run here (needs Docker daemon); canonical smoke per CLAUDE.md |

Note: CLAUDE.md's `.venv/bin/python -m pytest` path assumes a pre-built venv; `uv sync --extra dev && uv run pytest`
is the reproducible equivalent and is what was verified. `npm run build` exists but was not run
(heavy Next build); typecheck + jest are the repo's stated verification gates.

## Infeasible / deliberately narrowed items

- **KN-2 retention metric "user starts war #2 within 7 days"** — cannot be computed as a cohort
  metric without server-side user analytics, which the global constraints forbid. Narrowed to the
  local, user-visible proxy: "Last war: X days ago" + rating history on My Wars (computed from
  `kn_commander_stats` timestamps on device). Honest and sufficient for the user-facing story.
- **KN-1 "custom locked until tutorial complete"** — implemented as the spec's allowed
  alternative (soft-gate with warning), because hard-locking would break the existing
  smoke/E2E flows (`golden-path.spec.ts`, `smoke-errant-missile.sh`) and the War Room legacy path.
- Everything else in KN-1/2/3 is feasible in the current codebase.


## Agent completion checklist

- [ ] KN-1 activation + soft-gate + privacy copy
- [ ] KN-2 AAR escalation, highlights, branch, My Wars career
- [ ] KN-3 spend transparency settings + hub + AAR
- [ ] Update docs/STATUS.md (repo rule)
- [ ] README dual sections
- [ ] docs/TASKS.md
- [ ] Backend + frontend tests green
- [ ] PR opened (private repo OK)
