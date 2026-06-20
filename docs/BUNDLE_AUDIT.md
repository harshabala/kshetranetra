# Bundle/Code-Split Audit

## Task C10: Audit the `/play` route bundle size

### Initial Metrics
- Route: `/play`
- Initial Chunk Size: `36.4 kB`
- Initial First Load JS: `156 kB`

### Actions Taken
- Analyzed `frontend/src/app/play/page.tsx` and its heavy sub-components.
- Identified that `TacticalMap` and `Globe` were already code-split using `DynamicTacticalMap` and `DynamicGlobe`.
- Identified `DecisionDeck` and `AfterActionReport` as statically imported components inside `WargameShell.tsx`.
- Refactored `WargameShell.tsx` to wrap `DecisionDeck` and `AfterActionReport` using `next/dynamic` with `ssr: false` to asynchronously load these sub-components and decrease the initial bundle size.

### Final Metrics
- Route: `/play`
- Final Chunk Size: `31.2 kB`
- Final First Load JS: `151 kB`

### Conclusion
The `/play` route chunk size decreased from 156 kB to 151 kB, saving 5 kB from the critical rendering path. The build succeeded with the new dynamic imports.
