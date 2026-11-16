# Resolve Turn — Player Decision + Enemy AI

Adjudicate **turn {turn_number}** of **{scenario_title}**. The player commands **{player_side}**. Integrate their decision, simulate all enemy and neutral reactions, and emit the next Scene JSON.

---

## Session State

**Simulation clock:** {sim_time}

**Escalation (start of turn):** {escalation_level}/10

**Player's decision this turn:**
```
{player_decision}
```

If the decision was a choice ID, the full choice object was:
```json
{chosen_choice_json}
```

If free text, interpret as a **written order** from the player's national command authority. Apply realistic feasibility, time, and political constraints.

---

## Prior Turn (for continuity)

```json
{prior_scene_json}
```

---

## Turn History (compressed)

{turn_history_summary}

---

## World Context (seed data excerpt)

{world_context}

---

## Adjudication Instructions

### Binding White-cell inputs

The controller has already calculated bounded mechanics and Red-cell intent. They
are authoritative: narrate their implications, but do not replace their values.

**Binding adjudication:**
```json
{binding_adjudication_json}
```

**Red commander plan:**
```json
{red_commander_plan_json}
```

### 1. Resolve the player's order
- Determine **immediate military/diplomatic effects** within the current escalation band.
- Update `forces_status` for all belligerents: readiness deltas, new losses, `notable` lines. `losses` is a **cumulative** running list: carry forward every prior loss and add new ones; name only units that exist in the seed context for that side; state any reinforcement in `notable`.
- Move `escalation_level` if the order crosses a threshold (mobilization, strike, nuclear alert, etc.).
- If the order is impossible, infeasible this turn, or rejected by the player's own chain of command, narrate the failure **in-world** — do not break character.

### 2. Enemy AI response
For each non-player belligerent:
- What do they **observe** (open-source + ISR plausible to them)?
- What does their **doctrine** (from seed context) demand?
- What is their **move** this turn — diplomatic, conventional, cyber, nuclear posture?
- React **this turn**, not next turn. The player faces consequences now.

### 3. Map & domains
- Set `map.focus_region` to where the action is hottest.
- Add `highlights` with real coordinates for every new flashpoint, scramble, strike, or mobilization.
- Set `active_domains` to panels the UI should mount (1–4 domains).

### 4. Choices for next beat
- Offer **3–4** distinct choices for `{player_side}` with varied `risk` and `domain` tags.
- Nuclear options only if `escalation_level >= 8` and seed data shows a credible arsenal.
- Set `allow_freetext: true` unless the scenario has ended.

### 5. Outcome check
Evaluate victory conditions for `{scenario_title}`:
- If met → set `outcome` (`victory`|`defeat`|`stalemate`|`catastrophe`) and final choices may be omitted.
- If not met → `outcome: null` and `score_delta` reflects this turn's performance (-20 to +20).

### 6. Visuals
- `loading_brief.text` — one paragraph framing **what happens next** after this resolution.
- `image_requests` — 1–2 entries with appropriate `type` for the most cinematic beat.
- `video_prompt` — breaking-news style one-liner.

---

## Output

Emit **one Scene JSON object** per `game_master/system.md`. `turn` must equal **{next_turn_number}**.

No markdown. No explanation. JSON only.
