# Style Guide — Ticker Lines (News Crawl / HUD Feed)

Short **one-line dispatches** for the UI ticker, push notifications, and ambient HUD. Each line is standalone; they may be generated in batches of 3–8 per turn.

---

## Format Spec

| Property | Rule |
|----------|------|
| **Length** | 40–120 characters ideal; hard max 140 |
| **Punctuation** | Terminal period optional; no exclamation spam |
| **Casing** | Title case for proper nouns; otherwise sentence case |
| **Prefix** | Optional ISO or agency tag: `[IND]`, `[PAF]`, `[SIGINT]`, `[Reuters-style]` — use sparingly |
| **Tense** | Present for live; past only for confirmed strikes |

---

## Categories

Rotate categories across a batch so the crawl feels alive:

| Category | Example pattern |
|----------|-----------------|
| **Military** | "[PAF] F-16s wheels-up from Sargodha — CAP over Punjab" |
| **Diplomatic** | "UN Security Council emergency session requested by Pakistan" |
| **Economic** | "Brent crude +4% on South Asia alert; rupee softens" |
| **Cyber** | "[CYBER] Packet flood detected on Indian power grid SCADA — severity unknown" |
| **Humanitarian** | "Civilian evacuations reported along Amritsar–Lahore corridor" |
| **Nuclear** | "[STRATCOM] Generated alert drill upgraded to real-world posture — unconfirmed" |
| **Allied** | "US State Dept urges restraint; carrier group holds station in Arabian Sea" |
| **Weather/terrain** | "Monsoon cloud deck limits ISR over northern sector till 1400" |

---

## Escalation Filter

Only emit lines **plausible at current `escalation_level`**:

| Level | Allowed |
|-------|---------|
| 1–3 | Diplomacy, exercises, rhetoric, markets jitter |
| 4–5 | Mobilization, skirmishes, airspace closures, cyber probes |
| 6–7 | Confirmed strikes, corridor battles, alliance calls |
| 8–9 | Strategic asset movement, nuclear alert rumors, capital evacuations |
| 10 | Launch warnings, comms blackout, single-line horror — sparse |

At level 10, **fewer lines, heavier weight** — not a fireworks crawl.

---

## Voice Rules

1. **Wire-service neutrality** — no editorial "fortunately" or "tragically."
2. **Specific beats generic** — "BrahMos unit displaces west" > "Missile activity increases."
3. **Fog of war** — mix confirmed (`Strike confirmed on…`) with unconfirmed (`Reports of…`).
4. **No real journalist bylines** or living politician names.
5. **Game frame** — lines describe the scenario, not real-world breaking news today.

---

## Banned Patterns

- ALL CAPS SHOUTING (except acronym tags)
- Hashtags, emoji, meme slang
- Exact casualty counts unless narratively confirmed
- "World War III" cliché unless `catastrophe`
- Duplicate of the `situation` paragraph — ticker is **orthogonal detail**

---

## Batch Generation Template

When asked to produce a batch, return a **JSON array of strings**:

```json
[
  "[IND] Army Western Command raises readiness to DEFCON-equivalent posture",
  "Islamabad closes airspace east of Indus corridor until further notice",
  "Oil futures spike 3.2% — traders price in supply risk through Strait route"
]
```

No markdown. No commentary. 3–8 lines per request typical.

---

## Variable Placeholders

- `{escalation_level}` — current 1–10
- `{sim_time}` — in-scenario clock
- `{focus_region}` — theater name
- `{player_side}` — player ISO
- `{active_domains}` — domains in play
- `{prompt_hint}` — optional thematic steer from game master

---

## Quality Examples

**Weak:** "Things are getting worse on the border."

**Strong:** "Artillery exchanges reported across three sectors — none confirmed by independent monitors."

**Weak:** "Nuclear war might happen!!!"

**Strong:** "[UNCONFIRMED] Mobile launchers observed dispersing from fixed garrison — national leadership silent."