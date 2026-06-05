# Phase 7 — Production Hardening (core 2026-06-05)

## Shipped

| Item | Implementation |
|------|----------------|
| Structured logging | `app/logging_setup.py` — JSON logs when `ENVIRONMENT=production` |
| Security headers | `SecurityHeadersMiddleware` — nosniff, DENY frame, HSTS on HTTPS |
| Request tracing | `RequestContextMiddleware` — `X-Request-ID`, access logs |
| Rate limiting | `RateLimitMiddleware` — auth 20/min, API 300/min (disabled when `TESTING=true`) |
| CORS from env | `CORS_ORIGINS` comma-separated |
| Health check | `/api/health` — DB ping, version, environment |
| Sentry (optional) | Init when `SENTRY_DSN` set + `pip install -e ".[prod]"` |
| Prod Compose | `docker-compose.prod.yml` — 2 uvicorn workers, `npm start` |

## Deploy

```bash
cp .env.example .env   # set JWT_SECRET, DB_*, CORS_ORIGINS for your domain
docker compose -f docker-compose.prod.yml up --build
./scripts/docker-smoke.sh
```

## Tail (not in this PR)

- HttpOnly cookie auth
- Nginx TLS termination + certbot
- GitHub Actions deploy to cloud
- Redis-backed rate limits (multi-instance)
- Full Sentry source maps for frontend