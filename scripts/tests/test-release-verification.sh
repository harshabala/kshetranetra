#!/usr/bin/env bash
# Focused, dependency-free checks for the release verification entrypoints.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
DEPLOY_WORKFLOW="$ROOT/.github/workflows/deploy.yml"
CI_WORKFLOW="$ROOT/.github/workflows/ci.yml"
DOCKERIGNORE="$ROOT/.dockerignore"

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

for invalid_url in \
  "https://example.com?check=ready" \
  "https://example.com#ready" \
  "https://smoke@example.com" \
  "https://example.com:invalid"; do
  if BASE_URL="$invalid_url" "$ROOT/scripts/smoke-deploy.sh" >/dev/null 2>&1; then
    echo "smoke-deploy.sh must reject a non-origin URL: $invalid_url" >&2
    exit 1
  fi
done

if ! rg -q "DEPLOY_READINESS_ASSERTION=pass" "$ROOT/scripts/smoke-deploy.sh"; then
  echo "smoke-deploy.sh must expose a machine-readable readiness assertion" >&2
  exit 1
fi

if rg -q -- "--location" "$ROOT/scripts/smoke-deploy.sh"; then
  echo "smoke-deploy.sh must not follow unvalidated redirects" >&2
  exit 1
fi

if ! rg -Fq -- "--proto '=https'" "$ROOT/scripts/smoke-deploy.sh" || \
   ! rg -Fq -- "--max-redirs 0" "$ROOT/scripts/smoke-deploy.sh"; then
  echo "smoke-deploy.sh must enforce HTTPS and reject redirects" >&2
  exit 1
fi

for required_pattern in \
  "github.event.workflow_run.event == 'push'" \
  "github.event.workflow_run.head_repository.full_name == github.repository" \
  "cancel-in-progress: false" \
  "gh api" \
  "steps.smoke.outcome == 'failure'" \
  "flyctl deploy --app \"\$FLY_APP\" --image"; do
  if ! rg -Fq -- "$required_pattern" "$DEPLOY_WORKFLOW"; then
    echo "deploy workflow is missing release guard: $required_pattern" >&2
    exit 1
  fi
done

if ! rg -q "npm run build" "$CI_WORKFLOW"; then
  echo "CI must validate the frontend production build" >&2
  exit 1
fi

for ignored_pattern in '**/data/*_runtime_config.json' '**/backups/' '**/*.pem' '**/*.key'; do
  if ! rg -Fq -- "$ignored_pattern" "$DOCKERIGNORE"; then
    echo "Docker build context must ignore runtime secret/generated path: $ignored_pattern" >&2
    exit 1
  fi
done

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
