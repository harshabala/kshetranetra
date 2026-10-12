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

## JWT secret rotation (zero-downtime)

The backend signs with `JWT_SECRET` and verifies against `JWT_SECRET` first,
then any retired secrets listed in `JWT_SECRET_PREVIOUS` (comma-separated,
verification only, each at least 32 characters in production).

1. Generate a new secret: `python -c "import secrets; print(secrets.token_urlsafe(48))"`.
2. Set `JWT_SECRET_PREVIOUS=<old JWT_SECRET>` and `JWT_SECRET=<new secret>`, then
   deploy. Existing sessions keep working; new logins get tokens signed with the new key.
3. Wait at least `JWT_EXPIRATION_HOURS` (default 24h). Action tokens (password
   reset, email verify) expire sooner.
4. Remove `JWT_SECRET_PREVIOUS` and redeploy. Anything still signed with the old
   key is now rejected.

**Suspected leak:** skip the grace window. Set only the new `JWT_SECRET` (leave
`JWT_SECRET_PREVIOUS` unset); everyone is logged out immediately. Individual
accounts can also be invalidated by bumping their `token_version`.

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
