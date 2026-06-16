# External monitoring — `/api/readyz`

KshetraNetra exposes Kubernetes-style health probes on the backend API.

| Endpoint | Purpose | Expected |
|----------|---------|----------|
| `GET /api/livez` | Process liveness | Always **200** when uvicorn is up |
| `GET /api/readyz` | Readiness (DB + migrations) | **200** when ready, **503** when not |

`readyz` never returns 503 solely because the LLM provider is unreachable — LLM status is informational only.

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