# KshetraNetra System Audits

## 1. Security Audit
**Scope:** Backend FastAPI Endpoints, SQL/ORM Layer, and Frontend Data Mutations.

### Findings:
1.  **Validation (Pydantic):** Strong base. Most endpoints (e.g., `/api/admin/scenarios/bulk-delete`) strictly dictate list payloads. However, deep payload validation on `GeoJSON` drawing inputs in the `annotations` endpoint relies heavily on generic Dict inputs, leaving potential vector injection risks.
2.  **SQL Direct Injections (SQLi):** Very low risk. The backend strictly implements SQLAlchemy ORM across all modules (`SessionLocal`). No raw connection strings or vulnerable `f-string` parameterized queries were found in `app/routers/` or `app/api/`.
3.  **Authentication / Authorization:** The API relies on `Depends(get_current_user)` mock dependencies that haven't been fully fleshed out with a concrete Identity Provider (IdP) like Keycloak or Auth0. Rate limits (`slowapi`) are currently missing.
4.  **CORS & Headers:** FastAPI CORS middleware is currently overly permissive (`allow_origins=["*"]`). This must be locked down for production.

### Recommendations:
*   Add `slowapi` RateLimiter dependency to all public Next.js API bounds.
*   Enforce Pydantic validation on GeoJSON `FeatureCollection` shapes instead of trusting generic dicts.
*   Lock down CORS in `app.main`.

---

## 2. Accessibility (a11y) Audit
**Scope:** Next.js Frontend Layouts, Dashboard, and Tactical Map.

### Findings:
1.  **ARIA Labels:** Many interactive components on the scenario dashboard (e.g., `toggleLayer`) lack standard `aria-pressed` or `aria-expanded` attributes.
2.  **Keyboard Navigation:** The main Tailwind application layout supports basic Tab indexing, but the Leaflet/Globe.gl tactical overlay intercepts focus heavily. Users cannot easily ESC or Tab out of the 3D map context back to the Next.js sidebar.
3.  **Contrast:** Dark mode UI contrast is generally good, but the tooltip font overlapping complex terrain tiles (like Thunderforest or Cesium quantized mesh) often falls below the WCAG 4.5:1 ratio unless text-shadow or solid backdrops are enforced.

### Recommendations:
*   Implement `radix-ui` or `headlessui` for accessible modals and toggle buttons instead of raw Tailwind `div` clicks.
*   Enforce a solid `<div className="bg-black/80 backdrop-blur">` behind map tooltips.

---

## 3. Performance Audit
**Scope:** Vercel Next.js Bundles, Component Render Cycles, Database N+1 Queries.

### Findings:
1.  **Bundle Size (Frontend):** The combination of `globe.gl`, `three.js`, and `leaflet` in `TacticalMap.tsx` creates a massive vendor payload (>1.5MB parsed). Next.js isn't currently using Next/Dynamic imports aggressively enough to defer these non-critical scripts on the landing page.
2.  **Code Splitting:** The main application routing loads scenario templates and active runs synchronously.
3.  **DB Query Optimization (Backend):** The `MapLayerExtractor` and scenario data fetches currently utilize lazy-loading for relationships (e.g., Run -> Events -> Notes). When rendering the dashboard, this results in severe N+1 SQL queries.

### Recommendations:
*   Use `next/dynamic` with `ssr: false` for all `react-leaflet` and `globe.gl` container components.
*   Apply `.options(joinedload(Model.relation))` in SQLAlchemy for `get_scenario_detail` functions to prevent cascade queries.
*   Move to streaming SSR (`React.Suspense`) for the scenario timeline feed.
