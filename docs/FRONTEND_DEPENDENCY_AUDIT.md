# Frontend dependency audit baseline

**Recorded:** 2026-07-15  
**Scope:** `frontend/package-lock.json`. This record reports both the complete
lockfile (`npm audit`) and the production-only tree (`npm audit --omit=dev`),
so the release gate and the full dependency inventory cannot be confused.

## Update 2026-10-19

- `next` and `eslint-config-next` pinned to **15.5.28** (fixes the SSG/ISR
  cache-poisoning advisories GHSA-4jqv-mc3x-m676 and GHSA-mcj8-r9mp-w47p in
  15.5.26).
- `handlebars` overridden to `^4.7.10` (critical JavaScript-injection
  advisories; pulled in only by `ts-jest`).
- `npm audit --omit=dev`: **0 vulnerabilities**.
- `npm audit` (complete lockfile): 42 findings (7 moderate, 35 high, 0
  critical), all development or build-time only. They come from `braces`
  (no fixed release exists) through `tailwindcss@3` / `micromatch` / Jest 29,
  `postcss-selector-parser` through Tailwind 3, and `sprintf-js` through Jest.
  The remaining fix is the Tailwind 4 and Jest 30 migrations, which are
  tracked in `docs/plans/2026-10-19-path-to-10.md`. None of these packages
  ship to users.

## Baseline and remediation

Before the framework remediation in commit `a37d493` (`next` 14.2.35), the production audit contained one high-severity finding in the Next.js dependency path. The project upgraded to the pinned Next.js 15.5.20 release and aligned `eslint-config-next` in that commit.

## Current result

The post-upgrade audit rerun on 2026-07-15 reports **4 moderate**, **0 high**,
and **0 critical** findings for the complete lockfile (`npm audit`). The
production-only audit reports **3 moderate**, **0 high**, and **0 critical**
findings (`npm audit --omit=dev`). The fourth complete-lockfile finding is
development-only; the remaining three are the same transitive production path:

| Package reported by npm | Underlying finding | Triage |
| --- | --- | --- |
| `postcss` | GHSA-qx2v-qp2m-jg93: CSS stringify can emit an unescaped `</style>` sequence; affected versions are `< 8.5.10`. | Monitor for a compatible upstream release. It is pulled through the Next.js build toolchain and no safe direct upgrade is available while preserving the pinned framework package. |
| `next` | Depends on the affected `postcss` version. | No high/critical Next.js finding remains after the framework upgrade. Re-audit when upgrading Next.js. |
| `@sentry/nextjs` | Depends on the affected `next` version. | No direct application remediation; inherits the Next.js triage above. |
| `js-yaml` | GHSA-h67p-54hq-rp68: quadratic-complexity DoS in merge-key handling via repeated aliases; affected versions are `< 3.15.0`. | Development-only through Jest's `@istanbuljs/load-nyc-config` dependency chain; it is excluded by `--omit=dev`. Track Jest/its transitive dependency updates and re-audit before release. |

## Release gate

`npm audit --omit=dev --audit-level=high` exits successfully with the current lockfile. Re-run both `npm audit` and `npm audit --omit=dev` before each production release, record any difference caused by development dependencies, and do not ship a new high- or critical-severity production finding without an explicit, documented exception.
