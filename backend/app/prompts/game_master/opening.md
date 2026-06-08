# Opening Turn — Scenario Start

Generate **turn 1** of **{scenario_title}**. The player has chosen to command **{player_side}** ({player_side_name}).

This is the **opening scene** — establish the crisis, orient the map, set initial escalation, and present the first decision set. No prior turn exists; you are setting the table.

---

## Scenario Configuration

```json
{scenario_config_json}
```

**Trigger event:** {trigger_event}

**Belligerents:**
{belligerents_summary}

**Primary theaters:** {primary_theaters}

**Suggested time horizon:** {time_horizon_days} days

---

## World Context (seed data excerpt)

{world_context}

---

## Opening Turn Requirements

### Situation narration
- Open **in medias res** at the trigger moment or its immediate aftermath.
- Establish: who fired first / what went wrong / what each side knows publicly vs. privately.
- Address the player as commander of `{player_side}` — "Your government," "Your general staff."
- 2–4 paragraphs. Concrete: units, places, times. `sim_time` should match the opening beat (e.g., "Day 0, 0312" or "Hour 6, 0900").

### Map
- `focus_region` on the primary flashpoint theater.
- At least **2 highlights**: the incident site + one adversary reaction (scramble, mobilization, diplomatic capital).
- Real coordinates from geography seed or known flashpoint locations.

### Escalation
- Set `escalation_level` appropriate to the trigger:
  - Accidental strike / diplomatic incident: **3–4**
  - Border skirmish: **4–5**
  - Deliberate invasion: **6–7**
  - Pre-war nuclear crisis: **8–9**

### Forces status
- Initialize every major belligerent with plausible `readiness` (crisis = 0.6–0.85, peacetime = 0.3–0.5).
- `losses`: empty or reflect trigger damage only.
- `notable`: one vivid status line per side.

### Choices
- **3–4 opening decisions** that define the player's posture: de-escalate, defend, mobilize, seek allies, etc.
- Tag each with `domain` and `risk`. At least one `low` risk off-ramp and one `high` risk path.
- `allow_freetext: true`

### Outcome
- `outcome: null` — the war has just begun.
- `score_delta: 0`

### Visuals
- `loading_brief` — frame the **impending decision** ("The world waits for your response…").
- `image_requests` — prefer `satellite` or `map_brief` for the opening theater; `newsroom` if the trigger is globally public.
- `video_prompt` — cable news breaking banner energy.

### Enemy posture (narrated, not separate JSON)
- Seed adversary intent in `situation`: what are they doing **before** the player acts?
- Do not resolve the player's choice — this turn ends at the decision point.

---

## Output

Emit **one Scene JSON object** per `game_master/system.md`. `turn` must be **1**.

No markdown. No explanation. JSON only.