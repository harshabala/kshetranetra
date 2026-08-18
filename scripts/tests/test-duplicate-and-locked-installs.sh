#!/usr/bin/env bash
# Focused validation for duplicate artifacts and reproducible dependency installs.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
BACKEND_DOCKERFILE="$ROOT/backend/Dockerfile"
PROD_DOCKERFILE="$ROOT/Dockerfile.prod"
FRONTEND_DOCKERFILE="$ROOT/frontend/Dockerfile"
CI_FILE="$ROOT/.github/workflows/ci.yml"
DUPLICATE_FILE="$ROOT/backend/app/services/red_cell 2.py"

fail() {
  echo "duplicate and locked install validation failed: $*" >&2
  exit 1
}

require_fixed() {
  local file="$1"
  local needle="$2"
  local message="$3"

  grep -Fq -- "$needle" "$file" || fail "$message"
}

[[ ! -e "$DUPLICATE_FILE" ]] || fail "ignored duplicate artifact still exists: $DUPLICATE_FILE"
bash "$ROOT/scripts/check-duplicate-files.sh" || fail "duplicate-file check failed"

require_fixed "$BACKEND_DOCKERFILE" 'COPY pyproject.toml uv.lock ./' \
  "backend Dockerfile must copy the committed uv.lock"
require_fixed "$BACKEND_DOCKERFILE" 'RUN uv sync --frozen --extra dev' \
  "backend Dockerfile must install the dev extra with frozen uv sync"
require_fixed "$BACKEND_DOCKERFILE" 'ENV PATH="/app/.venv/bin:$PATH"' \
  "backend Dockerfile must expose the uv-managed environment at runtime"

require_fixed "$PROD_DOCKERFILE" 'COPY backend/pyproject.toml backend/uv.lock ./' \
  "production Dockerfile must copy the committed uv.lock"
require_fixed "$PROD_DOCKERFILE" 'RUN uv sync --frozen --extra prod' \
  "production Dockerfile must install the prod extra with frozen uv sync"
require_fixed "$PROD_DOCKERFILE" 'ENV PATH="/app/.venv/bin:$PATH"' \
  "production Dockerfile must expose the uv-managed environment at runtime"

require_fixed "$FRONTEND_DOCKERFILE" 'RUN npm ci' \
  "frontend Dockerfile must preserve npm ci"
require_fixed "$CI_FILE" 'uv lock --check' \
  "CI must fail when pyproject.toml and uv.lock drift"
require_fixed "$CI_FILE" 'uv sync --frozen --extra dev' \
  "CI must install backend dependencies from the frozen lockfile"

if grep -Fq 'uv pip install -e ".[dev]"' "$CI_FILE"; then
  fail "CI must not install backend dependencies directly from pyproject.toml"
fi

echo "duplicate and locked install validation passed"
