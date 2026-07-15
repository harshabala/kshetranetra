# Frontend dependency audit baseline

**Recorded:** 2026-07-15  
**Scope:** `frontend/package-lock.json`. This record reports both the complete
lockfile (`npm audit`) and the production-only tree (`npm audit --omit=dev`),
so the release gate and the full dependency inventory cannot be confused.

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
