# Secret rotation

Rotate credentials on a schedule and immediately after suspected exposure.

## Rotation cadence (recommended)

| Secret | Env var(s) | Cadence | Notes |
|--------|------------|---------|-------|
| JWT signing key | `JWT_SECRET` | 90 days | Invalidates all sessions — plan maintenance window |
| DB password | `DB_PASSWORD` / `DATABASE_URL` | 90 days | Update connection string + restart backends |
| LLM API keys | `LLM_API_KEY`, provider-specific keys | On leak / 180 days | Supports primary + secondary keys for zero-downtime swap |
| Image / video keys | `IMAGE_API_KEY`, `VIDEO_API_KEY` | On leak / 180 days | |
| Redis | `REDIS_URL` (password in URL) / `REDIS_PASSWORD` (Compose) | 90 days | Production rejects unauthenticated Redis URLs |
| Sentry DSN | `SENTRY_DSN` | On leak | |

## JWT secret rotation (zero-downtime pattern)

1. Generate new secret `JWT_SECRET_NEW`.
2. Deploy backend accepting **both** old and new for verification (requires code change — not yet shipped).
3. Issue new tokens with new secret; wait for `jwt_expiration_hours` TTL.
4. Remove old secret.

**Current MVP:** single `JWT_SECRET` — rotation logs everyone out. Announce maintenance.

## LLM / media API keys

1. Create new key in provider console.
2. Set `*_API_KEY_SECONDARY` (if supported) or update primary in env / settings UI.
3. Deploy / reload config.
4. Revoke old key after error rate is stable for 24h.

## Database password

1. `ALTER USER ... PASSWORD` in Postgres.
2. Update `DATABASE_URL` or `DB_*` in secrets store.
3. Rolling restart of backend workers.
4. Verify `/api/readyz` → 200.

## Redis URL

1. Rotate the Redis ACL/password. Prefer a `rediss://` endpoint for managed Redis.
2. Update `REDIS_URL` on API + RQ workers simultaneously, or `REDIS_PASSWORD` for the Docker Compose stack.
3. Restart the workload and confirm `/api/readyz`, rate limits, and the job queue share the authenticated store.

## Docker production user

`Dockerfile.prod` runs as non-root user `appuser` (uid 1000). Secrets must be injected via env / orchestrator — never baked into image layers.

## After rotation checklist

- [ ] Old credential revoked in provider console
- [ ] Deploy secrets updated (Fly secrets, `.env` on VPS, etc.)
- [ ] `/api/readyz` healthy
- [ ] Smoke test: login → wargame start → decide
- [ ] Audit log reviewed for anomalous access during incident window
