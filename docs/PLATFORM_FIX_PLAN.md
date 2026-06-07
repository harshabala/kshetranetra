# KshetraNetra — Platform Fix & Polish Plan

**Purpose:** End-to-end task list for the coding agent. Every task below is self-contained with exact file paths, the problem, and the required fix. Execute in order within each tier; tiers can overlap but lower priority tiers must not block P0/P1.

**After each tier:** run `pytest` in `backend/` and `npm run build` (or `tsc --noEmit`) in `frontend/`.  
**When done:** update `docs/STATUS.md` with what was changed.

---

## Platform State Going In

The stack runs via `docker compose up`. The user has not yet registered an account. When they visit the site, protected pages show "SIGN IN REQUIRED" banners because every `/api/*` endpoint requires a JWT. The core auth flow (register → login → session) needs to work cleanly and the first-run experience must guide new users through it.

---

## P0 — Blockers (Fix First, Everything Else Depends On These)

---

### P0-1 — Backend: Fix treaties seed crash

**File:** `backend/app/seed/global_treaties.json`  
**Problem:** The JSON stores `"signatories": 191` (a plain integer — a count of parties). The SQLAlchemy model `Treaty.signatory_countries` is `ARRAY(String)`. When `seed_treaties()` does `item.get("signatories", [])`, it gets the integer `191`, which is then passed directly to the column → `TypeError: 'int' object is not iterable`. The treaties table stays empty.

**Fix in `backend/app/seed/seed_loader.py`**, inside `seed_treaties()`, replace:
```python
signatory_countries=item.get("signatories", item.get("countries", [])),
```
with:
```python
_sigs = item.get("signatories", item.get("countries", []))
signatory_countries=_sigs if isinstance(_sigs, list) else [],
```

That's it. If the seed data ever contains a list of country strings it passes through; if it's a count integer (like 191) it falls back to empty list. No other changes needed.

**Verify:** `pytest backend/tests/ -q` must stay green. Check that `db.query(Treaty).count()` > 0 after a fresh boot.

---

### P0-2 — Backend: Add `role` to login/register response

**Problem:** `TokenResponse` schema does not include `role`. After login, `useAuth.login()` hardcodes `role: 'user'`. Admin users can never see the admin navigation panel until they hard-refresh (which calls `/api/auth/me` and gets the real role). First login as an admin appears as a normal user.

**Fix 1 — `backend/app/schemas/auth.py`:** Add `role` field to `TokenResponse`:
```python
class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user_id: str
    email: str
    role: str = "user"          # ← ADD THIS
```

**Fix 2 — `backend/app/routers/auth.py`:** Return the real role from both `/register` and `/login` endpoints.

In `register()`, update the `return TokenResponse(...)` call:
```python
return TokenResponse(
    access_token=access_token,
    user_id=str(new_user.id),
    email=new_user.email,
    role=new_user.role,         # ← ADD THIS
)
```

In `login()`, update the `return TokenResponse(...)` call:
```python
return TokenResponse(
    access_token=access_token,
    user_id=str(user.id),
    email=user.email,
    role=user.role,             # ← ADD THIS
)
```

**Fix 3 — `frontend/src/hooks/useAuth.ts`:** Update the `TokenResponse` interface (frontend) and use the real role.

Change the existing `interface TokenResponse` near the top of the file:
```typescript
interface TokenResponse {
  access_token: string;
  user_id: string;
  email: string;
  role?: string;        // ← ADD THIS (optional for backward compat)
}
```

In `login()`, change the hardcoded `role: 'user'`:
```typescript
const user: AuthUser = {
  id: response.user_id,
  email: response.email,
  role: response.role ?? 'user',   // ← WAS: role: 'user'
};
```

In `register()`, make the same change:
```typescript
const user: AuthUser = {
  id: response.user_id,
  email: response.email,
  role: response.role ?? 'user',   // ← WAS: role: 'user'
};
```

**Verify:** Register a user → they get `role: 'user'`. Manually set an existing user's role to `admin` in the DB → login → admin nav shows immediately without page refresh.

---

### P0-3 — Frontend: Dashboard calls admin-only endpoint

**File:** `frontend/src/app/dashboard/page.tsx`  
**Problem:** The dashboard uses `useApiData<DashboardData>('/api/admin/dashboard', FALLBACK_DASHBOARD)`. Regular users get a 403 from `/api/admin/dashboard`. The page always shows demo/fallback data for non-admin users, making the command center feel broken.

**Fix:** Switch to `/api/analytics/overview` which is available to all authenticated users (and public stats from `/api/stats/public` for the unauthenticated case). The existing `AnalyticsOverview` type in `frontend/src/lib/api.ts` covers what the dashboard needs.

Replace the `useApiData` call and adapt the data mapping:

```typescript
// In dashboard/page.tsx, change:
const { data: dashboard, loading, error, apiError, isDemoData } = useApiData<DashboardData>('/api/admin/dashboard', FALLBACK_DASHBOARD);

// To:
const { data: analytics, loading, error, apiError, isDemoData } = useApiData<AnalyticsOverview>('/api/analytics/overview');
```

Then map `analytics` fields to what the template needs:
- `flashpoints` counts: use hardcoded demo values (flashpoint counts aren't in analytics overview) or keep FALLBACK
- `wargames`: keep hardcoded FALLBACK_WARGAMES (no API for this yet)
- `budgets`: keep hardcoded FALLBACK_BUDGETS
- `stats`: derive from `analytics?.total_scenarios`, `analytics?.completed_runs` etc.

Import `AnalyticsOverview` type:
```typescript
import type { AnalyticsOverview } from '@/lib/api';
```

The key result: regular users now get real scenario/run stats from an endpoint they can actually access, instead of a permanent 403 wall showing fake data.

---

## P1 — Auth UX (New Users Can't Find How to Register)

---

### P1-1 — Frontend: Remove duplicate register link from login page

**File:** `frontend/src/app/login/page.tsx`  
**Problem:** There are TWO separate "create account" UI elements on this page:
1. Inside the form box (lines 97–102): `No account? Register here`
2. Outside the form box (lines 106–113): A second `<div>` with "No account yet?" text + a large `Create Account` button

This is visually broken — looks like two separate forms. Pick one and remove the other.

**Fix:** Keep the external button block (it's more prominent and clearly styled), remove the inline link inside the form. Delete lines 97–102 (the "No account?" + Link block at the bottom of the `<form>` element, inside the form's closing `</form>` tag). The `border-t` separation and external CTA button is enough.

---

### P1-2 — Frontend: Add "Create Account" path to landing page

**File:** `frontend/src/app/page.tsx`  
**Problem:** The landing page has a big "NEW SCENARIO → WAR ROOM" button, but clicking War Room immediately hits an auth gate. New visitors have no obvious "sign up" CTA on the landing page. The only path is to go to `/login` and then find the register link there.

**Fix:** In the CTA card at the bottom of the page (the `hud-panel rounded-3xl` div), add a secondary "Create free account" link next to the "NEW SCENARIO → WAR ROOM" button:

```tsx
<div className="flex flex-wrap items-center gap-3">
  <Link
    href="/war-room"
    className="inline-flex items-center justify-center px-9 py-4 rounded-2xl bg-white text-black font-semibold tracking-[2px] text-sm hover:bg-[#c9983a] hover:text-black transition whitespace-nowrap"
  >
    NEW SCENARIO → WAR ROOM
  </Link>
  <Link
    href="/register"
    className="inline-flex items-center justify-center px-6 py-3 rounded-2xl border border-[rgba(201,152,58,0.4)] text-[#c9983a] font-mono text-xs tracking-[0.15em] uppercase hover:bg-[#c9983a]/10 transition whitespace-nowrap"
  >
    CREATE ACCOUNT →
  </Link>
</div>
```

Replace the existing single `<Link href="/war-room">` element with this flex group.

---

### P1-3 — Frontend: Expand RESEARCH section in sidebar by default

**File:** `frontend/src/components/GlobalSidebar.tsx`  
**Problem:** `collapsedGroups` is initialized with `{ RESEARCH: true }`, which collapses the entire research section (Intel, ORBAT, Arsenal, Alliances, Analytics, Compare, Nuclear, Cyber, Doctrines, Head-to-Head, Supply Chains) on first load. New users have no idea these pages exist.

**Fix:** Change the initial state to expand RESEARCH by default:
```typescript
// Line ~280, change:
const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>({
  RESEARCH: true,
});

// To:
const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>({});
```

This expands all groups by default. Users can still collapse any group manually.

---

### P1-4 — Frontend: Add user profile footer to sidebar

**File:** `frontend/src/components/GlobalSidebar.tsx`  
**Problem:** The sidebar footer only shows a classification badge ("TS // SI // TK") with no user information. Logged-in users have no way to know they're authenticated or to log out from within the app.

**Fix:** Replace the sidebar footer content with a conditional that shows user info + logout when authenticated, and a "Sign In" link when not:

Import `useAuth` (it's already imported at the top of GlobalSidebar). Then replace the footer `<div>` (the block starting `<div className="shrink-0 border-t...">`) with:

```tsx
<div className={`shrink-0 border-t border-[rgba(255,255,255,0.06)] px-4 py-3 flex flex-col gap-2 ${isCollapsed ? 'items-center' : 'items-start'}`}>
  {isCollapsed ? (
    <div className="w-6 h-6 rounded-full border border-dashed border-[rgba(201,152,58,0.4)] animate-[spin_12s_linear_infinite]" />
  ) : user ? (
    <>
      <div className="font-mono text-[8px] tracking-[0.2em] uppercase text-[#6a788c] truncate w-full">
        {user.display_name ?? user.email}
      </div>
      <button
        type="button"
        onClick={logout}
        className="font-mono text-[8px] tracking-[0.2em] uppercase text-[#c9983a] hover:text-[#e8b84b] transition-colors text-left"
      >
        SIGN OUT
      </button>
    </>
  ) : (
    <>
      <Link href="/login" className="font-mono text-[9px] tracking-[0.2em] uppercase text-[#c9983a] hover:text-[#e8b84b]">
        SIGN IN →
      </Link>
      <Link href="/register" className="font-mono text-[8px] tracking-[0.2em] uppercase text-[#6a788c] hover:text-[#c9983a]">
        CREATE ACCOUNT
      </Link>
    </>
  )}
</div>
```

Import `logout` from `useAuth`: the hook already returns `logout`, just destructure it:
```typescript
const { user, logout } = useAuth();
```

---

### P1-5 — Frontend: Rename sidebar SYSTEM group to SUPPORT

**File:** `frontend/src/components/GlobalSidebar.tsx`  
**Problem:** The `SYSTEM` nav group title contains Help, Onboarding, and Templates — user-facing support resources. But "SYSTEM" reads as admin/infrastructure, which makes users think they need elevated permissions to access Help.

**Fix:** In `baseNavGroups`, change the `title` of the group from `'SYSTEM'` to `'SUPPORT'`:
```typescript
{
  title: 'SUPPORT',   // was: 'SYSTEM'
  links: [
    { path: '/help', label: 'HELP', icon: <IconDoctrines /> },
    { path: '/onboarding', label: 'ONBOARDING', icon: <IconTemplates /> },
    { path: '/templates', label: 'TEMPLATES', icon: <IconTemplates /> },
  ],
},
```

---

## P2 — Design Cohesion (Visual Polish & Consistency)

---

### P2-1 — Frontend: Fix Dashboard duplicate title and design token mismatches

**File:** `frontend/src/app/dashboard/page.tsx`

**Problem A — Duplicate title:** `PageWrapper` already renders the title ("COMMAND CENTER") in a styled header. Inside the component, there is a second `<h1 className="text-3xl font-bold text-white tracking-wider">KSHETRANETRA COMMAND CENTER</h1>`. This appears twice on the page.

**Fix A:** Delete the `<header>` block (lines 95–104) that contains the duplicate h1 and the time/status bar. The time display and "SYSTEM ONLINE" badge can go; the clock is already in `ClockDisplay` on the landing page and PageWrapper handles the header.

**Problem B — Emoji icons in Quick Navigation:** The `quickNav` array uses emoji (`🎮`, `🗺️`, `🛡️`, `⚔️`, etc.). These look out of place in the monospace HUD design system.

**Fix B:** Remove the `icon` field from each `quickNav` item and the `{nav.icon}` render inside the grid cards. Instead render a two-letter uppercase code (e.g., "SC" for Scenarios, "TM" for Tactical Map) as a small amber monospace badge:
```tsx
<div className="font-mono text-[10px] text-[#c9983a] font-bold mb-2">{nav.code}</div>
```
Add a `code` field (2-letter) to each quickNav entry. Alternatively, just remove the icon div entirely — the label and description are enough.

**Problem C — Raw Tailwind colors instead of design tokens:** The interior cards use `bg-white/5`, `border-white/10`, `text-gray-500`, `text-gray-400`, `bg-blue-500/80`, `text-orange-500`, `text-red-400` etc. These should use HUD tokens.

**Fix C:** Apply these replacements throughout `dashboard/page.tsx`:
- `bg-white/5` → `bg-[#0e1220]` (hud-panel base)
- `border-white/10` → `border-[rgba(55,68,100,0.40)]`
- `text-gray-500`, `text-gray-400` → `text-[#6a788c]`
- `text-white` in stat values → `text-[#f0e6cc]`
- `bg-blue-500/80` (budget bar fill) → `bg-[#c9983a]/70` (amber, matches HUD)
- Difficulty colors stay (`text-red-400`, `text-orange-400`, `text-yellow-400`) — these are semantic

---

### P2-2 — Frontend: Fix Login page layout inconsistency

**File:** `frontend/src/app/login/page.tsx`  
**Problem:** The form uses a custom `hudClasses.authInput` for the email/password inputs but the form box wrapping diverges from the register page style (register page uses `px-8 space-y-4` whereas login uses `space-y-6`). Minor, but makes the two auth pages feel like they were styled separately.

**Fix:** Ensure both login and register pages share the same outer container classes:
- Outer `<div>`: `w-full h-screen bg-black flex items-center justify-center font-mono relative overflow-hidden` ✓ (both have this)
- Form `<form>` wrapper: both should use `bg-black border border-hud-green/30 p-8 space-y-5`
- Submit button: both should use the same class pattern

Also, the login page still says "INTELLIGENCE LOGIN" as subtitle — change this to "SECURE AUTHENTICATION" to better match the register page's "ACCESS REQUEST FORM" tone. Both communicate secure/military context.

After fixing the duplicate register link (P1-1), the login page content should be:
1. Title: "KSHETRANETRA"
2. Subtitle: "SECURE AUTHENTICATION"
3. Form fields: Clearance Email + Security Credentials + AUTHENTICATE button
4. Footer link: "No account? Register here →" (single, clean link inside or just below the form)
5. Classification footer

---

### P2-3 — Frontend: Fix Register page button copy

**File:** `frontend/src/app/register/page.tsx`  
**Problem:** The submit button says "REQUEST ACCESS" which sounds like you're filing an access request that someone else reviews. This confuses users into thinking registration is a manual approval process.

**Fix:** Change the button text from "REQUEST ACCESS" to "CREATE ACCOUNT":
```tsx
{loading ? 'CREATING ACCOUNT...' : 'CREATE ACCOUNT'}
```

The page subtitle "ACCESS REQUEST FORM" can stay — it fits the military aesthetic — but the button should be action-oriented.

---

### P2-4 — Frontend: Standardize background color across pages

**Problem:** Pages use a mix of background colors:
- `bg-black` (login, register — intentional for auth pages, keep)  
- `bg-[#0d0f15]` (PageWrapper — this is the standard)
- `bg-hud-bg` (LayoutShell wrapper)
- Some components use `bg-[#0a0a0a]` from the old design system

**Fix:** Audit any page or component that sets its own background to something other than the PageWrapper default. The standard is `bg-[#0d0f15]` for content pages. Search for `bg-\[#0a0a0a\]` across the frontend and replace with `bg-[#0d0f15]`:

```bash
grep -rn "bg-\[#0a0a0a\]" frontend/src/ --include="*.tsx"
```

For each hit: replace `bg-[#0a0a0a]` with `bg-[#0d0f15]` unless it's in a specific inline component where the darker background is intentional (like a code block or terminal-style display).

---

### P2-5 — Frontend: Fix LLM Settings page Gemini env block

**File:** `frontend/src/app/settings/llm/page.tsx`  
**Problem:** The Gemini provider template shows:
```
LLM_PROVIDER=gemini
LLM_MODEL=gemini-2.0-flash
LLM_API_KEY=AIza...
```
But `docker-compose.yml` uses `GEMINI_API_KEY` (not `LLM_API_KEY`) for Gemini, because litellm reads the `GEMINI_API_KEY` env var directly. Users who follow this template will set `LLM_API_KEY` and the backend will ignore it.

**Fix:** In the `PROVIDER_OPTIONS` array, update the Gemini `envBlock`:
```typescript
{
  id: 'gemini',
  label: 'Google Gemini',
  envBlock: `LLM_PROVIDER=gemini
LLM_MODEL=gemini-2.0-flash
GEMINI_API_KEY=AIza...`,    // ← was LLM_API_KEY
  keyLink: { href: 'https://aistudio.google.com/apikey', label: 'GET GEMINI API KEY' },
  note: 'Fast and cost-effective. litellm reads GEMINI_API_KEY directly — do NOT use LLM_API_KEY for Gemini.',
},
```

Also update the Gemini key link URL. Current: `https://aistudio.google.com/apikey` — this is correct, keep it.

Add an explicit note below the template reminding users to restart:
```
Add GEMINI_API_KEY to your .env file, then run: docker compose restart backend
```

---

## P3 — Auth State & Session Robustness

---

### P3-1 — Frontend: Fix Onboarding auth check to use useAuth hook

**File:** `frontend/src/app/onboarding/page.tsx`  
**Problem:** Onboarding checks `AuthManager.isAuthenticated()` in a `useEffect` and stores it in local state `authed`. This reads from `localStorage` and doesn't stay in sync with the `useAuth` hook's reactive state. If the user logs in via `useAuth.login()`, the `authed` flag in onboarding never updates (it was set once on mount).

**Fix:** Replace the manual `AuthManager.isAuthenticated()` check with the `useAuth` hook:

```typescript
// Remove:
const [authed, setAuthed] = useState(false);
useEffect(() => {
  setAuthed(AuthManager.isAuthenticated());
}, []);

// Add at top of component:
const { isAuthenticated } = useAuth();
```

Then replace all `authed` references with `isAuthenticated`. Remove the `AuthManager` import if no longer used. This makes onboarding reactively update when auth state changes.

---

### P3-2 — Frontend: Verify War Room auth gate is clear and non-blocking

**File:** Look in `frontend/src/components/LiveSimulationWorkspace.tsx`

**Task:** Read `LiveSimulationWorkspace.tsx` and verify:
1. When the user is not authenticated (`isAuthenticated === false`), the component shows a clear, HUD-styled "AUTHENTICATION REQUIRED" panel — not a crash or blank screen.
2. The auth gate panel has a link to `/login?next=/war-room` and a link to `/register?next=/war-room`.
3. When the user IS authenticated but the LLM engine has no API key, the component shows a non-blocking informational banner (not a hard gate) with a link to `/settings/llm`.

If any of these states are missing or show a raw error, add the appropriate state. The existing code per STATUS.md already handles the "no key" case — verify it's still correct after other changes.

---

### P3-3 — Frontend: Show user email in browser tab title when logged in

**File:** `frontend/src/app/layout.tsx`  
**Task (Optional Enhancement):** The current metadata title is static: `"KshetraNetra — Geopolitical War Simulation"`. This is fine. No changes required here — static metadata is correct for Next.js App Router.

---

## P4 — Backend Data Quality

---

### P4-1 — Backend: Verify all seed data loads without errors on fresh boot

**Task:** Start the stack fresh (`docker compose down -v && docker compose up`) and check the backend logs at startup for any seed errors. Expected output for a clean seed:
```
INFO  Seeded N alliances records
INFO  Seeded N military_bases records
INFO  Seeded N weapons records
INFO  Seeded N treaties records     ← must be > 0 after P0-1 fix
INFO  Seeded N sanctions records
...
```

If any seeder logs `-1` (failed), read the exception and fix the specific seeder. Most common causes:
- Invalid type for an ARRAY column (like P0-1's int vs list issue)
- Null value in a NOT NULL column
- Duplicate UUID primary key

**After P0-1 fix** the treaties seeder should no longer error. Run this verification to confirm no other seeders are failing.

---

### P4-2 — Backend: Add public `/api/dashboard` endpoint

**Problem:** The frontend dashboard wants aggregate stats without requiring admin access. Currently it calls `/api/admin/dashboard` (admin-only). After P0-3, it calls `/api/analytics/overview` (auth required). But ideally some top-level stats (scenario count, event count) should be visible even to unauthenticated visitors — matching what the landing page shows via `/api/stats/public`.

**Task:** Verify that `GET /api/analytics/overview` is accessible to all authenticated users (not admin-only). Check `backend/app/routers/analytics.py`:

```bash
grep -n "get_current_user\|require_admin\|admin" backend/app/routers/analytics.py
```

If the overview endpoint already only requires `get_current_user` (any authenticated user), no change needed. If it requires admin, add a separate user-level route or relax the permission.

---

## P5 — Final Platform Cohesion Pass

---

### P5-1 — Global: Run full lint + type check

```bash
cd frontend && npx tsc --noEmit
```

Fix any type errors introduced by the P0–P3 changes (especially the `role` field addition to `TokenResponse` and the `AnalyticsOverview` type mapping in dashboard).

---

### P5-2 — Backend: Run full pytest

```bash
cd backend && .venv/bin/python -m pytest tests/ -v
```

All 200 tests must pass. If the `TokenResponse` schema change breaks any auth tests, update the test assertions to expect `role` in the response body.

---

### P5-3 — Manual smoke test (requires Docker running)

After all changes, run the following flow end-to-end:

1. `docker compose down -v && docker compose up` — fresh boot with clean DB
2. Visit `http://localhost:3000` — landing page loads with live stats
3. Click "CREATE ACCOUNT →" — opens `/register`
4. Fill in email/password — click "CREATE ACCOUNT"
5. Redirected to `/onboarding` — all 3 steps visible
6. Click through onboarding to step 2 — LLM engine status shows
7. Visit sidebar — RESEARCH section is expanded, shows Intel, Nuclear, Cyber etc.
8. Visit `/intel` — shows intel agencies (or demo data badge if API returns empty)
9. Visit `/flashpoints` — shows flashpoints
10. Visit `/settings/llm` — shows current provider/model and Gemini template with `GEMINI_API_KEY`
11. Visit `/war-room` — shows simulation prompt (auth gate passed since we're logged in)
12. Sidebar footer shows the registered email + SIGN OUT link
13. Click SIGN OUT — session cleared, sidebar shows SIGN IN / CREATE ACCOUNT

---

## P6 — Nice-to-Have Improvements (Do After P0–P5 Are Green)

These are non-blocking quality improvements. Do them only if time allows and P0–P5 are all verified.

### P6-1 — Sidebar: Add Theaters, Countries as quick links under SIMULATE
Currently `Theaters` and `Countries` pages exist (`/theaters`, `/country`) but aren't in the sidebar nav. Add them to the SIMULATE group:
```typescript
{ path: '/theaters', label: 'THEATERS', icon: <IconTheaters /> },
{ path: '/country', label: 'COUNTRIES', icon: <IconMap /> },
```

### P6-2 — Landing page: show real user scenario count when logged in
After login, the landing page stat "COMPLETED RUNS" shows the public count. Once logged in, show the user's own scenario/run count as a personalized stat.

### P6-3 — Admin nav: add link to `/admin/logs`
Currently the admin nav has `SYSTEM HEALTH` (`/system/health`) and `ADMIN SYSTEM` (`/admin`). Add:
```typescript
{ path: '/admin/logs', label: 'SYSTEM LOGS', icon: <IconDoctrines /> },
```

### P6-4 — Mobile: verify sidebar works on small screens
The `isMobileOpen` toggle exists but has not been tested on actual mobile viewport. Verify the hamburger button appears on mobile and the overlay closes correctly.

### P6-5 — Scenarios page: confirm auth gate works correctly
Visit `/scenarios` — should show a clear "sign in to view your scenarios" message when unauthenticated, not crash.

---

## Key File Index

| What | Where |
|------|-------|
| Seed loader | `backend/app/seed/seed_loader.py` |
| Treaties JSON | `backend/app/seed/global_treaties.json` |
| Auth schema | `backend/app/schemas/auth.py` |
| Auth router | `backend/app/routers/auth.py` |
| useAuth hook | `frontend/src/hooks/useAuth.ts` |
| Sidebar | `frontend/src/components/GlobalSidebar.tsx` |
| Root layout | `frontend/src/app/layout.tsx` |
| Landing page | `frontend/src/app/page.tsx` |
| Login page | `frontend/src/app/login/page.tsx` |
| Register page | `frontend/src/app/register/page.tsx` |
| Onboarding | `frontend/src/app/onboarding/page.tsx` |
| Dashboard | `frontend/src/app/dashboard/page.tsx` |
| LLM Settings | `frontend/src/app/settings/llm/page.tsx` |
| War Room | `frontend/src/app/war-room/page.tsx` |
| Analytics router | `backend/app/routers/analytics.py` |

---

## What NOT to Touch

- `frontend/src/app/layout.tsx` — already correctly wraps content in `<ToastRoot>`. Do not change the provider nesting.
- `docker-compose.yml` — already has correct env var wiring (`GEMINI_API_KEY`, `start_period: 15s`). Do not modify.
- `backend/app/services/llm_adapter.py` — Gemini `_resolve_model` is already correct. Do not change.
- Alembic migrations — do not create new migrations unless a model column type actually changes. The schema changes above (TokenResponse) are Pydantic schemas only, not DB models.
- Test conftest — do not touch `SQLiteUUID` TypeDecorator or database URL overrides.

---

## Execution Order Summary

```
P0-1  Fix treaties seed integer bug
P0-2  Add role to TokenResponse (backend schema + router + frontend hook)
P0-3  Fix dashboard to call analytics/overview instead of admin/dashboard
↓
P1-1  Remove duplicate register link from login page
P1-2  Add Create Account CTA to landing page
P1-3  Expand RESEARCH in sidebar by default
P1-4  Add user profile + logout to sidebar footer
P1-5  Rename sidebar SYSTEM group to SUPPORT
↓
P2-1  Fix dashboard duplicate title + emoji icons + design tokens
P2-2  Fix login page subtitle and spacing consistency
P2-3  Fix register button copy (REQUEST ACCESS → CREATE ACCOUNT)
P2-4  Standardize bg colors across pages
P2-5  Fix Gemini envBlock to use GEMINI_API_KEY
↓
P3-1  Fix onboarding to use useAuth hook
P3-2  Verify War Room auth gate and engine-not-configured state
↓
P4-1  Verify all seeders load cleanly on fresh boot
P4-2  Verify analytics/overview endpoint permission level
↓
P5-1  tsc --noEmit (all types clean)
P5-2  pytest (200 tests green)
P5-3  Manual smoke test (full flow)
↓
P6    Nice-to-haves (if time allows)
```
