# PHASE 2: Wire Frontend Pages to Backend APIs

**Priority:** HIGH  
**Scope:** 45 frontend pages  
**Pattern:** Replace hardcoded data with `useApiData()` hook  
**Effort:** 45 individual file modifications  
**Status:** COMPLETE (2026-06-05) — see `docs/IMPLEMENTATION_TRACKER.md` for intentional exceptions

---

## Context

- Backend has 51+ routers serving seed JSON data
- Frontend has `useApiData()` hook (backend/src/hooks/useApiData.ts) — reusable fetch pattern
- Currently 85 pages use `useApiData()` correctly
- 45 pages still have hardcoded `const data = [...]` or similar patterns
- Goal: Convert all 45 to use `useApiData()` and call corresponding `/api/*` endpoints

---

## Wiring Pattern

### Before (Hardcoded):
```typescript
const regions = [
  { name: 'East African Buffer', status: 'Crisis', caloric_index: 0.38 },
  { name: 'Central Asian Grain Belt', status: 'Strained', caloric_index: 0.72 },
];

export default function PageComponent() {
  return (
    <div>
      {regions.map((r) => (...))}
    </div>
  );
}
```

### After (API-wired):
```typescript
import { useApiData } from '@/hooks/useApiData';

const FALLBACK_REGIONS = [
  { name: 'East African Buffer', status: 'Crisis', caloric_index: 0.38 },
  { name: 'Central Asian Grain Belt', status: 'Strained', caloric_index: 0.72 },
];

export default function PageComponent() {
  const { data: regions, loading, error } = useApiData('/api/infrastructure', FALLBACK_REGIONS);

  if (loading) return <div className="text-[#00ff41] animate-pulse">LOADING_DATA...</div>;
  if (error) return <div className="text-[#ff0040]">ERROR: {error}</div>;

  return (
    <div>
      {regions.map((r) => (...))}
    </div>
  );
}
```

### Rules:
1. Keep the original data structure as FALLBACK_DATA
2. Use exact hook: `const { data, loading, error } = useApiData('/api/endpoint', FALLBACK_DATA)`
3. Add simple loading UI: `{loading && <div className="text-[#00ff41] animate-pulse">LOADING_DATA...</div>}`
4. Add simple error UI: `{error && <div className="text-[#ff0040]">ERROR: {error}</div>}`
5. Rename original `const data = [...]` to `const FALLBACK_DATA = [...]`
6. Update component to use `data` instead of the original const name
7. Optionally add early return if data is null: `if (!data) return <...fallback UI...>;`

---

## Pages to Wire (45 total)

### PRIORITY 1: Core Data Pages (15 pages - highest impact)

| # | File | Endpoint | Fallback Var | Notes |
|----|------|----------|--------------|-------|
| 1 | food-security/page.tsx | /api/infrastructure | regions | Example reference |
| 2 | energy/page.tsx | /api/infrastructure | pipelines | Similar infrastructure pattern |
| 3 | water-security/page.tsx | /api/infrastructure | waterResources | Similar infrastructure pattern |
| 4 | refugees/page.tsx | /api/infrastructure | displacedPopulations | Similar pattern |
| 5 | resources/page.tsx | /api/infrastructure | resourceData | Similar pattern |
| 6 | escalation/page.tsx | /api/active-conflicts | conflicts | Data display pattern |
| 7 | events/page.tsx | /api/active-conflicts | events | Timeline/feed pattern |
| 8 | impact/page.tsx | /api/active-conflicts | impacts | Consequences pattern |
| 9 | force-browser/page.tsx | /api/forces | forcesData | Browse pattern |
| 10 | orbat/page.tsx | /api/forces | orbatData | Military structure |
| 11 | nuclear-forces/page.tsx | /api/nuclear | nuclearForces | Strategic data |
| 12 | wmd-tracker/page.tsx | /api/nuclear | wmdData | Tracking pattern |
| 13 | intel-brief/page.tsx | /api/intel | briefing | Intelligence data |
| 14 | satellite-recon/page.tsx | /api/satellites | satellites | Asset tracking |
| 15 | missions/page.tsx | /api/scenarios | missions | Operational data |

### PRIORITY 2: Comparison/Analysis Pages (6 pages)

| # | File | Endpoint | Pattern |
|----|------|----------|---------|
| 16 | compare/page.tsx | /api/military-balance | Force comparison |
| 17 | national-power/page.tsx | /api/military-balance | Power assessment |
| 18 | global-trade/page.tsx | /api/shipping | Trade routes |
| 19 | future-warfare/page.tsx | /api/doctrines | Military doctrine |
| 20 | future/page.tsx | /api/doctrines | Strategic planning |
| 21 | info-warfare/page.tsx | /api/cyber | Cyber operations |

### PRIORITY 3: Special Handling Pages (6 pages)

| # | File | Endpoint | Special Notes |
|----|------|----------|---------------|
| 22 | country/[code]/page.tsx | /api/countries/{code} | **Dynamic route** — use `const { code } = useParams()` |
| 23 | country/page.tsx | /api/countries | List pattern |
| 24 | scenario/[id]/page.tsx | /api/scenarios/{id} | **Dynamic route** — use `const { id } = useParams()` |
| 25 | shared/[token]/page.tsx | /api/shared/{token} | **Dynamic route** — use `const { token } = useParams()` |
| 26 | scenario-builder/page.tsx | /api/templates | Templates for builder |
| 27 | templates/page.tsx | /api/templates | Template listing |

### PRIORITY 4: Admin Pages (5 pages)

| # | File | Endpoint | Type |
|----|------|----------|------|
| 28 | admin/dashboard/page.tsx | /api/admin/dashboard | Dashboard stats |
| 29 | admin/page.tsx | /api/admin/overview | Overview data |
| 30 | admin/settings/page.tsx | /api/admin/settings | Config data |
| 31 | admin/logs/page.tsx | /api/admin/logs | Log entries |
| 32 | admin/users/page.tsx | /api/admin/users | User listing |

### PRIORITY 5: Task Force / Units (2 pages)

| # | File | Endpoint |
|----|------|----------|
| 33 | task-force/page.tsx | /api/units |
| 34 | asymmetric/page.tsx | /api/asymmetric |

### PRIORITY 6: Dashboard / Landing (3 pages - minimal wiring)

| # | File | Notes |
|----|------|-------|
| 35 | dashboard/page.tsx | Landing page — keep mostly static, no API wiring needed |
| 36 | page.tsx | Root landing — keep static |
| 37 | docs/api/page.tsx | Static documentation — no API |
| 38 | docs/architecture/page.tsx | Static documentation — no API |
| 39 | economic-warfare/page.tsx | Can reuse /api/asymmetric endpoint |

### PRIORITY 7: Already Handled (4 pages - skip)

| # | File | Status |
|----|------|--------|
| 40 | login/page.tsx | Already has form handling (auth) |
| 41 | register/page.tsx | Already has form handling (auth) |
| 42 | war-room/page.tsx | Already has complex WebSocket wiring |
| 43 | world-map/page.tsx | Check first — might already be wired |
| 44 | reports/page.tsx | Check first — might already be wired |

---

## Execution Strategy

### For Gemini: 

Process in order (PRIORITY 1 → 2 → 3...):

1. **For each page**, identify the hardcoded data structure
2. **Find the data constant** (usually `const XYZ = [...]` near top)
3. **Rename it** to `FALLBACK_XYZDATA` (e.g., `regions` → `FALLBACK_REGIONS`)
4. **Add import** at top: `import { useApiData } from '@/hooks/useApiData';`
5. **Replace data usage** with hook call: `const { data, loading, error } = useApiData('/api/endpoint', FALLBACK_DATA);`
6. **Add loading/error UI** (use the template above)
7. **Verify endpoint exists** in backend/app/routers/ (almost all exist — check the 51 routers)
8. **Test**: Open page locally, verify data loads from API (or fallback if backend offline)

### Dynamic Routes Special Handling:

For `country/[code]/page.tsx`, `scenario/[id]/page.tsx`, etc.:

```typescript
import { useParams } from 'next/navigation';
import { useApiData } from '@/hooks/useApiData';

const FALLBACK_DATA = {...};

export default function Page() {
  const params = useParams();
  const id = params.code; // or params.id, params.token, etc.
  
  // Construct dynamic endpoint
  const endpoint = `/api/countries/${id}`;
  const { data, loading, error } = useApiData(endpoint, FALLBACK_DATA);
  
  // ... rest of component
}
```

---

## Verification Checklist

After wiring each page:
- ✅ Page imports `useApiData` from hooks
- ✅ Original data renamed to `FALLBACK_*` constant
- ✅ Hook call uses correct `/api/endpoint` path
- ✅ Loading state UI renders when data is loading
- ✅ Error state UI renders if API fails
- ✅ Page renders fallback data immediately (before API responds)
- ✅ Component uses `data` variable from hook (not original constant)
- ✅ No TypeScript errors (`npm run build`)

---

## Notes

- **Backend routers already exist** for all endpoints listed — they serve seed JSON
- **All 51 routers registered** in backend/app/main.py
- **Fallback data ensures app works offline** — if backend is unavailable, seed data displays
- **No backend changes needed** — only frontend wiring
- **Expected impact**: App transforms from "static seed viewer" to "live data app"

---

## Execution Order (Batch Processing)

**Batch 1 (PRIORITY 1 - 15 pages)**: Core data infrastructure pages  
**Batch 2 (PRIORITY 2 - 6 pages)**: Comparison/analysis  
**Batch 3 (PRIORITY 3 - 6 pages)**: Special handling (dynamic routes, builders)  
**Batch 4 (PRIORITY 4 - 5 pages)**: Admin pages  
**Batch 5 (PRIORITY 5 - 2 pages)**: Task force/units  
**Batch 6 (PRIORITY 6 - 7 pages)**: Dashboard/landing (minimal or no changes)  

**Total execution time**: ~45 simple, repetitive file modifications  
**Expected result**: All 87+ pages now using live API data or fallback seed data

