#!/usr/bin/env bash
# Run every check CI runs that does not need Docker or PostGIS, locally.
#
#   scripts/verify-local.sh            # lint, types, unit tests, build, audits
#   scripts/verify-local.sh --e2e      # also the Playwright specs (mocked APIs)
#
# Needs: uv (Python 3.12 is picked from backend/.python-version) and Node 20+.
# For --e2e, a Chromium for Playwright: `npx playwright install chromium`, or
# point PLAYWRIGHT_CHROMIUM_EXECUTABLE at an already-downloaded one.
# Not covered here: Alembic upgrade/downgrade against PostGIS (CI job only)
# and the live LLM smoke (docs/SMOKE_ERRANT_MISSILE.md).
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
RUN_E2E=0
[[ "${1:-}" == "--e2e" ]] && RUN_E2E=1

failures=()
step() {
  local name="$1"
  shift
  echo
  echo "==> $name"
  if "$@"; then
    echo "    ok: $name"
  else
    echo "    FAILED: $name"
    failures+=("$name")
  fi
}

cd "$ROOT"
step "duplicate files" bash scripts/check-duplicate-files.sh

cd "$ROOT/backend"
export TESTING=true
export JWT_SECRET="${JWT_SECRET:-local-verify-jwt-secret-min-32-chars}"
step "backend: uv lock is current" uv lock --check
step "backend: install (dev+prod extras)" uv sync --frozen --extra dev --extra prod
step "backend: ruff" uvx ruff@0.15.22 check .
step "backend: single alembic head" bash -c '[ "$(uv run alembic heads | wc -l | tr -d " ")" = 1 ]'
step "backend: pytest" uv run pytest tests/ -q
step "backend: pip-audit (high/critical fail)" bash -c '
  req="$(mktemp)"; trap "rm -f $req" EXIT
  uv export --frozen --extra dev --extra prod --no-hashes --no-emit-project --format requirements-txt > "$req"
  uvx pip-audit --no-deps --disable-pip -r "$req"'

cd "$ROOT/frontend"
export NEXT_TELEMETRY_DISABLED=1
export NEXT_PUBLIC_API_URL="${NEXT_PUBLIC_API_URL:-http://localhost:8000}"
export NEXT_PUBLIC_WS_URL="${NEXT_PUBLIC_WS_URL:-ws://localhost:8000}"
export BACKEND_URL="${BACKEND_URL:-http://localhost:8000}"
step "frontend: npm ci" npm ci --no-audit --no-fund
step "frontend: lint (no warnings)" npm run lint
step "frontend: typecheck" npm run typecheck
step "frontend: jest" npm test -- --runInBand --forceExit
step "frontend: production build" npm run build
step "frontend: npm audit (production deps)" npm audit --omit=dev --audit-level=high

if [[ "$RUN_E2E" == 1 ]]; then
  # Production server on a private port: `next dev` compiles routes on first
  # visit, which outlasts short assertions, and 3000 may belong to another app.
  port="${PLAYWRIGHT_PORT:-3311}"
  step "frontend: playwright (mocked APIs)" env \
    PLAYWRIGHT_PORT="$port" \
    PLAYWRIGHT_WEB_SERVER_COMMAND="npx next start -p $port" \
    npx playwright test --reporter=line
fi

echo
if [[ ${#failures[@]} -gt 0 ]]; then
  echo "FAILED (${#failures[@]}): ${failures[*]}"
  exit 1
fi
echo "All checks passed."
