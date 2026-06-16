# KshetraNetra — Production Deployment

This guide covers deploying the KshetraNetra backend to [Fly.io](https://fly.io). The frontend can be deployed separately (e.g. Vercel) or served via the production Docker Compose stack with Nginx.

## Prerequisites

- [flyctl](https://fly.io/docs/hands-on/install-flyctl/) installed
- A Fly.io account (`fly auth signup` or `fly auth login`)
- PostgreSQL (Fly Postgres or external)
- Optional: Redis for shared rate limiting across workers/instances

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

**Optional (monitoring & rate limits):**

```bash
fly secrets set \
  SENTRY_DSN=https://...@sentry.io/... \
  REDIS_URL=redis://your-redis-host:6379/0 \
  RATE_LIMIT_AUTH_PER_MINUTE=20 \
  RATE_LIMIT_API_PER_MINUTE=300
```

List current secrets (values are hidden):

```bash
fly secrets list
```

## 6. Deploy

### Manual deploy

```bash
fly deploy
```

### CI deploy (GitHub Actions)

Pushes to `main` trigger `.github/workflows/deploy.yml` when `FLY_API_TOKEN` is configured:

1. Generate a deploy token: `fly tokens create deploy -x 999999h`
2. Add it as a GitHub repository secret: **Settings → Secrets → `FLY_API_TOKEN`**
3. Push to `main` — the workflow runs `flyctl deploy --remote-only`

## 7. Verify deployment

```bash
fly status
fly logs
curl https://kshetranetra.fly.dev/api/health
```

Expected health response includes `status`, `database`, `version`, and `environment`.

## 8. Local production stack (Docker Compose)

For a full stack (Postgres + backend + frontend + Nginx + Redis) on a VPS:

```bash
cp .env.example .env
# Edit .env: JWT_SECRET, DB_*, CORS_ORIGINS, REDIS_URL=redis://redis:6379/0

docker compose -f docker-compose.prod.yml up --build -d
./scripts/docker-smoke.sh
```

Generate a self-signed TLS cert for staging:

```bash
mkdir -p nginx/ssl
openssl req -x509 -newkey rsa:4096 \
  -keyout nginx/ssl/key.pem -out nginx/ssl/cert.pem \
  -days 365 -nodes -subj '/CN=localhost'
```

## 9. Redis rate limiting

When `REDIS_URL` is set, rate limits are shared across all uvicorn workers and Fly instances. Without Redis, the backend falls back to in-memory limits (single-process only).

In `docker-compose.prod.yml`, Redis is included and the backend receives `REDIS_URL=redis://redis:6379/0`.

## 10. Scaling

```bash
fly scale count 2          # more instances
fly scale vm shared-cpu-2x # larger VM
```

## Troubleshooting

| Issue | Fix |
|-------|-----|
| `JWT_SECRET` missing | `fly secrets set JWT_SECRET=...` |
| DB connection refused | Verify Postgres attach / `DB_HOST` |
| 429 on all requests | Check `REDIS_URL`; ensure Redis is reachable |
| WebSocket failures | Fly supports WebSockets on HTTP services — no extra config needed |
| Deploy fails in CI | Confirm `FLY_API_TOKEN` secret and app name in `fly.toml` |

## 10. Guest session retention (cron)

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