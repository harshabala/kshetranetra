# Incident runbook (stub)

> **Status:** Operational stub — expand per deployment as on-call processes mature.

## Severity levels

| Level | Examples | Response |
|-------|----------|----------|
| **SEV1** | API down, data loss, auth bypass | Page on-call immediately |
| **SEV2** | `/api/readyz` 503, elevated 5xx, LLM outage blocking play | Investigate within 15 min |
| **SEV3** | Image/video queue backlog, slow turns, single-user errors | Next business day |

## First 15 minutes

1. **Confirm blast radius** — check `/api/readyz`, `/api/livez`, frontend `/api/health`.
2. **Check recent deploys** — GitHub Actions / Fly releases in the last 2 hours.
3. **Inspect logs** — `GET /api/admin/logs/recent` (admin) or platform log drain.
4. **Database** — verify Postgres reachable; run `alembic current` on backend pod.
5. **Redis** (if `REDIS_URL` set) — `redis-cli ping`; rate limits and RQ depend on it.

## Common scenarios

### `/api/readyz` returns 503

| `failed` check | Likely cause | Mitigation |
|----------------|--------------|------------|
| `database` | Postgres down, bad credentials, pool exhausted | Restart DB, verify `DATABASE_URL`, scale pool |
| `migrations` | Deploy ahead of DB migration | Run `alembic upgrade head` |

See [`MONITORING.md`](./MONITORING.md) for external probe setup.

### Wargame turns fail (502)

- Check LLM provider keys and quota (`/api/settings` admin).
- Review `wargame-telemetry` admin page for spike in LLM errors.
- LLM unreachable does **not** fail `readyz` — users may still see 502 on `/decide`.

### Image / video jobs stuck

- Without `REDIS_URL`: jobs are in-process; worker restart loses queue.
- With `REDIS_URL`: ensure RQ worker process is running (`rq worker kshetranetra`).
- Check disk space under generated media paths.

### Mass 429 responses

- Verify Redis for shared rate limits.
- Tune `RATE_LIMIT_*` env vars or identify abusive user via audit log.

## Communication template

```
[SEV?] KshetraNetra — <short title>
Impact: <who / what>
Started: <UTC time>
Status: investigating | mitigated | resolved
Next update: <time>
```

## Post-incident

- [ ] Root cause documented in `docs/CHANGELOG.md` or internal wiki
- [ ] Secrets rotated if exposure suspected — see [`SECRET_ROTATION.md`](./SECRET_ROTATION.md)
- [ ] Monitoring gap closed (new alert or runbook step)

## Contacts (fill in per deployment)

| Role | Contact |
|------|---------|
| Primary on-call | _TBD_ |
| Database / infra | _TBD_ |
| Security | _TBD_ |

## Release verification checklist

Before production promotion:

- [ ] CI Playwright artifact contains the deterministic five-turn curated path,
  nuclear confirmation, AAR, share, and replay.
- [ ] `scripts/verify-restore-drill.sh <backup>` emitted
  `RESTORE_DRILL_ASSERTION=pass` against staging data.
- [ ] Staging k6 summary satisfies the documented p95 and failure thresholds;
  queue peak and provider-cost figures are within the approved budget.
- [ ] Confirm `/api/readyz`, authenticated `/api/metrics`, login, one curated
  turn, AAR, and shared replay manually on the staged release.
- [ ] Archive the CI artifacts and the staging load-test JSON with the release
  ticket before deployment.
