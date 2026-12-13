# Secret rotation

Rotate credentials on a schedule and immediately after suspected exposure.

## Known exposure in git history (action required)

A real LLM provider API key was committed once and is still readable in this
repository's public git history:

| Item | Detail |
|------|--------|
| File | `backend/data/llm_runtime_config.json` (field `api_key_primary`) |
| Added in | commit `bc4052b` (2026-06-08, "fix(wargame): composer Scene generation + guest auth on /play") |
| Removed in | commit `7dc6b69` (2026-06-08); the file is not tracked at `HEAD` |
| Now | the file is listed in `.gitignore` (along with every `backend/data/*_runtime_config.json`); only `*.example.json` templates are tracked |
| History | **not rewritten.** Anyone can still check out `bc4052b` and read the key |

Removing the file from `HEAD` does not make the key safe. The only fix is to
**revoke that key in the provider's console and issue a new one** (steps in
[LLM / media API keys](#llm--media-api-keys) below). Treat it as compromised
whether or not it has been used since. Until the owner confirms the key is
revoked, this item stays open.

How the file comes back: with `PERSIST_KEYS_TO_DISK` unset, local development
writes keys saved in **Settings → Simulation Engine** to
`backend/data/llm_runtime_config.json` in plain text. It is gitignored; never
force-add it. Production (`ENVIRONMENT=production`) defaults to keeping keys in env or in
Postgres, encrypted with `SETTINGS_ENCRYPTION_KEY`, not on disk (unless
`PERSIST_KEYS_TO_DISK=true` is set explicitly).

## Rotation cadence (recommended)

| Secret | Env var(s) | Cadence | Notes |
|--------|------------|---------|-------|
| JWT signing key | `JWT_SECRET` | 90 days | Invalidates all sessions — plan maintenance window |
| DB password | `DB_PASSWORD` / `DATABASE_URL` | 90 days | Update connection string + restart backends |
| LLM API keys | `LLM_API_KEY`, provider-specific keys (e.g. `GEMINI_API_KEY`) | On leak / 180 days | Settings UI holds a primary and a secondary key for a zero-downtime swap |
| Image / video keys | `IMAGE_API_KEY`, `VIDEO_API_KEY` | On leak / 180 days | |
| Settings encryption key | `SETTINGS_ENCRYPTION_KEY` | On leak | Fernet key for provider keys stored in Postgres; after changing it, re-enter provider keys in Settings |
| Metrics scrape token | `METRICS_SCRAPE_TOKEN` | On leak | Update the Prometheus scraper at the same time |
| SMTP password | `SMTP_PASSWORD` | On leak / provider policy | |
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
2. Put the new key in the **secondary** slot in Settings → Simulation Engine
   (admin only), or replace `LLM_API_KEY` / the provider-specific env var.
3. Deploy / reload config; then promote the new key to primary.
4. Revoke old key after error rate is stable for 24h.
   For a **leaked** key (see the section at the top), revoke it immediately
   instead of waiting.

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
