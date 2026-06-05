# Phase 4 — Domain DB Layer (closed 2026-06-05)

## Scope delivered

| Domain | Router | DB model | Seed fallback | Admin CRUD |
|--------|--------|----------|---------------|------------|
| Nuclear | `/api/nuclear` | `NuclearArsenal` | JSON | — |
| Sanctions | `/api/sanctions` | `Sanction` | `sanctions_regimes.json` | POST/PUT/DELETE (admin) |
| Global bases | `/api/global-bases` | `MilitaryBase` | JSON | — |
| Exercises | `/api/exercises` | `MilitaryExercise` | JSON | — |
| Treaties | `/api/treaties` | `Treaty` | JSON | — |
| Forces | `/api/forces` | `CountryForceProfile` | air/naval/army JSON | — |

## Migration

- `20260605_0001` — `country_force_profiles` table

## Seed loader

- Full regime payload in `Sanction.impact_assessment`
- Base row `metadata_json` = original seed item
- Exercise `objectives` = full seed item
- Treaty `key_provisions` = full seed item
- `seed_force_profiles()` for air/naval/army JSON files

## Tests

- `backend/tests/test_domain_phase4.py` (4 tests)
- `backend/tests/test_nuclear_router.py` (2 tests)

## Remaining Phase 4 backlog

- CRUD for bases, exercises, treaties, weapons
- Admin UI for domain edits
- Re-seed command for ops (`POST /api/admin/reseed-domains` — not implemented)