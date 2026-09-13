# KshetraNetra — Production Deployment

This guide covers deploying the KshetraNetra backend to [Fly.io](https://fly.io). The frontend can be deployed separately (e.g. Vercel) or served via the production Docker Compose stack with Nginx.

> **Release status (2026-09-13):** The repository contains a health-gated,
> migration-first deployment path and guarded verification scripts. This guide
> does not certify a live deployment. Before promotion, attach the staged smoke,
> restore, load, monitoring, provider, and owner-sign-off records described in
> [`LAUNCH_READINESS.md`](./LAUNCH_READINESS.md).

## Prerequisites

- [flyctl](https://fly.io/docs/hands-on/install-flyctl/) installed
- A Fly.io account (`fly auth signup` or `fly auth login`)
- PostgreSQL (Fly Postgres or external)
- Authenticated Redis for shared rate limiting and RQ jobs across workers/instances

## 1. Install flyctl

```bash
# macOS
brew install flyctl

# Linux / other
curl -L https://fly.io/install.sh | sh
```

## 2. Authenticate

```bash
fly auth login
```

## 3. Initial app setup

From the repository root:

```bash
fly launch --no-deploy
```

If `fly.toml` already exists (it does in this repo), you can skip `fly launch` and register the app manually:

```bash
fly apps create kshetranetra
```

## 4. Attach PostgreSQL

Create a Fly Postgres cluster (or use an existing one):

```bash
fly postgres create --name kshetranetra-db --region sin
fly postgres attach kshetranetra-db --app kshetranetra
```

Fly sets `DATABASE_URL` automatically when you attach Postgres. The backend reads individual `DB_*` vars or `DATABASE_URL` depending on your `app/config.py` setup — set explicit vars if needed:

```bash
fly secrets set \
  DB_HOST=your-db-host.internal \
  DB_PORT=5432 \
  DB_USER=... \
  DB_PASSWORD=... \
  DB_NAME=kshetranetra
```

## 5. Set application secrets

**Required:**

```bash
fly secrets set JWT_SECRET="$(python -c 'import secrets; print(secrets.token_urlsafe(32))')"
```

**Recommended:**

```bash
fly secrets set \
  CORS_ORIGINS=https://your-frontend-domain.com \
  LLM_PROVIDER=anthropic \
  LLM_MODEL=claude-sonnet-4-20250514 \
  LLM_API_KEY=sk-ant-...
```

**Required for multi-worker production (monitoring & rate limits):**

```bash
fly secrets set \
  SENTRY_DSN=https://...@sentry.io/... \
  REDIS_URL=rediss://:your-redis-password@your-redis-host:6380/0 \
  RATE_LIMIT_AUTH_PER_MINUTE=20 \
  RATE_LIMIT_API_PER_MINUTE=300
```

List current secrets (values are hidden):

```bash
fly secrets list
```

## 6. Deploy

### Manual (break-glass) deploy

```bash
fly deploy --remote-only
```

The Fly configuration runs `alembic upgrade head` once as its release command
before replacing application machines. The image's two-worker application
process only starts Uvicorn; it never races other instances for migrations.
Use a manual deploy only with release-owner approval because it bypasses the
normal CI gate.

### CI deploy (GitHub Actions)

Production deployment is triggered by `.github/workflows/deploy.yml` only after
the `CI` workflow completes successfully for a `main` push. The CI release
gate includes backend tests and migrations, frontend lint/typecheck/Jest,
dependency and image scans, release-entrypoint assertions, and the deterministic
Playwright path. A failed or cancelled CI run cannot start a deploy.

1. Generate a deploy token: `fly tokens create deploy -x 999999h`
2. Add it as a GitHub repository secret: **Settings → Secrets → `FLY_API_TOKEN`**
3. Push to `main` and wait for CI; the deploy workflow checks out the tested SHA,
   installs the pinned Fly CLI, deploys remotely, and verifies `/api/readyz`.

The deploy workflow serializes production releases and re-checks the GitHub
`main` head immediately before deploying. If a newer commit has reached `main`,
the older completed CI run is skipped and the newer run owns the release. This
prevents delayed `workflow_run` events from deploying an older commit over a
newer one.

If the post-deploy readiness smoke check fails, the workflow attempts a guarded
rollback to the single image reported by the existing Fly machines. It then
smoke-checks the restored image and still fails the workflow so the release
owner is alerted. If the current app has no single identifiable prior image
(for example, a first deploy or a mixed rollout), no automatic rollback is
attempted; use the manual image rollback below after inspecting the release.

### Manual image rollback (break-glass)

Fly retains the image reference for previous releases. List them before
choosing a known-good image:

```bash
fly releases --app kshetranetra --image
fly deploy --app kshetranetra --image registry.fly.io/kshetranetra:<known-good-tag> --yes
BASE_URL=https://kshetranetra.fly.dev ./scripts/smoke-deploy.sh
```

Do not roll back application code across a destructive database migration
without an approved compatibility plan. Database migrations are forward-only
in the normal release path.

## 7. Verify deployment

```bash
fly status
fly logs
curl --fail https://kshetranetra.fly.dev/api/readyz
BASE_URL=https://kshetranetra.fly.dev ./scripts/smoke-deploy.sh
```

The smoke check must return HTTP 200 with `status: "ready"` and both the
`database` and `migrations` checks set to `ok: true`. The LLM check is
informational and does not block readiness. The script accepts only an HTTPS
origin and rejects credentials, paths, queries, fragments, and redirects so a
release cannot accidentally validate a different host.

## 8. Local production stack (Docker Compose)

For a full stack (Postgres + backend + frontend + Nginx + Redis) on a VPS:

```bash
cp .env.example .env
# Set the production values below. Do not use the development defaults.
# JWT_SECRET=<long-random-secret>
# DB_USER=<database-user>
# DB_PASSWORD=<database-password>
# CORS_ORIGINS=https://app.example.com
# NEXT_PUBLIC_API_URL=https://app.example.com
# NEXT_PUBLIC_WS_URL=wss://app.example.com
# REDIS_PASSWORD=<long-random-secret>

docker compose -f docker-compose.prod.yml up --build -d
curl --fail http://localhost:8000/api/readyz
```

The production Compose file starts a one-shot `migrate` service and only starts
the two-worker `backend` after that service exits successfully. If migration
fails, the backend remains stopped rather than serving an unknown schema.

Generate a self-signed TLS cert for staging:

```bash
mkdir -p nginx/ssl
openssl req -x509 -newkey rsa:4096 \
  -keyout nginx/ssl/key.pem -out nginx/ssl/cert.pem \
  -days 365 -nodes -subj '/CN=localhost'
```

## 9. Release verification checklist

Run the complete local gate before requesting a release:

```bash
./scripts/verify-stack.sh
```

For an offline inner-loop check, the skips must be explicit:
`./scripts/verify-stack.sh --skip-docker --skip-security`. The default command
covers production Compose config, Alembic head/model checks, backend tests,
frontend lint/typecheck/Jest/metadata/build, dependency audits, and the
dependency-free release-entrypoint assertions.

The backup, restore, and staging-load-test launchers are guarded by the same
machine-verifiable assertions used in CI:

```bash
./scripts/tests/test-release-verification.sh

# Recovery rehearsal against a scratch database (never DB_NAME):
./scripts/backup-db.sh --label pre-release
./scripts/verify-restore-drill.sh backups/<latest-backup>.sql.gz

# Staging-only load test; refuses production, local, and non-staging hosts:
LOAD_TEST_ENV=staging \
  BASE_URL=https://api.staging.example.com \
  ./scripts/staging-load-test.sh
```

Record `RESTORE_DRILL_ASSERTION=pass`, the `k6-summary.json` thresholds, and
`DEPLOY_READINESS_ASSERTION=pass` in the release sign-off. The staging load
test must remain opt-in and must never target production.

The repository checks that these launchers are safe and well-formed; it does
not create a backup, contact an uptime provider, page an operator, or prove a
restore by itself. Keep the generated backup/load artifacts outside the Git
history and attach them to the release ticket or private operations store.

## 10. Redis rate limiting

Production startup requires an authenticated `REDIS_URL`. Use `rediss://` for a managed TLS Redis service, for example `rediss://:password@redis.example.com:6380/0`. Passwordless URLs are rejected before the API starts. The local Compose stack derives its private URL from the required `REDIS_PASSWORD`; do not set a plaintext URL there.

For development only, the application can fall back to in-memory limits when Redis is unset. That mode is not valid for production.

## 11. Production configuration checklist

Set secrets with your deployment platform's secret store; never commit them or include them in images.

| Setting | Required when | Notes |
| --- | --- | --- |
| `JWT_SECRET` | Always | Generate at least 32 random bytes; placeholder values are rejected. |
| `DATABASE_URL` or `DB_*` | Always | Use a least-privileged production database user. |
| `REDIS_URL` | Always outside Compose | Authenticated `redis://`/`rediss://` URL; prefer TLS (`rediss`). |
| `REDIS_PASSWORD` | Compose stack | Long random password for the private Redis container. |
| `CORS_ORIGINS` | Always | Comma-separated explicit `https://` browser origins, such as `https://app.example.com`. |
| `NEXT_PUBLIC_API_URL` / `NEXT_PUBLIC_WS_URL` | Compose frontend build | Public HTTPS/WSS endpoints; values are embedded at build time. |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `SMTP_FROM`, `FRONTEND_URL` | Email verification/reset | Configure SPF, DKIM, and DMARC for `SMTP_FROM` before enabling email delivery. |
| `S3_BUCKET`, `S3_ENDPOINT_URL`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY`, `S3_PUBLIC_BASE_URL` | Durable generated media | Supply all values together; keep the bucket private unless the public base URL is intentionally exposed. |
| `METRICS_ENABLED`, `METRICS_SCRAPE_TOKEN` | Prometheus scraping | If enabled in production, a non-empty bearer token is mandatory. |
| `SENTRY_DSN` | Error monitoring | Optional but recommended; store as a secret. |

The production process fails closed when `JWT_SECRET`, authenticated Redis, valid HTTPS CORS origins, or an enabled metrics token is missing. Run this preflight before rollout:

```bash
docker compose -f docker-compose.prod.yml config --quiet
```

## 12. Scaling

```bash
fly scale count 2          # more instances
fly scale vm shared-cpu-2x # larger VM
```

## Troubleshooting

| Issue | Fix |
|-------|-----|
| `JWT_SECRET` missing | `fly secrets set JWT_SECRET=...` |
| DB connection refused | Verify Postgres attach / `DB_HOST` |
| API refuses to start | Check `JWT_SECRET`, authenticated `REDIS_URL`, and HTTPS `CORS_ORIGINS` |
| 429 on all requests | Check Redis credentials and reachability |
| WebSocket failures | Fly supports WebSockets on HTTP services — no extra config needed |
| Deploy fails in CI | Confirm `FLY_API_TOKEN` secret and app name in `fly.toml` |

## 13. Guest session retention (cron)

Prune stale guest wargame sessions with `scripts/prune-guest-sessions.py`:

```bash
# Dry run
python scripts/prune-guest-sessions.py --dry-run --days 30

# Production cron (weekly)
0 3 * * 0 cd /app && python scripts/prune-guest-sessions.py --days 30
```

Tune retention via `GUEST_SESSION_RETENTION_DAYS` (default 30). See [INCIDENT_RUNBOOK.md](./INCIDENT_RUNBOOK.md) and [MONITORING.md](./MONITORING.md).

## Related docs

- [HANDOFF.md](./HANDOFF.md) — local dev and verification
- [MONITORING.md](./MONITORING.md) — `/api/readyz` external monitors
- [SECRET_ROTATION.md](./SECRET_ROTATION.md) — credential rotation
- [ARCHITECTURE.md](./ARCHITECTURE.md) — system overview
- [Phase 7 production plan](./superpowers/plans/2026-06-05-phase-7-production.md)
