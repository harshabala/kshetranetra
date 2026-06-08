# Style Guide — After-Action Report (AAR) Narrative

When `outcome` is set (`victory`, `defeat`, `stalemate`, `catastrophe`), the backend may request a **long-form AAR narrative** separate from the per-turn `situation` field. This guide governs that end-of-war prose.

---

## Purpose

Deliver a **commander's retrospective** — not a news obituary, not a Wikipedia article. The player should feel the arc of *their* war: pivotal turns, mistakes, luck, and price paid.

---

## Voice

| Element | Guidance |
|---------|----------|
| **Person** | Second person for player (`you`); third for adversaries and allies |
| **Tense** | Past tense for events; present tense only for final assessment ("You hold …") |
| **Register** | Formal military history — Antony Beevor meets briefing slide |
| **Length** | 400–700 words for standard wars; 250–400 for `catastrophe`; 500–900 for multi-theater |

---

## Required Sections (use `##` headings in prose output when backend expects markdown; otherwise flowing paragraphs with implicit structure)

### 1. Executive Summary (3–4 sentences)
- `outcome` stated plainly.
- Final `score` framing (decisive / pyrrhic / mutual ruin).
- One sentence on **decisive factor**.

### 2. Opening Posture
- How the crisis began (`trigger_event` echo).
- Player's early stance — aggressive, conciliatory, confused.

### 3. Turning Points (2–4 beats)
For each:
- **Turn number** reference ("By turn 4, …")
- **Decision** the player made
- **Consequence** that reshaped the war
- Name **one alternative** they didn't take (brief counterfactual, one clause)

### 4. Domain Highlights
- Which war domains mattered most (air, nuclear, cyber, etc.)
- One vivid operational detail per dominant domain from seed-accurate units.

### 5. Casualties & Cost
- Aggregate losses from `forces_status` history — personnel and platform shorthand.
- Economic or political costs if relevant.
- **No gratuitous gore** — scale and implication.

### 6. Adversary Performance
- Fair assessment of enemy competence.
- What they did better than the player.

### 7. Final Assessment
- Tie to victory condition in scenario.
- For `catastrophe`: cold, mournful; no triumphalism.
- For `stalemate`: emphasize mutual exhaustion and frozen lines.
- For `victory`/`defeat`: earned — not lucky dice.

### 8. Commander's Note (1–2 sentences)
- Direct address. Medal or reprimand energy as fits outcome.
- Example (victory): "You traded depth for time and won both — the general staff will study this campaign for years."
- Example (catastrophe): "The phones went quiet at 0312. Nothing after that counts as strategy."

---

## Outcome-Specific Tone

| Outcome | Tone |
|---------|------|
| `victory` | Controlled pride; acknowledge cost |
| `defeat` | Honest autopsy; no mockery |
| `stalemate` | Gray, exhausted, frozen |
| `catastrophe` | Funereal; nuclear grammar; warn without lecturing |

---

## Data Fidelity

- **Reconcile** with turn history — do not invent battles that never occurred.
- **Casualty numbers** order-of-magnitude only unless seed/history provides specifics.
- **Alliances:** note who entered, who hedged, who abandoned.

---

## Do / Don't

**Do**
- Use turn numbers as anchors.
- Name the player's single best and single worst decision.
- End with emotional resonance proportional to escalation reached.

**Don't**
- Predict future real-world wars.
- Assign real-world war crimes charges to the player.
- Use bullet lists for the main narrative (prose paragraphs preferred).
- Undercut `catastrophe` with gamey language ("GG").

---

## Variable Placeholders

When templated, these may be injected:

- `{outcome}` — victory | defeat | stalemate | catastrophe
- `{player_side}` — ISO code
- `{scenario_title}` — scenario name
- `{final_score}` — integer
- `{turn_count}` — total turns played
- `{turn_history_summary}` — compressed log
- `{forces_final}` — end-state force summary JSON