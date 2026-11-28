# First Five Minutes — User Testing Script

**Purpose:** Verify that a brand-new player can start a game and reach the end of Turn 3 unaided in under 5 minutes (worth **1 point** in `docs/plans/2026-11-13-north-star.md`).

**Time needed:** ~10 minutes total (setup + 5-minute test + 2-minute debrief).

---

## 1. Pre-test Setup (before the participant sits down)

1. Start the KshetraNetra stack (`docker compose up` or local backend on `:8000` + frontend on `:3000`).
2. Ensure an LLM engine is ready:
   - **Zero-config:** Composer provider (no API key needed), or
   - **Live model:** `GEMINI_API_KEY` (or another provider) configured in `.env` / Settings.
3. Open a fresh incognito/private browser window to `http://localhost:3000` (ensures no prior `localStorage` state or cached session).
4. Confirm the landing page loads cleanly.

---

## 2. Prompt to Read Aloud

> "This is a turn-based geopolitical crisis game. Your goal is to start a game and play through the end of Turn 3. Please figure it out on your own without asking me questions — I'll just watch and take notes. Think aloud if you'd like."

Start a 5-minute timer when they touch the mouse/keyboard.

---

## 3. Observation Checklist (do not intervene unless stuck > 60 seconds)

| Milestone | Target | Observed Time | Notes / Friction |
|---|---|---|---|
| 1. Leaves landing page for `/play` (clicks **Start a War** or **Play**) | < 30s | | |
| 2. Completes first-run wizard / sign-in (or guest) and launches **Errant Missile** | < 1m 30s | | |
| 3. Reads **Turn 1** situation, map, and choices without confusion | < 2m 00s | | |
| 4. Submits Turn 1 decision → **Turn 2** loads (no "did it hang?" confusion) | < 3m 00s | | |
| 5. Submits Turn 2 decision → **Turn 3** loads | < 4m 00s | | |
| 6. Submits Turn 3 decision → **end of Turn 3** (Turn 4 or outcome) | ≤ 5m 00s | | |

---

## 4. Debrief Questions (2 minutes after)

1. "At any point, were you unsure what to click next?"
2. "Did you understand what was happening on the map and why your choices mattered?"
3. "Did any turn feel too slow or like it had frozen?"

---

## 5. Pass / Fail Rule

- **PASS (1 pt):** Participant reaches the end of Turn 3 **unaided** in **≤ 5 minutes** without hitting an unhandled error or asking for help.
- **FAIL (0 pt):** Participant gets stuck > 60s and needs a hint, hits an error/hang, or abandons before Turn 3. Record the exact step and blocker in `docs/plans/AGENT-LOG.md`.
