# Frontend dependency audit baseline

**Recorded:** 2026-07-15  
**Scope:** `frontend/package-lock.json` production dependency tree (`npm audit --omit=dev`)

## Baseline and remediation

Before the framework remediation in commit `a37d493` (`next` 14.2.35), the production audit contained one high-severity finding in the Next.js dependency path. The project upgraded to the pinned Next.js 15.5.20 release and aligned `eslint-config-next` in that commit.

## Current result

The post-upgrade audit recorded on 2026-07-15 reports **0 high**, **0 critical**, and **3 moderate** findings. All three are the same transitive production path:

| Package reported by npm | Underlying finding | Triage |
| --- | --- | --- |
| `postcss` | GHSA-qx2v-qp2m-jg93: CSS stringify can emit an unescaped `</style>` sequence; affected versions are `< 8.5.10`. | Monitor for a compatible upstream release. It is pulled through the Next.js build toolchain and no safe direct upgrade is available while preserving the pinned framework package. |
| `next` | Depends on the affected `postcss` version. | No high/critical Next.js finding remains after the framework upgrade. Re-audit when upgrading Next.js. |
| `@sentry/nextjs` | Depends on the affected `next` version. | No direct application remediation; inherits the Next.js triage above. |

## Release gate

`npm audit --omit=dev --audit-level=high` exits successfully with the current lockfile. Re-run the full audit before each production release and do not ship a new high- or critical-severity production finding without an explicit, documented exception.
