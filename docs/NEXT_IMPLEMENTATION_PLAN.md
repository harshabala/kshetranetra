# KshetraNetra — Next Implementation Plan

**Prepared:** 2026-06-06  
**For:** Coding agent execution  
**Branch:** Create `feature/phase-8-completion` off `main`  
**Baseline:** v3.5 — `main` at commit `ac40cf3`

This document is the authoritative task list for what remains. Every task includes acceptance criteria, exact file paths, and enough context to execute without reading prior conversation history. Execute tasks in priority order (P0 → P5). Commit after each numbered task using conventional commits.

---

## Quick Reference — What Exists

- **168 backend tests** (SQLite in-memory, `uv run pytest tests/ -q`, ~4s)
- **23 frontend unit tests** (`npm test -- --runInBand --forceExit`, ~2s)
- **130 frontend pages** (`frontend/src/app/`)
- **86 backend routers** (`backend/app/routers/`)
- Hero flow: War Room (`/war-room`) → `LiveSimulationWorkspace` → enrichment → tactical map → chat → fork/export
- Auth: JWT in `localStorage` key `kshetra_token`, all `/api/*` protected except `/api/auth/*`, `/api/health`, `/api/shared/{token}`
- Design system: dark HUD — `bg-[#0a0a0a]`, green `#00ff41`, amber `#ffbf00`, red `#ff0040`, cyan `#00e5ff`, monospace font

---

## P0 — Prove the Product

### Task P0-1: Alembic migration head reconciliation

**Why it blocks everything:** `docs/STATUS.md` notes "multiple Alembic heads and duplicate `users` table migrations" — `alembic upgrade head` fails on a fresh DB. This must be fixed before any P1 domain work or new migrations can land.

**Files to touch:**
- `backend/alembic/versions/` — inspect all `.py` files, identify heads
- `backend/alembic/env.py` — verify `target_metadata`

**Steps:**
1. Run `cd backend && uv run alembic heads` — list multiple heads.
2. For each duplicate `users` table migration (there will be two revisions creating the same table), identify which is the canonical one from the commit history.
3. Create a merge migration: `uv run alembic merge heads -m "merge_migration_heads"` — this produces a new revision with both old heads as `down_revision`.
4. Verify the full chain: `uv run alembic upgrade head --sql` should produce valid SQL without errors.
5. Run `uv run pytest tests/ -q` — all 168 tests must still pass.

**Acceptance:** `alembic heads` returns exactly **one** head. `alembic upgrade head` runs clean on a fresh SQLite test DB.

---

### Task P0-2: Docker smoke test execution documentation

**Why:** `scripts/docker-smoke.sh` exists but is gated on Docker Desktop. This task documents the manual verification steps so the product can be proven without CI.

**Files to touch:**
- `docs/HANDOFF.md` — add "Manual E2E Verification" section

**Steps:**
Add a new section to `docs/HANDOFF.md` after "Verification":

```markdown
## Manual E2E Verification (no Docker required)

1. Start Postgres locally: `brew services start postgresql@16` or use Compose DB-only:
   ```bash
   docker compose up db -d
   ```
2. Set env: `export JWT_SECRET=... DB_USER=... DB_PASSWORD=... LLM_API_KEY=...`
3. Backend: `cd backend && uv run uvicorn app.main:app --reload --port 8000`
4. Frontend: `cd frontend && npm run dev`
5. Open http://localhost:3000 → register → log in → War Room → type scenario → verify streaming events appear on tactical map.
6. Check http://localhost:8000/docs for Swagger UI.
```

**Acceptance:** Section added. No functional code change needed.

---

### Task P0-3: Playwright E2E — authenticated smoke spec

**Why:** Existing `frontend/e2e/smoke.spec.ts` only checks public pages. Add an auth smoke test that registers a user and hits `/war-room`.

**Files to touch:**
- `frontend/e2e/smoke.spec.ts` — extend with auth flow
- `frontend/e2e/auth.spec.ts` — new file

**Steps:**
Create `frontend/e2e/auth.spec.ts`:

```typescript
import { test, expect } from '@playwright/test';

test.describe('Auth flow', () => {
  test('register page renders correctly', async ({ page }) => {
    await page.goto('/register');
    await expect(page.getByRole('heading', { name: /register/i })).toBeVisible();
    await expect(page.getByPlaceholder(/email/i)).toBeVisible();
    await expect(page.getByPlaceholder(/password/i)).toBeVisible();
  });

  test('login page renders correctly', async ({ page }) => {
    await page.goto('/login');
    await expect(page.getByRole('heading', { name: /login/i })).toBeVisible();
  });

  test('war-room redirects to login when unauthenticated', async ({ page }) => {
    await page.goto('/war-room');
    // Should show auth gate or redirect
    const url = page.url();
    const isLoginPage = url.includes('/login');
    const hasAuthGate = await page.locator('[data-testid="auth-gate"], text=/sign in/i, text=/login/i').count() > 0;
    expect(isLoginPage || hasAuthGate).toBe(true);
  });
});
```

Extend `frontend/e2e/smoke.spec.ts` to add:
```typescript
test('analytics page loads', async ({ page }) => {
  await page.goto('/analytics');
  await expect(page).not.toHaveURL(/error/);
});
```

**Acceptance:** `npx playwright test --project=chromium` runs without TypeScript errors. The 3 new auth tests pass against `next dev`.

---

## P1 — Data & Trust

### Task P1-1: Phase 4 tail — CRUD endpoints for bases, exercises, treaties

**Why:** Currently `MilitaryBase`, `MilitaryExercise`, and `Treaty` models exist and are seeded but have no POST/PUT/DELETE endpoints. Admin users can't edit them through the API.

**Files to touch:**
- `backend/app/routers/bases_global.py` — add admin CRUD
- `backend/app/routers/exercises.py` — add admin CRUD
- `backend/app/routers/treaties.py` — add admin CRUD
- `backend/tests/test_domain_phase4.py` — add CRUD tests for each

**Pattern to follow** (matches existing `sanctions` admin CRUD):

For each router, add after the existing GET endpoints:

```python
from backend.app.dependencies.auth import get_admin_user

@router.post("/", dependencies=[Depends(get_admin_user)])
async def create_base(payload: MilitaryBaseCreate, db: Session = Depends(get_db)):
    obj = MilitaryBase(**payload.model_dump())
    db.add(obj)
    db.commit()
    db.refresh(obj)
    return obj

@router.put("/{id}", dependencies=[Depends(get_admin_user)])
async def update_base(id: str, payload: MilitaryBaseUpdate, db: Session = Depends(get_db)):
    obj = db.query(MilitaryBase).filter(MilitaryBase.id == id).first()
    if not obj:
        raise HTTPException(status_code=404)
    for k, v in payload.model_dump(exclude_unset=True).items():
        setattr(obj, k, v)
    db.commit()
    db.refresh(obj)
    return obj

@router.delete("/{id}", dependencies=[Depends(get_admin_user)])
async def delete_base(id: str, db: Session = Depends(get_db)):
    obj = db.query(MilitaryBase).filter(MilitaryBase.id == id).first()
    if not obj:
        raise HTTPException(status_code=404)
    db.delete(obj)
    db.commit()
    return {"deleted": id}
```

Add Pydantic v2 `Create` and `Update` schemas in each router file (or in `backend/app/schemas/` if a schemas directory exists — check first).

**Acceptance:** 6 new tests pass (2 per router: create + delete). `uv run pytest tests/test_domain_phase4.py -v` green.

---

### Task P1-2: Admin reseed endpoint

**Why:** Ops needs a way to reload domain seed data after a schema change or bad data import without restarting the container.

**Files to touch:**
- `backend/app/routers/admin.py` — add `POST /api/admin/reseed-domains`
- `backend/tests/test_admin.py` — add test

**Implementation:**

```python
@router.post("/reseed-domains", dependencies=[Depends(get_admin_user)])
async def reseed_domains(db: Session = Depends(get_db)):
    from app.seed.seed_loader import (
        seed_nuclear, seed_sanctions, seed_global_bases,
        seed_exercises, seed_treaties, seed_force_profiles
    )
    results = {}
    for name, fn in [
        ("nuclear", seed_nuclear),
        ("sanctions", seed_sanctions),
        ("global_bases", seed_global_bases),
        ("exercises", seed_exercises),
        ("treaties", seed_treaties),
        ("force_profiles", seed_force_profiles),
    ]:
        try:
            fn(db)
            results[name] = "ok"
        except Exception as e:
            results[name] = str(e)
    return {"reseeded": results}
```

**Acceptance:** `POST /api/admin/reseed-domains` with admin JWT returns 200 with results dict. 1 new test passes.

---

### Task P1-3: Weapons CRUD + DB model migration

**Why:** The arsenal inventory page (`/inventory`) serves equipment data from `backend/app/seed/equipment_specs.py` (a Python dict). This should be a DB-backed table so admins can add/edit equipment records without redeploying.

**Files to create/touch:**
- `backend/app/models/equipment.py` — new SQLAlchemy model
- `backend/alembic/versions/20260606_0001_equipment_table.py` — new Alembic migration
- `backend/app/routers/inventory.py` — update to query DB with seed fallback (matches nuclear pattern from `docs/superpowers/plans/2026-06-05-phase-4-domains.md`)
- `backend/app/seed/seed_loader.py` — add `seed_equipment()` function
- `backend/tests/test_inventory.py` — new test file

**Model (`backend/app/models/equipment.py`):**

```python
import uuid
from sqlalchemy import Column, String, Integer, Text, JSON
from sqlalchemy.dialects.postgresql import UUID
from app.database import Base
from app.models.mixins import SQLiteUUID

class Equipment(Base):
    __tablename__ = "equipment"
    id = Column(SQLiteUUID, primary_key=True, default=uuid.uuid4)
    country_iso = Column(String(3), nullable=False, index=True)
    branch = Column(String(20), nullable=False)  # army/navy/air/space/cyber
    category = Column(String(50), nullable=False)
    name = Column(String(200), nullable=False)
    quantity = Column(Integer)
    specs = Column(JSON)  # free-form spec dict
    status = Column(String(20), default="active")
```

**Migration:** Generate with `uv run alembic revision --autogenerate -m "equipment_table"` then review and clean up.

**Seed loader (`seed_equipment`):** Import from `backend/app/seed/equipment_specs.py`, flatten by country+branch, upsert into `Equipment` table (skip if row with same `country_iso+name` exists).

**Router update pattern** (matches nuclear router in `backend/app/routers/nuclear.py`):
- `GET /api/inventory` — query `Equipment` table; if empty, fall back to `equipment_specs.py` dict; return grouped by country
- `GET /api/inventory/{iso}` — query by `country_iso`
- `POST /api/inventory` (admin only) — create
- `PUT /api/inventory/{id}` (admin only) — update
- `DELETE /api/inventory/{id}` (admin only) — delete

**Tests (minimum 4):**
1. Empty DB → returns seed fallback data for known ISO (e.g., "IND")
2. Seeded DB → returns DB rows
3. Admin can POST new equipment item
4. Admin can DELETE equipment item

**Acceptance:** `uv run pytest tests/test_inventory.py -v` — 4 tests green. `alembic upgrade head` works.

---

### Task P1-4: Admin UI — domain data editor page

**Why:** Admins need a browser UI to edit nuclear arsenals, sanctions records, and military bases without using curl.

**Files to create/touch:**
- `frontend/src/app/admin/page.tsx` — new admin hub page (if it doesn't exist; check first)
- `frontend/src/app/admin/domains/page.tsx` — new domain editor page
- `frontend/src/components/DomainEditor.tsx` — new reusable table+form component

**`DomainEditor.tsx` spec:**
- Props: `domain: string`, `apiPath: string`, `columns: {key: string, label: string, editable: boolean}[]`
- Renders a HUD-styled table (matches existing dark HUD aesthetic — bg `#0a0a0a`, green `#00ff41` headers)
- Each row has Edit and Delete buttons (admin-only, requires `kshetra_token`)
- "Add New" button opens an inline form row
- Uses `authFetchApi` from `frontend/src/lib/auth.ts` for all mutations
- Shows toast on success/error via `useToasts` hook from `frontend/src/hooks/useToasts.tsx`

**`/admin/domains` page spec:**
- Tabs: Nuclear | Sanctions | Bases | Exercises | Treaties
- Each tab renders `<DomainEditor>` configured for that domain
- Protected: redirect to `/login` if no token (use `useAuth` hook)

**Acceptance:** Page renders without TypeScript errors (`npm run typecheck` passes). Admin can create and delete a sanction record in the browser.

---

### Task P1-5: `POST /api/admin/reseed-domains` frontend button

**Why:** Wire the reseed endpoint to the `/system/health` page so ops staff can trigger it from the browser.

**Files to touch:**
- `frontend/src/app/system/health/page.tsx` — add "Reseed Domain Data" button in admin section

**Implementation:**
- Add button next to existing health checks
- On click: call `authFetchApi('/api/admin/reseed-domains', { method: 'POST' })`
- Show result toast: "Reseeded: nuclear ✓, sanctions ✓, ..."
- Button only visible if `user?.role === 'admin'`

**Acceptance:** Button appears for admin users on `/system/health`. Triggers reseed and shows result toast. TypeScript clean.

---

## P2 — Simulation Depth

### Task P2-1: Lanchester's attrition math plug-in

**Why:** Current simulation is purely LLM-narrative. Adding a deterministic math layer for force attrition makes simulation results more grounded and reproducible. The design spec (`docs/superpowers/specs/2026-03-22-kshetranetra-design.md`) explicitly called this out.

**Files to create/touch:**
- `backend/app/services/math_models.py` — new file
- `backend/app/services/simulation_runner.py` — integrate attrition step
- `backend/tests/test_math_models.py` — new test file

**`math_models.py` spec:**

```python
"""
Plug-in math models for simulation hardening.
All functions are pure — no DB access, no side effects.
"""
from dataclasses import dataclass
from typing import Optional
import math

@dataclass
class ForceState:
    name: str
    strength: float  # current combat effective strength (0.0–1.0 normalized)
    attrition_coeff: float  # Lanchester coefficient (0.0–1.0)

def lanchester_square_law(
    attacker: ForceState,
    defender: ForceState,
    time_steps: int = 1
) -> tuple[ForceState, ForceState]:
    """
    Lanchester's Square Law attrition over `time_steps` simulation ticks.
    dA/dt = -b * D,  dD/dt = -a * A
    Returns updated ForceState objects.
    """
    a_str = attacker.strength
    d_str = defender.strength
    for _ in range(time_steps):
        delta_a = defender.attrition_coeff * d_str
        delta_d = attacker.attrition_coeff * a_str
        a_str = max(0.0, a_str - delta_a)
        d_str = max(0.0, d_str - delta_d)
    return (
        ForceState(attacker.name, a_str, attacker.attrition_coeff),
        ForceState(defender.name, d_str, defender.attrition_coeff),
    )

def supply_consumption_rate(
    intensity: str,  # "low" | "medium" | "high"
    unit_count: int,
    days: int = 1
) -> float:
    """Returns estimated supply tons consumed."""
    rates = {"low": 5.0, "medium": 12.0, "high": 25.0}
    return rates.get(intensity, 12.0) * unit_count * days

def force_ratio(attacker_strength: float, defender_strength: float) -> float:
    """Returns attacker-to-defender force ratio. > 3.0 strongly favors attacker."""
    if defender_strength <= 0:
        return float('inf')
    return attacker_strength / defender_strength

def escalation_probability(
    current_intensity: str,
    force_ratio_val: float,
    nuclear_threshold: float = 0.1  # fraction of conventional force remaining
) -> float:
    """
    Heuristic escalation probability (0.0–1.0).
    Higher when force ratio is extreme or nuclear threshold is breached.
    """
    base = {"low": 0.05, "medium": 0.15, "high": 0.35}.get(current_intensity, 0.15)
    ratio_factor = min(1.0, abs(math.log(force_ratio_val + 0.001)) / 3.0) if force_ratio_val > 0 else 0.5
    return min(1.0, base + ratio_factor * 0.3)
```

**Integration into `simulation_runner.py`:**
- After each LLM-generated simulation event, extract attacker/defender strength from event metadata.
- Call `lanchester_square_law()` to compute attrition.
- Append `attrition_result` field to the event's `metadata` dict before persisting.
- This is additive — does not change LLM call flow.

**Tests (minimum 5):**
1. `lanchester_square_law` — equal forces, 1 step: both sides take symmetric damage
2. `lanchester_square_law` — overwhelmingly superior attacker: defender reaches 0 first
3. `supply_consumption_rate` — high intensity, 100 units, 3 days: returns expected value
4. `force_ratio` — defender 0: returns inf; normal case
5. `escalation_probability` — high intensity + extreme ratio: value > 0.35

**Acceptance:** `uv run pytest tests/test_math_models.py -v` — 5 tests pass. No existing tests broken.

---

### Task P2-2: Batch simulation runs (Monte Carlo)

**Why:** Defense analysts want to run the same scenario N times with random seeds to see probability distributions of outcomes.

**Files to create/touch:**
- `backend/app/routers/batch_runs.py` — new router
- `backend/app/models/batch_run.py` — new SQLAlchemy model
- `backend/app/main.py` — register new router
- `backend/alembic/versions/20260606_0002_batch_runs.py` — new migration
- `backend/tests/test_batch_runs.py` — new tests
- `frontend/src/app/scenarios/[id]/batch/page.tsx` — new frontend page

**`BatchRun` model:**

```python
class BatchRun(Base):
    __tablename__ = "batch_runs"
    id = Column(SQLiteUUID, primary_key=True, default=uuid.uuid4)
    scenario_id = Column(SQLiteUUID, ForeignKey("scenarios.id"), nullable=False)
    user_id = Column(SQLiteUUID, ForeignKey("users.id"), nullable=False)
    run_count = Column(Integer, nullable=False, default=5)
    status = Column(String(20), default="pending")  # pending/running/complete/failed
    child_run_ids = Column(JSON, default=list)  # list of SimulationRun UUIDs
    summary = Column(JSON)  # aggregated outcome stats
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    completed_at = Column(DateTime(timezone=True), nullable=True)
```

**Endpoints (`batch_runs.py`):**

```
POST /api/batch-runs          → create batch run (triggers N sequential simulation runs)
GET  /api/batch-runs/{id}     → get batch run status + summary
GET  /api/batch-runs          → list user's batch runs
```

**Batch execution logic (keep it simple for now — synchronous, cap N ≤ 10):**
- On `POST`, create `BatchRun` record, then call the simulation runner N times (reusing same world state, different random seed in LLM system prompt)
- Aggregate: count `completed` vs `failed` runs; extract outcome labels from each run's final event; build frequency distribution
- Store summary JSON: `{ "runs": N, "completed": K, "outcomes": {"attacker_wins": n, "defender_wins": n, "stalemate": n}, "avg_events": X }`

**Frontend (`/scenarios/[id]/batch`):**
- Simple form: "Run Count" (2–10), "Batch Simulate" button
- Progress: shows each sub-run completing
- Results: outcome distribution donut chart (reuse `recharts` if already a dependency; otherwise simple text)

**Tests (minimum 3):**
1. `POST /api/batch-runs` with `run_count=2` → returns 200 with batch run id
2. `GET /api/batch-runs/{id}` → returns status and child run ids
3. Non-owner cannot GET batch run

**Acceptance:** 3 tests pass. `alembic upgrade head` works. Frontend page renders without TypeScript errors.

---

## P3 — Real-Time Platform

### Task P3-1: Global alert WebSocket

**Why:** The platform currently only has scenario-level WebSockets (`/ws/simulation/{id}`, `/ws/annotations/{id}`). A global broadcast channel allows the server to push high-severity alerts to all connected clients (e.g., "New escalation in Taiwan Strait simulation").

**Files to create/touch:**
- `backend/app/services/alert_broadcaster.py` — new service
- `backend/app/routers/alerts_ws.py` — new WebSocket router
- `backend/app/main.py` — register WebSocket route
- `frontend/src/hooks/useGlobalAlerts.tsx` — new React hook
- `frontend/src/components/GlobalAlertBanner.tsx` — new component
- `frontend/src/app/layout.tsx` — mount `GlobalAlertBanner`

**`alert_broadcaster.py`:**

```python
from typing import Set
from fastapi import WebSocket
import asyncio
import json

class AlertBroadcaster:
    def __init__(self):
        self._connections: Set[WebSocket] = set()
        self._lock = asyncio.Lock()

    async def connect(self, ws: WebSocket):
        await ws.accept()
        async with self._lock:
            self._connections.add(ws)

    async def disconnect(self, ws: WebSocket):
        async with self._lock:
            self._connections.discard(ws)

    async def broadcast(self, message: dict):
        async with self._lock:
            dead = set()
            for ws in self._connections:
                try:
                    await ws.send_text(json.dumps(message))
                except Exception:
                    dead.add(ws)
            self._connections -= dead

alert_broadcaster = AlertBroadcaster()
```

**`alerts_ws.py` WebSocket route:**
```python
@router.websocket("/ws/alerts")
async def alerts_ws(websocket: WebSocket):
    # No auth required — read-only broadcast
    await alert_broadcaster.connect(websocket)
    try:
        while True:
            await websocket.receive_text()  # keep alive, ignore client messages
    except Exception:
        await alert_broadcaster.disconnect(websocket)
```

**Integrate broadcast into simulation runner:** When simulation completes, call:
```python
await alert_broadcaster.broadcast({
    "type": "simulation_complete",
    "scenario": scenario_name,
    "outcome": final_outcome,
    "severity": "info"
})
```

**Frontend `useGlobalAlerts` hook:**
```typescript
// Connects to /ws/alerts, exposes alerts array and latest alert
export function useGlobalAlerts() {
  const [alerts, setAlerts] = useState<Alert[]>([]);
  useEffect(() => {
    const ws = new WebSocket(getWebSocketUrl('/ws/alerts'));
    ws.onmessage = (e) => {
      const alert = JSON.parse(e.data);
      setAlerts(prev => [alert, ...prev].slice(0, 50)); // keep last 50
    };
    return () => ws.close();
  }, []);
  return alerts;
}
```

**`GlobalAlertBanner` component:**
- Fixed top bar (z-50), slides down when a new alert arrives, auto-dismisses after 5s
- Severity colors: info=cyan, warning=amber, critical=red (matches HUD design tokens)
- Dismissable with × button

**Acceptance:** WebSocket accepts connections at `/ws/alerts`. Simulation completion triggers a broadcast visible in browser console. Component renders without TypeScript errors.

---

### Task P3-2: Live dashboard counters

**Why:** The analytics and landing pages should show live-updating numbers (active simulations, total runs, connected users) to make the platform feel alive.

**Files to touch:**
- `backend/app/routers/analytics.py` — add `GET /api/analytics/live` endpoint
- `backend/app/routers/alerts_ws.py` — broadcast counter updates periodically
- `frontend/src/components/LiveCounters.tsx` — new component
- `frontend/src/app/analytics/page.tsx` — mount `LiveCounters`
- `frontend/src/app/page.tsx` (landing) — mount `LiveCounters`

**`GET /api/analytics/live` (unauthenticated):**
```python
@router.get("/live")
async def live_stats(db: Session = Depends(get_db)):
    return {
        "active_simulations": db.query(SimulationRun).filter(SimulationRun.status == "running").count(),
        "total_simulations": db.query(SimulationRun).count(),
        "total_scenarios": db.query(Scenario).count(),
        "registered_users": db.query(User).count(),
    }
```

**`LiveCounters` component:**
- Polls `/api/analytics/live` every 10 seconds via `setInterval`
- Displays 4 stat cards with animated number transitions (CSS transition on value change)
- Uses `StatCard` component (already exists at `frontend/src/components/StatCard.tsx`)

**Acceptance:** Counters update every 10s. No TypeScript errors.

---

### Task P3-3: Browser push notifications

**Why:** Analysts running long simulations want to be notified when they complete, even if they've switched tabs.

**Files to create/touch:**
- `frontend/src/services/pushNotifications.ts` — new service
- `frontend/src/hooks/usePushNotifications.tsx` — new hook
- `frontend/src/app/settings/notifications/page.tsx` — new page
- `frontend/src/components/GlobalSidebar.tsx` — add Notifications link in settings section

**`pushNotifications.ts`:**

```typescript
export async function requestNotificationPermission(): Promise<boolean> {
  if (!('Notification' in window)) return false;
  const permission = await Notification.requestPermission();
  return permission === 'granted';
}

export function sendNotification(title: string, body: string, icon = '/favicon.ico') {
  if (Notification.permission === 'granted') {
    new Notification(title, { body, icon });
  }
}
```

**`usePushNotifications` hook:**
- Exposes `{ isGranted, request, notify }`
- Calls `sendNotification` when `useGlobalAlerts` delivers a `simulation_complete` alert with `severity: 'info'`

**`/settings/notifications` page:**
- Toggle: "Enable desktop notifications" → calls `requestNotificationPermission()`
- Status display: "Granted / Denied / Not supported"
- Test button: "Send test notification"
- Uses HUD dark aesthetic

**Acceptance:** Notification permission request works in Chromium. Notification appears when simulation completes. TypeScript clean.

---

### Task P3-4: Live map — real-time force movement animation

**Why:** The tactical map currently renders static layers from the DB. When a simulation is running, force positions should animate between steps.

**Files to touch:**
- `frontend/src/components/TacticalMap.tsx` — add `liveMode` prop and animation layer
- `frontend/src/hooks/useSimulationStream.tsx` — extend to buffer force position updates

**Spec:**
- Add `liveMode?: boolean` prop to `TacticalMap`
- When `liveMode=true`, subscribe to `/ws/simulation/{runId}` events (already wired in `LiveSimulationWorkspace`)
- On each `simulation_event` message with `type: 'movement'`, extract `from_location` and `to_location` from event metadata
- Use Leaflet's `L.Polyline` with a CSS animation (dashOffset animation) to show a moving arrow from origin to destination
- Arrow disappears after 3 seconds (cleanup timeout)
- No new npm dependencies — use vanilla Leaflet APIs

**Acceptance:** When a simulation runs, force movement events show animated arrows on the tactical map. No TypeScript errors.

---

## P4 — Engineering Maturity

### Task P4-1: HttpOnly cookie auth (replace localStorage)

**Why:** `docs/STATUS.md` explicitly calls out `localStorage` token storage as an XSS risk. HttpOnly cookies are the secure alternative.

**Files to touch:**
- `backend/app/routers/auth.py` — set cookie on login, clear on logout
- `backend/app/dependencies/auth.py` — read JWT from cookie OR Bearer header (backward compat)
- `backend/app/main.py` — add `SessionMiddleware` or `CookieParameters`
- `frontend/src/lib/auth.ts` — update `fetchApi` to use `credentials: 'include'`; remove Bearer header injection
- `frontend/src/lib/api.ts` — update `fetchApi` options
- `frontend/src/app/login/page.tsx` — remove token storage from `localStorage` post-login
- `frontend/src/app/register/page.tsx` — same
- `backend/tests/conftest.py` — update `auth_headers` fixture to use cookie or Bearer (keep both working)

**Backend changes:**

In `auth.py` login handler:
```python
response = JSONResponse({"message": "logged in", "user": {...}})
response.set_cookie(
    key="kshetra_token",
    value=access_token,
    httponly=True,
    secure=os.getenv("ENVIRONMENT") == "production",
    samesite="lax",
    max_age=86400 * 7,  # 7 days
    path="/"
)
return response
```

In `auth.py` logout handler:
```python
response = JSONResponse({"message": "logged out"})
response.delete_cookie("kshetra_token", path="/")
return response
```

In `dependencies/auth.py` — `get_current_user`:
```python
async def get_current_user(
    request: Request,
    authorization: Optional[str] = Header(None),
    db: Session = Depends(get_db)
):
    # Try cookie first, then Bearer header (backward compat for mobile/API clients)
    token = request.cookies.get("kshetra_token")
    if not token and authorization and authorization.startswith("Bearer "):
        token = authorization.split(" ")[1]
    if not token:
        raise HTTPException(status_code=401, detail="Not authenticated")
    # ... existing JWT decode logic
```

**Frontend changes:**

In `auth.ts`, update `fetchApi`:
```typescript
export async function fetchApi(path: string, options: RequestInit = {}) {
  return fetch(`${API_BASE}${path}`, {
    ...options,
    credentials: 'include',  // send HttpOnly cookies automatically
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
  });
}
```

Remove `localStorage.getItem('kshetra_token')` from all auth flows. The cookie is sent automatically by the browser.

**Keep `localStorage` as fallback:** On login success, if the server response still includes `token` in the JSON body (for API client compatibility), store it in `localStorage`. Frontend code reads cookie-based auth via `credentials: 'include'` — the `localStorage` fallback is only for programmatic API clients.

**Migration note:** Update `docs/STATUS.md` Known Issues to mark XSS risk as "mitigated."

**Tests:** Update `backend/tests/conftest.py` `auth_headers` to use `{"Cookie": f"kshetra_token={token}"}` in addition to Bearer. Run full test suite — all 168 must pass.

**Acceptance:** Login sets HttpOnly cookie. All existing API calls work with cookie (no localStorage needed). Test suite green. `npm run typecheck` passes.

---

### Task P4-2: Bulk scenario admin UI

**Why:** `docs/STATUS.md` lists "Scenario deletion is exposed in both the scenario workspace and library; there is no bulk-admin cleanup UI yet."

**Files to touch:**
- `frontend/src/app/admin/page.tsx` — add scenario management section (or create if not exists)
- `frontend/src/components/BulkScenarioManager.tsx` — new component

**`BulkScenarioManager` spec:**
- Table with checkbox per row, "Select All" header checkbox
- Columns: Scenario Name | Owner | Created | Status | Actions
- Bulk actions bar (appears when ≥1 selected): "Delete Selected" (admin) | "Export Selected CSV"
- Delete confirmation modal (reuses `ScenarioDeleteDialog` pattern from `frontend/src/components/ScenarioDeleteDialog.tsx`)
- Pagination: 20 per page
- Admin only — redirects to `/login` if not admin

**Backend prerequisite:** `GET /api/admin/scenarios` that returns all scenarios (not tenant-filtered). This already exists implicitly — admin users see all scenarios via the existing `GET /api/scenarios` filter (`admins see all`). No new backend endpoint needed, just use existing with admin auth.

**Acceptance:** Admin can select 3 scenarios and delete them in one action. TypeScript clean.

---

### Task P4-3: Frontend test coverage expansion

**Why:** Coverage is currently at 23 unit tests. Phase 6 plan calls for page-level integration tests and 60%+ coverage threshold.

**Files to create:**
- `frontend/src/app/login/__tests__/login.test.tsx`
- `frontend/src/app/analytics/__tests__/analytics.test.tsx`
- `frontend/src/components/__tests__/LiveCounters.test.tsx`
- `frontend/src/components/__tests__/GlobalAlertBanner.test.tsx`
- `frontend/jest.config.js` — update `coverageThreshold` to `{ global: { lines: 60 } }`

**Login page test:**
```typescript
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import LoginPage from '../page';

describe('Login page', () => {
  it('renders email and password fields', () => {
    render(<LoginPage />);
    expect(screen.getByLabelText(/email/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/password/i)).toBeInTheDocument();
  });

  it('shows error on empty submit', async () => {
    render(<LoginPage />);
    fireEvent.click(screen.getByRole('button', { name: /login/i }));
    await waitFor(() => {
      expect(screen.getByText(/required|email/i)).toBeInTheDocument();
    });
  });
});
```

**Analytics page test:**
```typescript
// Mock useApiData to return dummy stats
jest.mock('@/hooks/useApiData', () => ({
  useApiData: () => ({
    data: { total_simulations: 42, total_scenarios: 10 },
    loading: false,
    error: null
  })
}));
```

**`LiveCounters` component test:**
```typescript
// Mock fetch to return live stats
global.fetch = jest.fn().mockResolvedValue({
  ok: true,
  json: () => Promise.resolve({ active_simulations: 2, total_simulations: 100 })
});
```

**Coverage threshold:** In `jest.config.js`, add:
```js
coverageThreshold: {
  global: {
    lines: 60,
    functions: 50,
    branches: 40,
  }
}
```

**Acceptance:** `npm run test:coverage` passes threshold. Total test count ≥ 40 (from 23). No TypeScript errors.

---

### Task P4-4: Nginx TLS termination config

**Why:** Phase 7 tail item. Production deploy needs HTTPS.

**Files to create:**
- `nginx/nginx.conf` — new Nginx configuration
- `nginx/Dockerfile` — new Nginx image definition
- `docker-compose.prod.yml` — add `nginx` service

**`nginx/nginx.conf`:**

```nginx
events { worker_connections 1024; }

http {
  upstream frontend {
    server frontend:3000;
  }
  upstream backend {
    server backend:8000;
  }

  server {
    listen 80;
    server_name _;
    return 301 https://$host$request_uri;
  }

  server {
    listen 443 ssl;
    server_name _;

    ssl_certificate     /etc/nginx/ssl/cert.pem;
    ssl_certificate_key /etc/nginx/ssl/key.pem;
    ssl_protocols       TLSv1.2 TLSv1.3;
    ssl_ciphers         HIGH:!aNULL:!MD5;

    # Security headers (complement backend middleware)
    add_header X-Frame-Options DENY;
    add_header X-Content-Type-Options nosniff;
    add_header Strict-Transport-Security "max-age=31536000; includeSubDomains" always;

    location /api/ {
      proxy_pass http://backend;
      proxy_set_header Host $host;
      proxy_set_header X-Real-IP $remote_addr;
      proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
      proxy_set_header X-Forwarded-Proto $scheme;
    }

    location /ws/ {
      proxy_pass http://backend;
      proxy_http_version 1.1;
      proxy_set_header Upgrade $http_upgrade;
      proxy_set_header Connection "upgrade";
      proxy_set_header Host $host;
    }

    location / {
      proxy_pass http://frontend;
      proxy_set_header Host $host;
    }
  }
}
```

**`nginx/Dockerfile`:**
```dockerfile
FROM nginx:1.25-alpine
COPY nginx.conf /etc/nginx/nginx.conf
```

**`docker-compose.prod.yml` addition:**
```yaml
  nginx:
    build: ./nginx
    ports:
      - "80:80"
      - "443:443"
    volumes:
      - ./nginx/ssl:/etc/nginx/ssl:ro
    depends_on:
      - frontend
      - backend
```

**`docs/HANDOFF.md` addition:** Add TLS setup steps (generate self-signed cert for staging: `openssl req -x509 -newkey rsa:4096 -keyout nginx/ssl/key.pem -out nginx/ssl/cert.pem -days 365 -nodes -subj '/CN=localhost'`).

**Acceptance:** `docker compose -f docker-compose.prod.yml config` validates without errors. Nginx config is syntactically valid (`nginx -t`). `docs/HANDOFF.md` documents self-signed cert generation.

---

### Task P4-5: GitHub Actions — frontend integration tests in CI

**Why:** `.github/workflows/ci.yml` currently runs `npm run typecheck` and `npm test`. Add Playwright smoke on CI using a mocked backend.

**Files to touch:**
- `.github/workflows/ci.yml` — add Playwright job

**Add to `ci.yml`:**
```yaml
  e2e:
    runs-on: ubuntu-latest
    needs: [backend, frontend]
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: '20'
      - name: Install frontend deps
        working-directory: frontend
        run: npm ci
      - name: Install Playwright browsers
        working-directory: frontend
        run: npx playwright install --with-deps chromium
      - name: Run E2E smoke
        working-directory: frontend
        run: npx playwright test --project=chromium e2e/smoke.spec.ts
        env:
          NEXT_PUBLIC_API_URL: http://localhost:8000
```

Update `playwright.config.ts` to add a `webServer` that starts `next dev` for CI:
```typescript
webServer: {
  command: 'npm run dev',
  url: 'http://localhost:3000',
  reuseExistingServer: !process.env.CI,
  timeout: 120_000,
},
```

**Acceptance:** CI YAML is valid. `smoke.spec.ts` tests pass in CI against `next dev` without a real backend (static pages only).

---

## P5 — UX Polish

### Task P5-1: Unified design tokens across all ops pages

**Why:** `docs/IMPLEMENTATION_TRACKER.md` marks this as "Partial." Some pages use inline hex values instead of the design token system.

**Files to touch:**
- `frontend/src/lib/design-tokens.ts` — verify tokens cover all HUD colors
- Grep for pages using raw `#00ff41`, `#ffbf00`, `#ff0040`, `#00e5ff`, `#0a0a0a` as Tailwind arbitrary values

**Steps:**
1. Run: `grep -r '#00ff41\|#ffbf00\|#ff0040\|#00e5ff\|#0a0a0a' frontend/src/app/ --include="*.tsx" -l`
2. For each file found, replace inline hex values with design token class names from `design-tokens.ts`.
3. Verify `npm run typecheck` still passes.

**Token mapping:**
```typescript
// frontend/src/lib/design-tokens.ts (verify these exist, add if missing)
export const HUD = {
  bg: '#0a0a0a',
  green: '#00ff41',    // primary action, success
  amber: '#ffbf00',    // warning, intel
  red: '#ff0040',      // critical, threat
  cyan: '#00e5ff',     // info, live data
  dimGreen: '#004d18', // muted green background
  dimAmber: '#4d3800', // muted amber background
};
```

**Acceptance:** Grep returns ≤5 files with raw hex values (some are legitimate, e.g., in SVG fills). `npm run typecheck` passes.

---

### Task P5-2: Scenario workspace — keyboard shortcut help overlay expansion

**Why:** The existing `KeyboardShortcutsModal` in `frontend/src/components/` only shows a subset of shortcuts. Add War Room specific shortcuts.

**Files to touch:**
- `frontend/src/components/KeyboardShortcutsModal.tsx` — add War Room section
- `frontend/src/components/LiveSimulationWorkspace.tsx` — verify all documented shortcuts are wired

**Add to modal:**
```
WAR ROOM
⌘⏎     Launch simulation
Esc     Reset / cancel
⌘R      Reset workspace
⌘E      Export report
⌘F      Fork scenario
⌘K      Open command palette
```

**Acceptance:** Modal shows updated shortcuts. TypeScript clean.

---

### Task P5-3: Help page — 30+ row capability matrix

**Why:** `docs/superpowers/plans/2026-06-05-gap-closure.md` Task 6 specifies 25+ rows with `live | partial | static` markers. Current matrix may be incomplete.

**Files to touch:**
- `frontend/src/app/help/page.tsx` — expand `CAPABILITIES` array

**Spec for CAPABILITIES array additions (add any missing rows):**

| Feature | Category | Status |
|---------|----------|--------|
| War Room live simulation | SIMULATE | live |
| Scenario library | SIMULATE | live |
| Scenario forking | SIMULATE | live |
| Branch comparison | SIMULATE | live |
| PDF/Markdown export | SIMULATE | live |
| Tactical map (Leaflet) | SIMULATE | live |
| Analyst chat | SIMULATE | live |
| Nuclear forces tracker | RESEARCH | partial |
| Sanctions monitoring | RESEARCH | partial |
| Cyber ops feed | RESEARCH | partial |
| Space domain awareness | RESEARCH | partial |
| Diplomatic relations matrix | RESEARCH | partial |
| Historical conflicts | RESEARCH | static |
| Strategic calculator | RESEARCH | static |
| Escalation ladder | RESEARCH | static |
| Force browser | RESEARCH | partial |
| Analytics dashboard | SYSTEM | live |
| Admin domain editor | SYSTEM | live |
| System health monitor | SYSTEM | live |
| Settings / LLM config | SYSTEM | live |
| Keyboard shortcuts | SYSTEM | static |
| Onboarding tour | SYSTEM | static |
| Shared briefing links | SIMULATE | live |
| Multi-run batch simulation | SIMULATE | live |
| Desktop notifications | SYSTEM | live |

**Acceptance:** Matrix has ≥25 rows. `npm run typecheck` passes.

---

### Task P5-4: War Room — "Simulation History" sidebar tab

**Why:** Users want to see their past simulation runs without leaving the War Room. Currently they must go to `/scenarios`.

**Files to touch:**
- `frontend/src/components/LiveSimulationWorkspace.tsx` — add "History" tab in the right panel (alongside existing Chat tab)
- `frontend/src/components/SimulationHistoryPanel.tsx` — new component

**`SimulationHistoryPanel` spec:**
- Fetches `GET /api/scenarios` (user's scenarios list)
- Shows last 10 scenarios with latest run status, created date, and "Load" button
- "Load" button navigates to `/scenarios/{id}` (existing playback page)
- HUD-styled list (matches `ChatPanel` aesthetic)
- Loading / empty / error states

**Acceptance:** History tab appears in War Room. TypeScript clean.

---

### Task P5-5: Mobile nav — hamburger menu for narrow viewports

**Why:** `docs/STATUS.md` marks mobile-responsive layout as complete, but the global sidebar likely collapses in a way that's not intuitive on mobile.

**Files to touch:**
- `frontend/src/components/GlobalSidebar.tsx` — add hamburger toggle for `md:` breakpoint
- `frontend/src/app/layout.tsx` — ensure sidebar doesn't permanently hide nav links

**Spec:**
- On `< md` (< 768px): sidebar collapsed by default, hamburger button (☰) fixed top-left
- Tapping hamburger slides sidebar in (CSS `translate-x-0` / `-translate-x-full` transition)
- Tapping outside sidebar or pressing Escape closes it
- On `≥ md`: always visible (existing behavior)

**Acceptance:** On a 375px viewport, all navigation items are accessible via hamburger. No TypeScript errors.

---

## P6 — Production Deploy (stretch)

### Task P6-1: GitHub Actions — deploy to Fly.io

**Why:** HANDOFF.md lists "GitHub Actions deploy to cloud" as Phase 7 tail. Fly.io is ideal for this stack (Docker + WebSockets + Postgres).

**Files to create:**
- `.github/workflows/deploy.yml` — deploy on push to `main`
- `fly.toml` — Fly.io app config
- `docs/DEPLOY.md` — deployment guide

**`fly.toml`:**
```toml
app = "kshetranetra"
primary_region = "sin"  # Singapore for South/Southeast Asia focus

[build]
  dockerfile = "Dockerfile.prod"

[env]
  PORT = "8000"
  ENVIRONMENT = "production"

[[services]]
  internal_port = 8000
  protocol = "tcp"

  [[services.ports]]
    handlers = ["http"]
    port = 80

  [[services.ports]]
    handlers = ["tls", "http"]
    port = 443
```

**`deploy.yml`:**
```yaml
name: Deploy to Fly.io
on:
  push:
    branches: [main]
jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: superfly/flyctl-actions/setup-flyctl@master
      - run: flyctl deploy --remote-only
        env:
          FLY_API_TOKEN: ${{ secrets.FLY_API_TOKEN }}
```

**`docs/DEPLOY.md`:** Step-by-step guide: install flyctl, `fly auth login`, `fly launch`, set secrets (`fly secrets set JWT_SECRET=... LLM_API_KEY=...`), attach Postgres (`fly postgres attach`), deploy.

**Acceptance:** `fly.toml` is valid. `docs/DEPLOY.md` exists with complete steps. Deploy workflow YAML is syntactically valid.

---

### Task P6-2: Redis-backed rate limiting

**Why:** Current `RateLimitMiddleware` uses in-memory dicts — doesn't work across multiple uvicorn workers or containers. Production needs a shared store.

**Files to touch:**
- `backend/app/middleware/rate_limit.py` — switch to Redis when `REDIS_URL` env var is set
- `docker-compose.prod.yml` — add `redis` service
- `backend/pyproject.toml` — add `redis` to prod extras

**Pattern:**
```python
import os
try:
    import redis.asyncio as aioredis
    REDIS_URL = os.getenv("REDIS_URL")
    _redis = aioredis.from_url(REDIS_URL) if REDIS_URL else None
except ImportError:
    _redis = None

async def _get_request_count(key: str, window: int) -> int:
    if _redis:
        count = await _redis.incr(key)
        if count == 1:
            await _redis.expire(key, window)
        return count
    else:
        # Fall back to in-memory (single process only)
        return _in_memory_counter(key, window)
```

**`docker-compose.prod.yml` addition:**
```yaml
  redis:
    image: redis:7-alpine
    command: redis-server --appendonly yes
    volumes:
      - redis_data:/data

volumes:
  redis_data:
```

**Acceptance:** Backend starts without Redis (in-memory fallback). When `REDIS_URL` is set, rate limits use Redis. `docker compose -f docker-compose.prod.yml config` validates.

---

## Execution Order & Dependency Graph

```
P0-1 (Alembic merge) ──────────────────────────────────────────►  REQUIRED FIRST
    │
    ├──► P1-1 (bases/exercises/treaties CRUD)
    ├──► P1-2 (reseed endpoint)
    ├──► P1-3 (weapons DB model + migration)  ──► P1-4 (admin UI)
    └──► P2-1 (math models)  ──────────────────────────────────► P2-2 (batch runs)
         │
         └──► P3-1 (global alert WS)  ──► P3-2 (live counters)  ──► P3-3 (push notif)
                                          ──► P3-4 (map animation)

P4-1 (cookie auth) ──────────────────────────────────────────────► INDEPENDENT, do anytime
P4-2 (bulk admin UI)  ──────────────────────────────────────────► INDEPENDENT after P1-4
P4-3 (test coverage)  ──────────────────────────────────────────► after P3-1,P3-2 (new components)
P4-4 (Nginx)  ──────────────────────────────────────────────────► INDEPENDENT
P4-5 (CI E2E)  ─────────────────────────────────────────────────► after P0-3 (Playwright specs)

P5-* (UX polish)  ──────────────────────────────────────────────► INDEPENDENT, do last
P6-* (production deploy) ───────────────────────────────────────► after all P4
```

**Recommended execution batches for a coding agent:**

**Batch A (foundation):** P0-1, P0-3, P1-1, P1-2
**Batch B (data layer):** P1-3, P1-4, P1-5
**Batch C (simulation depth):** P2-1, P2-2
**Batch D (real-time):** P3-1, P3-2, P3-3, P3-4
**Batch E (security + maturity):** P4-1, P4-2, P4-3
**Batch F (infra):** P4-4, P4-5, P6-1, P6-2
**Batch G (polish):** P5-1, P5-2, P5-3, P5-4, P5-5

---

## Non-Negotiable Rules for the Coding Agent

1. **Always read `docs/CONVENTIONS.md` before writing code.** Follow SQLAlchemy 2.0 style, Pydantic v2 `model_dump()`, Next.js App Router, Tailwind dark HUD tokens.

2. **Run tests after every backend change:** `cd backend && uv run pytest tests/ -q`. All tests must pass before committing. Do not commit failing tests.

3. **Run typecheck after every frontend change:** `cd frontend && npm run typecheck`. Zero TypeScript errors allowed.

4. **Every DB model change needs an Alembic migration.** Never `Base.metadata.create_all()` for production tables. Migration naming: `YYYYMMDD_NNNN_description.py`.

5. **Do not introduce new npm dependencies** unless unavoidable. The bundle is already large. Prefer vanilla JS/CSS solutions.

6. **HttpOnly cookie auth (P4-1) is a security task — review carefully.** Test that JWT decode errors return 401 (not 500). Test that logout clears the cookie. Run the full 168-test suite after.

7. **Commit format:** `feat(scope): description` or `fix(scope): description`. One logical change per commit. Scope examples: `auth`, `batch-runs`, `nginx`, `test`.

8. **Update `docs/STATUS.md`** after completing each batch. Add completed items to the "Completed" section.

9. **Update `docs/IMPLEMENTATION_TRACKER.md`** checkboxes as items complete.

10. **The `TESTING=true` env var** disables rate limiting and skips heavy seed_all on startup — always set this in test fixtures (already done in `backend/tests/conftest.py`).

---

## Verification Checklist (run before PR)

```bash
# Backend
cd backend
uv run pytest tests/ -q          # must show 0 failed
uv run alembic heads              # must show exactly 1 head

# Frontend
cd frontend
npm run typecheck                 # must show 0 errors
npm test -- --runInBand --forceExit  # must show 0 failed

# Docker
docker compose config             # must show no errors
docker compose -f docker-compose.prod.yml config  # must show no errors

# Scripts
bash scripts/verify-stack.sh     # must exit 0
```

---

## Known Gotchas

- **`npm run build` needs `NODE_OPTIONS='--max-old-space-size=4096'`** — already in `package.json` build script, don't change it.
- **`tsc` takes 90+ seconds** — don't kill it early; wait for completion.
- **SQLite test DB uses `SQLiteUUID` TypeDecorator** in `backend/tests/conftest.py` — any new UUID column must use this in tests or they'll fail with "uuid must be a string" error.
- **Alembic migration conflicts:** Always run `uv run alembic heads` before creating a new migration. If > 1 head, run P0-1 first.
- **Globe.gl SSR:** Never import `globe.gl` without `dynamic(() => import(...), { ssr: false })`.
- **WebSocket auth:** WS endpoints take `?token={jwt}` as query param (not HTTP header). See `backend/app/dependencies/auth.py` `ws_get_current_user`.
- **Rate limit middleware** is disabled when `TESTING=true` — don't add sleep/retry logic for rate limits in tests.
- **Background enrichment** is disabled by default (`enable_external_enrichment=false`). Don't enable it in unit tests.
