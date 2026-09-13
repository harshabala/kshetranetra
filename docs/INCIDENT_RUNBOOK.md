# Incident runbook

> **Status (2026-09-13):** Code-level procedures and guarded recovery
> entrypoints are documented. The deployment owner must fill contacts, alert
> destinations, service-specific credentials, and the first staging exercise;
> this document does not by itself establish an on-call service.

## Severity levels

| Level | Examples | Response |
|-------|----------|----------|
| **SEV1** | API down, data loss, auth bypass | Page on-call immediately |
| **SEV2** | `/api/readyz` 503, elevated 5xx, LLM outage blocking play | Investigate within 15 min |
| **SEV3** | Image/video queue backlog, slow turns, single-user errors | Next business day |

## First 15 minutes

1. **Declare and timestamp the incident** — name the responder, severity, and
   affected release; avoid putting secrets or learner reflections in chat/logs.
2. **Confirm blast radius** — check the public frontend, `/api/livez`, and
   `/api/readyz`. Readiness 503 means traffic should be held from that instance;
   it is not proof that the LLM provider is healthy.
3. **Check recent deploys** — review GitHub Actions and Fly releases in the last
   two hours. If the incident follows a release, use the guarded rollback in
   `docs/DEPLOY.md` and preserve the failed smoke output.
4. **Inspect logs and metrics** — use the platform log drain or the authenticated
   admin log view; use `/api/metrics` only with its bearer token. Do not paste
   full prompts, keys, tokens, or learner free-text into the incident record.
5. **Check dependencies** — verify Postgres connectivity/migration currency,
   Redis reachability/worker health, provider quotas, and object-storage status.
   Record which dependency is failing before restarting anything.

## Common scenarios

### `/api/readyz` returns 503

| `failed` check | Likely cause | Mitigation |
|----------------|--------------|------------|
| `database` | Postgres down, bad credentials, pool exhausted | Restart DB, verify `DATABASE_URL`, scale pool |
| `migrations` | Deploy ahead of DB migration | Run `alembic upgrade head` |

See [`MONITORING.md`](./MONITORING.md) for external probe setup.

Do not bypass the migration check by routing traffic to an instance with an
unknown schema. In a multi-instance deployment, run the configured release
migration step once, then wait for readiness on every instance.

### Wargame turns fail (502)

- Check LLM provider keys, quota, fallback configuration, and provider policy
  (`/api/settings` for an authenticated admin).
- Review the wargame telemetry/admin log views for provider and serialization
  failures; correlate by request/session ID where available.
- LLM unreachable does **not** fail `readyz`. A turn may return a documented
  degraded/retryable response while preserving the persisted session; do not
  ask the learner to start a duplicate session until the original status is
  checked.

### Learning check or AAR data appears wrong

- Confirm the requester owns the session; admin access must not be used to
  inspect an individual learner's reflection or answer.
- Re-fetch the learning-check endpoint after a conflict/retry response. The
  server-owned result is authoritative; never score from client state.
- If authored answer metadata appears in a learner-facing response, stop the
  release, capture only the endpoint/status (not the payload), and escalate as
  a privacy incident.

### Image / video jobs stuck

- Without `REDIS_URL`: jobs are in-process; worker restart loses queue.
- With `REDIS_URL`: ensure RQ worker process is running (`rq worker kshetranetra`).
- Check disk space under generated media paths.

If media is optional for the release, disable the affected provider/feature and
let the wargame continue with its designed unavailable-art state. Do not retry
unboundedly or raise per-user caps during an incident.

### Mass 429 responses

- Verify Redis for shared rate limits.
- Tune `RATE_LIMIT_*` env vars or identify abusive user via audit log.

Do not delete usage rows or disable Redis limits as an emergency shortcut.
Capture the UTC window, affected endpoint, and provider-cost signal first.

### Suspected data loss or database corruption

1. Stop writers or enable the approved maintenance mode; announce the window.
2. Take a fresh backup before attempting restore.
3. Restore only into a scratch database first with
   `scripts/verify-restore-drill.sh` and retain
   `RESTORE_DRILL_ASSERTION=pass`.
4. Promote a managed snapshot or restore production only with explicit owner
   authorization and a recorded recovery point/objective.
5. Run `/api/readyz`, an authenticated read path, and the curated smoke journey
   before reopening traffic. See [`BACKUP_RESTORE.md`](./BACKUP_RESTORE.md).

## Communication template

```
[SEV?] KshetraNetra — <short title>
Impact: <who / what>
Started: <UTC time>
Status: investigating | mitigated | resolved
Next update: <time>
```

## Post-incident

- [ ] Root cause, impact, timeline, recovery point, and user communication
  documented in `docs/CHANGELOG.md` or the internal incident system
- [ ] Secrets rotated if exposure suspected — see [`SECRET_ROTATION.md`](./SECRET_ROTATION.md)
- [ ] Privacy review completed if account/export/learning data was involved
- [ ] Monitoring gap closed (new alert or runbook step)
- [ ] Follow-up owner and due date recorded; do not close the incident on a
  deploy-only workaround

## Contacts (fill in per deployment)

| Role | Contact |
|------|---------|
| Primary on-call | _TBD_ |
| Database / infra | _TBD_ |
| Security | _TBD_ |

## Release verification checklist

Before production promotion:

- [ ] CI/local Playwright artifacts contain the deterministic three-decision
  private-beta path, nuclear confirmation, AAR, learning check, share, and
  replay.
- [ ] `scripts/verify-restore-drill.sh <backup>` emitted
  `RESTORE_DRILL_ASSERTION=pass` against staging data.
- [ ] Staging k6 summary satisfies the documented p95 and failure thresholds;
  queue peak and provider-cost figures are within the approved budget.
- [ ] Confirm `/api/readyz`, authenticated `/api/metrics`, login, one curated
  turn, AAR, and shared replay manually on the staged release.
- [ ] Archive the CI artifacts and the staging load-test JSON with the release
  ticket before deployment.
