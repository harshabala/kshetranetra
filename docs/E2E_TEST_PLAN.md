# KshetraNetra Playwright E2E Test Plan

This document outlines the core user journeys that should be covered by Playwright end-to-end tests to ensure no regressions occur across the full stack.

## Running tests

```bash
cd frontend
npm install
# Required once per machine (and again after Playwright version changes):
npx playwright install chromium
npm run test:e2e          # starts next dev via playwright.config.ts if not running
npm run test:e2e:ui       # interactive UI mode
```

Playwright does not download browser binaries during `npm install`. If a local
run reports that Chromium is missing, run `npx playwright install chromium`
from `frontend/` before rerunning the suite.

Useful overrides (all optional):

| Variable | Effect |
|----------|--------|
| `PLAYWRIGHT_PORT` | Port for the dev server Playwright starts (default 3000). Start `npx next start -p <port>` yourself after `npm run build` for faster, steadier runs; Playwright reuses it. |
| `PLAYWRIGHT_CHROMIUM_PATH` | Use an already-installed Chromium instead of downloading the build this Playwright version expects. Point it at a full Chromium/Chrome binary: `chrome-headless-shell` renders the nuclear escalation overlay too slowly for the curated spec. |
| `E2E_LIVE_STACK=1` + `E2E_EMAIL` / `E2E_PASSWORD` | Enables `golden-path.spec.ts`, which needs a running backend, database and LLM provider. Skipped otherwise. |

Specs: `smoke.spec.ts` and `auth.spec.ts` (public pages), `curated-india-china.spec.ts`
(full deterministic game with every `/api` call mocked; fails on any unexpected call),
`golden-path.spec.ts` (live stack, opt-in). `e2e/` is typechecked by `npm run typecheck`.
Full journeys below are the expansion backlog.

## 1. Authentication & Onboarding
*   **Spec 1: First-time boot flow:** 
    *   Load landing page without localStorage.
    *   Assert the onboarding glitch overlay renders.
    *   Click through the 4-step wizard.
    *   Assert the overlay dismisses and `hasSeenOnboarding: true` is stored.
*   **Spec 2: Reset Onboarding:**
    *   Navigate to `/settings`.
    *   Click "Reset Onboarding".
    *   Assert local storage is cleared and page reloads to show the overlay again.

## 2. Scenario Lifecycle (CRUD)
*   **Spec 3: Create from Global Action:** 
    *   Open `CommandPalette` (Ctrl+K).
    *   Type "New Scenario" and press Enter.
    *   Fill out the quick-create form (Title, Region, Belligerents).
    *   Assert redirect to `/scenario/[uuid]`.
*   **Spec 4: Delete Scenario:**
    *   Navigate to Scenario Library.
    *   Click trash icon on a scenario card.
    *   Confirm modal.
    *   Assert the card is removed from the DOM and a toast success message is shown.

## 3. Simulation & Playback
*   **Spec 5: Run Engine and Scrub Timeline:**
    *   Open an existing scenario.
    *   Set Operator Tempo to "Aggressive".
    *   Click "Start Simulation".
    *   Wait for the "Simulation Completed" overlay.
    *   Click and drag the timeline scrubber.
    *   Assert that the `EventFeed` and `TacticalMap` markers update to match the scrubber timestamp.

## 4. Tactical Map & Collaborative Tools
*   **Spec 6: Add Map Annotation:**
    *   Open a scenario workspace.
    *   Click the "Add Pin" tool.
    *   Click coordinates on the Leaflet map.
    *   Fill out the modal (Title: "Enemy SAM site", Type: "Hostile").
    *   Assert the marker renders with a red hostile icon.
*   **Spec 7: Draw Polygon:**
    *   Click "Draw" mode toolbar.
    *   Select Polygon.
    *   Click 3 points on the map.
    *   Assert the polygon layer is filled with the selected color and saved to the backend.

## 5. Analytics & Comparison
*   **Spec 8: Render Global Analytics:**
    *   Navigate to `/analytics`.
    *   Assert the presence of the Recharts components (Event Distribution Bar Chart, Status Donut).
*   **Spec 9: Side-by-Side Comparison:**
    *   Navigate to `/library`.
    *   Select two checkboxes on different runs.
    *   Click "Compare Selected".
    *   Assert redirect to `/compare?run_a=...&run_b=...`.
    *   Assert the two-column diff layout renders correctly.

## 6. Arsenal Database
*   **Spec 10: Browse Inventory details:**
    *   Navigate to `/inventory`.
    *   Select "Turkey" from the sidebar.
    *   Click the "Air Force" tab.
    *   Expand the "Bayraktar TB2" card.
    *   Assert specs (range, payload) are visible.
