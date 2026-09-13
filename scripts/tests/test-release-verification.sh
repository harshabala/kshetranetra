#!/usr/bin/env bash
# Focused, dependency-free checks for the release verification entrypoints.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/../.." && pwd)"

if [[ ! -x "$ROOT/scripts/verify-restore-drill.sh" ]]; then
  echo "verify-restore-drill.sh must be executable" >&2
  exit 1
fi

if [[ ! -x "$ROOT/scripts/smoke-deploy.sh" ]]; then
  echo "smoke-deploy.sh must be executable" >&2
  exit 1
fi

if BASE_URL=http://localhost:8000 "$ROOT/scripts/smoke-deploy.sh" >/dev/null 2>&1; then
  echo "smoke-deploy.sh must require an HTTPS origin" >&2
  exit 1
fi

if BASE_URL=https://example.com/api "$ROOT/scripts/smoke-deploy.sh" >/dev/null 2>&1; then
  echo "smoke-deploy.sh must reject a URL containing a path" >&2
  exit 1
fi

if ! rg -q "DEPLOY_READINESS_ASSERTION=pass" "$ROOT/scripts/smoke-deploy.sh"; then
  echo "smoke-deploy.sh must expose a machine-readable readiness assertion" >&2
  exit 1
fi

if rg -q "alembic upgrade head.*uvicorn|uvicorn.*alembic upgrade head" \
  "$ROOT/Dockerfile.prod" "$ROOT/docker-compose.prod.yml"; then
  echo "production application startup must not race Alembic migrations" >&2
  exit 1
fi

if ! awk '/^COPY backend\/ \./ { copy = NR } /uv pip install --system -e/ { install = NR } END { exit !(copy > 0 && install > copy) }' \
  "$ROOT/Dockerfile.prod"; then
  echo "Dockerfile.prod must copy backend sources before package installation" >&2
  exit 1
fi

if ! rg -q 'release_command = "alembic upgrade head"' "$ROOT/fly.toml"; then
  echo "Fly deployment must define a one-shot migration release command" >&2
  exit 1
fi

if ! rg -q 'condition: service_completed_successfully' "$ROOT/docker-compose.prod.yml"; then
  echo "production Compose backend must depend on a successful migrate service" >&2
  exit 1
fi

if LOAD_TEST_ENV=development "$ROOT/scripts/staging-load-test.sh" --help >/dev/null 2>&1; then
  echo "staging-load-test.sh must refuse a non-staging environment" >&2
  exit 1
fi

if ! LOAD_TEST_ENV=staging "$ROOT/scripts/staging-load-test.sh" --help >/dev/null 2>&1; then
  echo "staging-load-test.sh must expose safe usage when staging is selected" >&2
  exit 1
fi

if LOAD_TEST_ENV=staging BASE_URL=https://production.example.com/staging "$ROOT/scripts/staging-load-test.sh" >/dev/null 2>&1; then
  echo "staging-load-test.sh must validate the parsed hostname, not URL text" >&2
  exit 1
fi

if LOAD_TEST_ENV=staging BASE_URL=https://staging@production.example.com "$ROOT/scripts/staging-load-test.sh" >/dev/null 2>&1; then
  echo "staging-load-test.sh must not accept staging in URL credentials" >&2
  exit 1
fi

if ! rg -q "new Rate\\('resolve_failures'\\)" "$ROOT/scripts/staging-load-test.js"; then
  echo "staging load test must use a Rate for failure-ratio thresholding" >&2
  exit 1
fi

echo "release verification entrypoint checks passed"
