# Phase 6 — Frontend Testing (closed 2026-06-05)

## Infrastructure

- **Jest 29** + **ts-jest** + **jsdom** (fast config scoped to `src/`, `watchman: false`)
- `@testing-library/react`, `@testing-library/jest-dom`, `@testing-library/user-event`
- `jest.setup.ts`, `src/test/test-utils.tsx`
- Scripts: `npm test`, `npm run test:watch`, `npm run test:coverage`

## Test suites (23 tests)

| Area | File |
|------|------|
| Lib | `api-errors.test.ts`, `redirect.test.ts` |
| Hooks | `useApiData.test.tsx`, `useAuth.test.tsx` |
| Components | `PageWrapper`, `Badge`, `DemoDataBadge`, `ApiErrorBanner`, `EnvSetupWizard`, `GlobalSidebar` |

## CI

- `.github/workflows/ci.yml` runs `npm test -- --runInBand --forceExit` after typecheck

## Backlog (Phase 6 tail)

- Page-level integration tests (login form submit)
- Map/globe component mocks
- Coverage thresholds raised to 60%+ as more pages gain tests