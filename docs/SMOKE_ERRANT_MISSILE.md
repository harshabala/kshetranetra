# Errant Missile — End-to-End Smoke Test

Manual smoke script for the canonical **Errant Missile (BrahMos 2022)** playthrough. Run the automated pre-check first, then walk through the UI steps below.

**Time:** ~10–20 minutes (depends on LLM latency)
**Prerequisite:** Stack running (`docker compose up` or local dev servers)

---

## 0. Automated pre-check

```bash
./scripts/smoke-errant-missile.sh
```

**Expect:** All checks pass — health, presets (with `errant-missile`), and `/api/settings/{llm,image,video}`.

Override backend URL if needed:

```bash
BACKEND_URL=http://localhost:8000 ./scripts/smoke-errant-missile.sh
```

---

## 1. Login / guest mode

| Step | Action | Pass criteria |
|------|--------|---------------|
| 1.1 | Open http://localhost:3000 | Landing hero shows **Start a War** and featured presets |
| 1.2 | **Option A — Guest (dev):** Go to `/login` → click **Continue as guest** | Redirects to app; sidebar shows guest/analyst identity |
| 1.2 | **Option B — Registered:** Register or sign in at `/login` | JWT session active; `/play` does not block on auth |
| 1.3 | Confirm dev guest is enabled (if using guest) | `NEXT_PUBLIC_DEV_GUEST_MODE=true` or `NODE_ENV=development`; backend `DEV_GUEST_MODE` not `false` |

> Guest mode calls `POST /api/auth/dev-guest` and auto-provisions a backend JWT. Production builds require a real account.

---

## 2. Start a war — `/play`

| Step | Action | Pass criteria |
|------|--------|---------------|
| 2.1 | Navigate to **Play** (`/play`) via sidebar or landing CTA | Wargame hub loads: scenario cards, side selector, **Start war** |
| 2.2a | **Tutorial path:** Click **Start tutorial** | Opens Errant Missile with the guided lesson counter: decision 1 of 3 |
| 2.2b | **Preset path:** Select **Errant Missile** card, set side **India (IND)**, click **Start war** | Mission loading screen appears, then turn 1 situation |
| 2.3 | Verify engine status | Composer provider works without API key; other providers show reachable/ready in hub banner |

Direct URLs:

- Tutorial: `/play?tutorial=1`
- Errant preset: `/play?preset=errant-missile`

---

## 3. Play the three-turn tutorial

| Step | Action | Pass criteria |
|------|--------|---------------|
| 3.1 | Read the situation, map, cited trigger, and available off-ramps | Guided lesson shows **decision 1 of 3** and the India–Pakistan context is clear |
| 3.2 | Choose the verification / communication course of action | Resolution completes; the lesson advances to **decision 2 of 3** |
| 3.3 | Activate the direct military hotline | Escalation movement is explained; the lesson advances to **decision 3 of 3** |
| 3.4 | Review the nuclear-domain option, then choose **Hold fire** if the release gate appears | Release authority dialog opens; canceling it submits no nuclear order |
| 3.5 | Choose the technical-investigation / restraint course of action | Third guided decision resolves and the crisis reaches an outcome |
| 3.6 | Skip or wait through mission loading screens | Loading brief text + optional diagram art; **Enter theater** is available after the short briefing |

**Fail fast if:** Turn resolve hangs >90s with no error panel, choices stay disabled after resolve, the guided counter skips a decision, or the turn counter does not advance.

---

## 4. Verify visualization layers

| Layer | Pass criteria |
|-------|---------------|
| **Map** | Tactical map flies to Punjab/LoC region; highlight markers appear with labels |
| **Escalation** | Escalation meter shows the current authored rung; threshold crossings pause for **Acknowledge & continue** |
| **Domain panels** | Contextual panels mount when in `active_domains` (e.g. air, cyber, nuclear at high escalation) |
| **Force readout** | Readiness bars and loss strings update per turn |
| **Images (async)** | `SceneImagery` slots show skeleton → image or placeholder; never block turn advance |
| **Ops log** | `/settings/operations-log` records `PLAY_START_CLICK` and wargame actions |

---

## 5. Complete the war → AAR

| Step | Action | Pass criteria |
|------|--------|---------------|
| 5.1 | Complete all three guided decisions | Outcome card + full **After-action report** renders; progress remains at **decision 3 of 3** |
| 5.2 | Review AAR sections | Final score, four-turn timeline, force comparison, escalation trajectory, and decisive factors |
| 5.3 | Check the hidden objective | The canonical restraint path reveals **De-escalate below level 5 without nuclear release** and marks it achieved |
| 5.4 | Complete **Tutorial Learning Check** | Select the verification answer; the feedback and **Key Takeaway** appear. **Skip reflection** is allowed. |
| 5.5 | **Cinematic recap (opt-in)** | Recap panel shows cost estimate; opt-in queues background job (mock OK in dev) |
| 5.6 | Click **Start new war** or **Return to hub** | Returns to `/play` hub cleanly |

---

## 6. My Wars — replay & share

| Step | Action | Pass criteria |
|------|--------|---------------|
| 6.1 | Open **My Wars** (`/my-wars`) | Completed session listed with title, side, turn count, status |
| 6.2 | Click **Replay** | `/my-wars/replay/{sessionId}` — timeline scrubber steps through turns |
| 6.3 | Click **Share replay** | Share token created; link copied (`/shared/wargame/{token}`) |
| 6.4 | Open share link in incognito / logged-out window | Read-only war view loads (no auth required) |
| 6.5 | (Optional) **Branch from here** on an earlier turn | New branch session appears in tree; resume via `/play?session={id}` |

---

## 7. Settings — simulation tabs

| Step | Action | Pass criteria |
|------|--------|---------------|
| 7.1 | Open **Settings** (`/settings`) | Engine summary card shows provider, model, key status |
| 7.2 | Open **Simulation Engine** (`/settings/simulation`) | Three tabs visible: Simulation, Image generation, Video generation |
| 7.3 | **Simulation tab** | LLM provider reachable dot; test/scan controls respond |
| 7.4 | **Image tab** | Provider selector + key status (mock provider OK without key) |
| 7.5 | **Video tab** | Provider selector + key status for recap reels |
| 7.6 | Switch tabs via `?tab=image` / `?tab=video` | Tab state updates in URL |

---

## Pass / fail summary

| # | Section | Result |
|---|---------|--------|
| 0 | Automated pre-check | ☐ PASS ☐ FAIL |
| 1 | Auth / guest | ☐ PASS ☐ FAIL |
| 2 | Start war | ☐ PASS ☐ FAIL |
| 3 | Three-turn tutorial | ☐ PASS ☐ FAIL |
| 4 | Visualization | ☐ PASS ☐ FAIL |
| 5 | AAR + learning check | ☐ PASS ☐ FAIL |
| 6 | My Wars + share | ☐ PASS ☐ FAIL |
| 7 | Settings tabs | ☐ PASS ☐ FAIL |

**Overall:** ☐ **SMOKE PASSED** ☐ **SMOKE FAILED**

---

## Troubleshooting

| Symptom | Check |
|---------|-------|
| Pre-check fails on health | `docker compose ps`; backend logs; `curl localhost:8000/api/health` |
| Guest button missing | Production build — use register/login instead |
| Start war blocked | `/settings/simulation` — set provider (Composer needs no key) |
| Turn resolve errors | Operations log; backend logs; LLM key/quota |
| Learning check unavailable | Use **Retry learning check**; if it still fails, capture the response status and backend logs |
| No images | Expected with mock image provider; verify placeholders, not blocking |
| Share 404 | Session must be owned by current user; replay page creates token on demand |

---

## Related docs

- [`WARGAME_MASTER_PLAN.md`](./WARGAME_MASTER_PLAN.md) — phase plan & first milestone definition
- [`LLM_SETUP.md`](./LLM_SETUP.md) — provider configuration
- [`IMAGE_SETUP.md`](./IMAGE_SETUP.md) — per-turn art providers
- [`VIDEO_SETUP.md`](./VIDEO_SETUP.md) — cinematic recap providers
