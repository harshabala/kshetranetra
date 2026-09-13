# External monitoring — `/api/readyz`

KshetraNetra exposes Kubernetes-style health probes on the backend API.

> **Implementation versus sign-off:** The probes and application metrics route
> are implemented and tested in the repository. An external uptime check,
> alert destination, escalation policy, and a successful alert exercise still
> have to be configured for the actual staging/production host.

| Endpoint | Purpose | Expected |
|----------|---------|----------|
| `GET /api/livez` | Process liveness | Always **200** when uvicorn is up |
| `GET /api/readyz` | Readiness (DB + migrations) | **200** when ready, **503** when not |

`readyz` never returns 503 solely because the LLM provider is unreachable — LLM status is informational only.
If the migration check cannot determine schema currency, readiness fails closed
with HTTP 503 and includes `"migrations"` in `failed`; inspect the application
logs for the underlying error before routing traffic again.

## Response shape (`/api/readyz`)

```json
{
  "status": "ready",
  "checks": {
    "database": { "ok": true },
    "migrations": { "ok": true },
    "llm": { "reachable": false, "provider": "ollama", "error": "..." }
  },
  "failed": []
}
```

When not ready, `status` is `"not_ready"`, HTTP status is **503**, and `failed` lists check keys (e.g. `["database"]`).

## Uptime monitor setup

### 1. Healthchecks.io (or similar)

1. Create an HTTP check pointing at `https://<your-host>/api/readyz`.
2. Interval: **60s** (or 30s for production).
3. Alert on: non-2xx, timeout (>10s), or keyword missing `"ready"`.
4. Grace period: 2–3 failures before paging.

### 2. Fly.io / load balancer

- Configure HTTP health check path: `/api/readyz`
- Success codes: `200`
- Failure codes: `503`
- Interval: 15s, timeout: 5s

### 3. Prometheus / Grafana (optional)

If you scrape application metrics (`/metrics` when enabled), add an alert:

```promql
probe_success{job="kshetranetra-readyz"} == 0
```

Use [blackbox_exporter](https://github.com/prometheus/blackbox_exporter) to probe `/api/readyz` externally.

## Required production alert coverage

Before promotion, record the monitor URL, alert destination, on-call owner,
and test timestamp for each of these signals:

- readiness/liveness failure or repeated timeout;
- elevated HTTP 5xx and resolve latency;
- Redis/queue backlog and provider failure rate;
- estimated LLM/image/video spend crossing the approved threshold.

The `/metrics` endpoint is disabled unless `METRICS_ENABLED=true`. In
production it requires `Authorization: Bearer <METRICS_SCRAPE_TOKEN>`; never
make the scrape token part of a browser request or a public dashboard URL.

## Runbook cross-links

- Incident response: [`INCIDENT_RUNBOOK.md`](./INCIDENT_RUNBOOK.md)
- Deploy & Redis: [`DEPLOY.md`](./DEPLOY.md)
- Secret rotation: [`SECRET_ROTATION.md`](./SECRET_ROTATION.md)

## Local verification

```bash
curl -sS http://localhost:8000/api/readyz | jq .
curl -sS -o /dev/null -w "%{http_code}\n" http://localhost:8000/api/readyz
```

Simulate DB failure: stop Postgres and confirm `503` with `"failed": ["database"]`.

## Staging load test (release gate)

Load tests are intentionally opt-in and staging-only. The launcher refuses any
environment except `LOAD_TEST_ENV=staging` and requires an HTTPS URL whose host
contains `staging`; it cannot be pointed at production or a local environment.

```bash
LOAD_TEST_ENV=staging \\
BASE_URL=https://api.staging.example.com \\
METRICS_TOKEN="$STAGING_METRICS_TOKEN" \\
QUEUE_DEPTH_URL=https://ops.staging.example.com/load-test/queue-depth \\
PROVIDER_COST_URL=https://ops.staging.example.com/load-test/provider-cost \\
./scripts/staging-load-test.sh
```

The k6 artifact at `artifacts/load-test/k6-summary.json` records:

- `resolve_latency` p95 (release threshold: under 5 seconds)
- `resolve_failures` (release threshold: under 2%)
- sampled `queue_depth` and `provider_cost_usd` when the staging-only ops
  endpoints are supplied

`STAGING_RESOLVE_URL` may point to a deterministic, non-persisting fixture
endpoint. Do not point it at a live game mutation endpoint. Record the artifact,
provider budget, queue peak, and run window in the release sign-off.
