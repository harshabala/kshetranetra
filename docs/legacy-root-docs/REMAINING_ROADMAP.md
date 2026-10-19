# Remaining Implementation Roadmap

**Current Status:** v3.5 on `main` — MVP + strategic expansion shipped; gap-closure on `feature/sdd-gap-closure`  
**Remaining:** Phases 4–6 tails, Phase 5 (real-time), Phase 7 tail (HttpOnly cookies, TLS, cloud deploy)  
**Target:** Production-ready platform with validated hero path and editable intelligence data

> **2026-06-05:** Phase 2 (API wiring) is **COMPLETE**. ~120 frontend pages use `useApiData`; 14 pages intentionally use bespoke flows (War Room, auth, etc.). See `docs/IMPLEMENTATION_TRACKER.md`.

---

## Phase 2: Wire Frontend Pages to APIs — COMPLETE ✅

**Status:** Done (2026-06-05)  
**Doc:** `PHASE_2_WIRING_TASKS.md` (historical spec)  
**Result:** Domain pages call JWT-protected `/api/*` with seed fallbacks (`isDemoData` on `PageWrapper`).  
**Exceptions:** 14 pages (War Room, auth, scenarios workspace, help, docs) — see `docs/IMPLEMENTATION_TRACKER.md`.

---

## Phase 3: User Scoping & Auth Protection (COMPLETE ✅)

**Status:** ✅ DONE (completed as 15 polish tasks)

- JWT auth system (register/login/protected routes)
- User model with SQLAlchemy
- Frontend auth hooks and pages
- Auth dependencies and middleware
- Users table Alembic migration

---

## Phase 4: Database Models for Editable Data — CORE COMPLETE ✅

**Status:** Done (2026-06-05) for hero domains — nuclear, sanctions, global bases, exercises, treaties, forces  
**Doc:** `docs/superpowers/plans/2026-06-05-phase-4-domains.md`  
**Remaining tail:** CRUD on other seed routers, admin re-seed UI, weapons/alliances admin edits

### Subtasks:

1. **Create SQLAlchemy models** (10 models, ~5 tasks):
   - Equipment inventory (tanks, missiles, drones, etc.)
   - Military bases and facilities
   - Nuclear warhead locations
   - Cyber infrastructure assets
   - Supply chain nodes
   - Trade routes
   - Sanctions records
   - Intelligence assessments
   - Exercises/wargame configurations
   - Custom user scenarios

2. **Create Alembic migrations** (10 migrations, ~5 tasks):
   - One migration per entity for clean history
   - Foreign key relationships between entities
   - Index creation for query performance

3. **Create database seed loader** (1 task):
   - Load seed JSON files into PostgreSQL on first boot
   - Create fixture management for test data

4. **Update routers to query database** (20+ routers, ~20 tasks):
   - Replace `load_json_file()` with `db.query(Model).all()`
   - Add POST/PUT/DELETE endpoints for CRUD
   - Add filtering and search parameters

### Execution Strategy:
- **Me (Claude):** Design entity relationships, review migrations, integration testing
- **Gemini:** Create model definitions, migrations, seed loaders, CRUD endpoints (batch task)

---

## Phase 5: Real-Time Enhancements

**Scope:** Live updates, WebSocket events, push notifications  
**Effort:** ~20 tasks

### Subtasks:

1. **WebSocket event broadcasting** (5 tasks):
   - Conflict escalation events
   - Intelligence alerts
   - Sanctions announcements
   - Military movement tracking
   - Nuclear status changes

2. **Live dashboard counters** (3 tasks):
   - Real-time active conflict count
   - Live casualty updates
   - Displaceduate population tracker
   - Nuclear force readiness status

3. **Push notifications** (4 tasks):
   - Browser push for critical events
   - Email alerts for high-severity changes
   - Notification preference management
   - Notification history/archive

4. **Live map updates** (5 tasks):
   - Real-time troop movement animation
   - Active conflict zone highlighting
   - Supply line status visualization
   - Air defense network live tracking

5. **Event feed** (3 tasks):
   - Real-time chronological event log
   - Event filtering by type/severity
   - Event search and archive

### Execution Strategy:
- **Gemini:** WebSocket event setup, notification system, live map features (batch)
- **Me:** Integration testing, event reliability verification

---

## Phase 6: Frontend Testing — CORE COMPLETE ✅

**Status:** Done (2026-06-05) — Jest + RTL, 23 unit tests, CI wired  
**Doc:** `docs/superpowers/plans/2026-06-05-phase-6-frontend-tests.md`  
**Tail:** page integration tests, map mocks, higher coverage targets

### Subtasks:

1. **Test infrastructure setup** (3 tasks):
   - Configure Jest + React Testing Library
   - Set up test utils and mocks
   - Configure coverage thresholds

2. **Critical flow tests** (10 tasks):
   - Auth flow (register → login → logout)
   - Scenario creation flow
   - Simulation execution flow
   - War room navigation
   - Data filtering and search
   - Error handling
   - Loading states
   - Dark mode toggle
   - Page routing
   - API error fallback

3. **Component unit tests** (15 tasks):
   - PageWrapper (layout, title, subtitle)
   - Badge (colors, sizes)
   - DataTable (sorting, pagination, filtering)
   - HUD components (styling, animation)
   - Form components (validation, submission)
   - Map components (interaction)
   - Chart components (data rendering)
   - Modal/dialog components
   - Header/navbar
   - Sidebar navigation

4. **Hook tests** (2 tasks):
   - useApiData (loading, error, retry)
   - useAuth (login, logout, token refresh)

### Execution Strategy:
- **Gemini:** Unit tests for components, hook tests (batch)
- **Me:** Integration tests, critical flow tests, coverage review

---

## Phase 7: Production Hardening — CORE COMPLETE ✅

**Status:** Done (2026-06-05) — logging, headers, rate limits, CORS env, health, prod compose  
**Doc:** `docs/superpowers/plans/2026-06-05-phase-7-production.md`  
**Tail:** HttpOnly cookies, Nginx TLS, cloud deploy workflow, Redis rate limit

### Subtasks:

1. **Environment & config** (3 tasks):
   - Dev/staging/prod environment configs
   - Secret management (API keys, JWT secrets)
   - Feature flags for gradual rollouts

2. **Error handling & observability** (5 tasks):
   - Sentry integration for error tracking
   - Structured logging (JSON logs)
   - Health check endpoints (backend + frontend)
   - Rate limiting on API endpoints
   - Request/response monitoring

3. **Performance optimization** (4 tasks):
   - Image optimization and lazy loading
   - Code splitting by route
   - CSS/JS minification verification
   - Database query optimization (N+1 prevention)

4. **Security hardening** (5 tasks):
   - CORS configuration by environment
   - HTTPS/TLS setup
   - Input validation on all API endpoints
   - SQL injection prevention (already handled by SQLAlchemy)
   - CSRF token implementation (if needed for forms)

5. **Deployment** (3 tasks):
   - Docker production Dockerfile
   - Nginx reverse proxy configuration
   - Automated deployment pipeline (GitHub Actions)
   - Database backup/restore procedures

### Execution Strategy:
- **Me:** Security review, deployment architecture, monitoring setup
- **Gemini:** Environment configs, health checks, performance optimization (batch)

---

## Execution Roadmap (Recommended Order)

### Week 1: API Wiring (Phase 2)
```
→ Gemini batch: PRIORITY 1 (15 core data pages)
→ Gemini batch: PRIORITY 2 (6 comparison pages)
→ Gemini batch: PRIORITY 3 (6 special handling pages)
→ Gemini batch: PRIORITY 4 (5 admin pages)
→ Gemini batch: PRIORITY 5-6 (remaining pages)
→ Result: All 87+ pages wired to live APIs
```

### Week 2: Database Models (Phase 4)
```
→ Me: Design entity relationships, review schemas
→ Gemini batch: Create SQLAlchemy models (10 models)
→ Gemini batch: Create Alembic migrations (10 migrations)
→ Gemini batch: Create seed loader, update routers (CRUD endpoints)
→ Me: Integration testing, verify data persistence
→ Result: Editable database with CRUD operations
```

### Week 3: Real-Time Features (Phase 5)
```
→ Gemini batch: WebSocket event broadcasting (5 tasks)
→ Gemini batch: Live dashboard counters (3 tasks)
→ Gemini batch: Push notifications (4 tasks)
→ Gemini batch: Live map updates (5 tasks)
→ Me: Integration testing, event reliability
→ Result: Live, reactive application
```

### Week 4: Testing (Phase 6)
```
→ Gemini batch: Component unit tests (15 tasks)
→ Gemini batch: Hook tests (2 tasks)
→ Me: Critical flow tests (10 tasks), coverage review
→ Result: 80%+ code coverage, reliable test suite
```

### Week 5: Production (Phase 7)
```
→ Me: Security review, environment setup
→ Gemini batch: Performance optimization, logging (5 tasks)
→ Gemini batch: Docker/deployment configs (3 tasks)
→ Me: Deploy to staging, smoke tests
→ Result: Production-ready platform
```

---

## Summary

| Phase | Status | Tasks | Owner | Effort |
|-------|--------|-------|-------|--------|
| Auth (was 15) | ✅ DONE | 15 | Claude | Complete |
| 2: API Wiring | ✅ DONE | 45 | — | Complete |
| 3: Auth | ✅ DONE | - | - | - |
| 4: Database | Core ✅ | 40 | — | Tail: CRUD + admin UI |
| 5: Real-time | Planned | 20 | Gemini | ~2 days batch |
| 6: Testing | Core ✅ | 30 | — | Tail: page flows |
| 7: Hardening | Core ✅ | 20 | — | Tail: TLS, deploy, cookies |
| **TOTAL** | | **170** | Mixed | **~2-3 weeks** |

---

## Next Immediate Action

1. Run `scripts/verify-stack.sh` and `scripts/docker-smoke.sh` (with `.env`)
2. Complete Playwright smoke tests (`npm run test:e2e` in frontend)
3. **Phase 5:** Real-time WS / live dashboards
4. Enable enrichment in staging; run user research sessions

All specifications ready → blocks on execution delegation
