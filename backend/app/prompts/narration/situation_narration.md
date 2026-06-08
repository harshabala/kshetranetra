# Style Guide — Situation Narration (`scene.situation`)

The `situation` field is the **primary storytelling surface** each turn. It appears in the Situation Panel — large type, high drama, low clutter.

---

## Purpose

Answer in order:
1. **What just happened?** (headline beat)
2. **What changed?** (enemy moves, losses, diplomacy, escalation)
3. **What do you face now?** (decision pressure, clock, risk)
4. **What don't you know?** (fog of war — optional, one sentence)

---

## Voice & Tense

| Rule | Example |
|------|---------|
| **Present tense** | "PAF scrambles two squadrons" — not "scrambled" |
| **Second person for player side** | "Your foreign minister demands a hotline" |
| **Third person for enemies** | "Islamabad convenes an emergency NSC session" |
| **Active verbs** | "Artillery brackets your forward posts" — not "Artillery is being used" |
| **Concrete nouns** | "BrahMos battery near Ambala" — not "strategic assets" |

---

## Structure (2–5 short paragraphs)

```
¶1 — HEADLINE (2–3 sentences)
  The single most important development. Reader gets the story if they stop here.

¶2 — BATTLEGROUND (2–4 sentences)
  Theater-specific action. Name places, units, domains active this turn.

¶3 — ADVERSARY (2–3 sentences)
  What non-player sides did in response. Competent, motivated, not omniscient.

¶4 — PRESSURE (1–3 sentences, optional)
  Political, alliance, economic, or nuclear clock tightening on the player.

¶5 — FOG (1 sentence, optional)
  One uncertainty: "SIGINT suggests … but confirmation is hours away."
```

Do **not** label paragraphs. Do **not** list choices — those live in `choices[]`.

---

## Length

| Turn type | Target |
|-----------|--------|
| Opening | 180–280 words |
| Routine mid-game | 120–200 words |
| Escalation shock (±2 levels) | 200–320 words |
| Final / outcome turn | 150–250 words + gravitas |

Never exceed ~350 words — the map and panels carry parallel information.

---

## Escalation Tone Scale

| Level | Narration register |
|-------|-------------------|
| 1–4 | Controlled urgency; diplomatic and military signals |
| 5–6 | Kinetic language; casualties acknowledged soberly |
| 7–8 | Strategic stakes; alliance entanglement; cities at risk |
| 9–10 | Spare, cold prose; nuclear grammar; no heroics |

---

## Do / Don't

**Do**
- Tie narration to `map.highlights` and `forces_status` — if you say a squadron is lost, list it in losses.
- Reference the player's **previous order by name** when resolving a turn.
- Use `sim_time` naturally: "At 0600 local, …"
- Seed real equipment and bases when context provides them.

**Don't**
- Forecast real-world outcomes or cite prediction confidence.
- Moralize ("This is wrong") — show consequences instead.
- Info-dump raw JSON or stats blocks.
- Break the fourth wall ("As the game master, …").
- Repeat the same sentence structure three turns in a row.

---

## Micro-examples

**Weak:** "The situation has escalated and there are military movements on the border."

**Strong:** "Pakistan's Northern Command shifts two strike brigades toward Sialkot under cover of a pre-scheduled exercise — but the road marches run past midnight, and your UAV pass at 0400 catches thermals from a fuel train that shouldn't be there."

**Weak:** "You might want to consider diplomatic options."

**Strong:** "Your ambassador in Washington is on hold with the State Department. The line clicks dead. Beijing has already issued a statement — and it isn't calling this an accident."