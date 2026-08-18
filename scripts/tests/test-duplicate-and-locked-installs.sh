#!/usr/bin/env bash
# Focused validation for duplicate artifacts and reproducible dependency installs.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
BACKEND_DOCKERFILE="$ROOT/backend/Dockerfile"
PROD_DOCKERFILE="$ROOT/Dockerfile.prod"
FRONTEND_DOCKERFILE="$ROOT/frontend/Dockerfile"
COMPOSE_FILE="$ROOT/docker-compose.yml"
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

require_regex() {
  local file="$1"
  local pattern="$2"
  local message="$3"

  grep -Eq -- "$pattern" "$file" || fail "$message"
}

require_order() {
  local file="$1"
  local first_pattern="$2"
  local second_pattern="$3"
  local message="$4"
  local first_line
  local second_line

  first_line="$(grep -Enm1 -- "$first_pattern" "$file" | cut -d: -f1 || true)"
  second_line="$(grep -Enm1 -- "$second_pattern" "$file" | cut -d: -f1 || true)"
  [[ -n "$first_line" && -n "$second_line" && "$first_line" -lt "$second_line" ]] || fail "$message"
}

require_ci_job_contains() {
  local job="$1"
  local pattern="$2"
  local message="$3"

  awk -v job="$job" -v pattern="$pattern" '
    $0 == "  " job ":" { in_job = 1; next }
    in_job && $0 ~ /^  [A-Za-z0-9_-]+:/ { in_job = 0 }
    in_job && $0 ~ pattern { found = 1 }
    END { exit !found }
  ' "$CI_FILE" || fail "$message"
}

require_ci_job_absent() {
  local job="$1"
  local pattern="$2"
  local message="$3"

  if awk -v job="$job" -v pattern="$pattern" '
    $0 == "  " job ":" { in_job = 1; next }
    in_job && $0 ~ /^  [A-Za-z0-9_-]+:/ { in_job = 0 }
    in_job && $0 ~ pattern { found = 1 }
    END { exit !found }
  ' "$CI_FILE"; then
    fail "$message"
  fi
}

require_ci_job_order() {
  local job="$1"
  local first_pattern="$2"
  local second_pattern="$3"
  local message="$4"

  awk -v job="$job" -v first_pattern="$first_pattern" -v second_pattern="$second_pattern" '
    $0 == "  " job ":" { in_job = 1; next }
    in_job && $0 ~ /^  [A-Za-z0-9_-]+:/ { in_job = 0 }
    in_job && !saw_first && $0 ~ first_pattern { saw_first = 1; next }
    in_job && saw_first && $0 ~ second_pattern { found = 1 }
    END { exit !(saw_first && found) }
  ' "$CI_FILE" || fail "$message"
}

require_compose_service_contains() {
  local service="$1"
  local pattern="$2"
  local message="$3"

  awk -v service="$service" -v pattern="$pattern" '
    $0 == "  " service ":" { in_service = 1; next }
    in_service && $0 ~ /^  [A-Za-z0-9_-]+:/ { in_service = 0 }
    in_service && $0 ~ pattern { found = 1 }
    END { exit !found }
  ' "$COMPOSE_FILE" || fail "$message"
}

[[ ! -e "$DUPLICATE_FILE" ]] || fail "ignored duplicate artifact still exists: $DUPLICATE_FILE"
bash "$ROOT/scripts/check-duplicate-files.sh" || fail "duplicate-file check failed"

require_regex "$COMPOSE_FILE" \
  '^[[:space:]]*-[[:space:]]+[.]/backend:/app[[:space:]]*$' \
  "dev backend must retain the live source bind mount"
require_regex "$COMPOSE_FILE" \
  '^[[:space:]]*-[[:space:]]+/app/[.]venv[[:space:]]*$' \
  "dev backend must preserve the image uv environment"
require_order "$COMPOSE_FILE" \
  '^[[:space:]]*-[[:space:]]+[.]/backend:/app[[:space:]]*$' \
  '^[[:space:]]*-[[:space:]]+/app/[.]venv[[:space:]]*$' \
  "dev uv environment volume must overlay the source bind mount"
require_regex "$CI_FILE" '^  workflow_dispatch:[[:space:]]*$' \
  "CI must expose workflow_dispatch for the manual gm_eval job"

require_ci_job_contains backend 'run:[[:space:]]*(bash[[:space:]]+)?scripts/tests/test-duplicate-and-locked-installs[.]sh' \
  "normal backend CI job must invoke the focused duplicate and lock validation"
require_ci_job_absent backend 'ollama/ollama:' \
  "normal backend CI job must not start the Ollama eval service"
require_ci_job_absent backend '/api/pull' \
  "normal backend CI job must not run the Ollama model pull"
require_ci_job_order gm_eval 'uv lock --check' 'uv sync --frozen --extra dev' \
  "gm_eval must check uv.lock before the frozen sync"
require_ci_job_contains gm_eval 'image:[[:space:]]+ollama/ollama:[^[:space:]]+' \
  "gm_eval must provide a pinned Ollama service image"
require_ci_job_contains gm_eval '11434:11434' \
  "gm_eval must expose the Ollama service to the runner"
require_ci_job_contains gm_eval 'LLM_BASE_URL:[[:space:]]+http://127[.]0[.]0[.]1:11434' \
  "gm_eval must point the LLM client at the Ollama service"
require_ci_job_contains gm_eval '/api/tags' \
  "gm_eval must wait for Ollama readiness"
require_ci_job_contains gm_eval '/api/pull' \
  "gm_eval must pull the configured Ollama model"
require_ci_job_contains gm_eval 'llama3[.]1' \
  "gm_eval Ollama setup must use the configured llama3.1 model"
require_ci_job_order gm_eval '/api/pull' 'uv run pytest tests/eval/test_gm_eval_live[.]py' \
  "gm_eval must prepare Ollama before starting the live evaluation"

require_regex "$FRONTEND_DOCKERFILE" \
  '^FROM[[:space:]]+node:20-slim[[:space:]]+AS[[:space:]]+development[[:space:]]*$' \
  "frontend Dockerfile must define a development stage"
require_order "$FRONTEND_DOCKERFILE" \
  '^FROM[[:space:]]+node:20-slim[[:space:]]+AS[[:space:]]+development[[:space:]]*$' \
  '^COPY[[:space:]]+--from=deps[[:space:]]+/app/node_modules[[:space:]]+[.]/node_modules[[:space:]]*$' \
  "frontend development stage must retain dependencies from npm ci"
require_compose_service_contains frontend 'target:[[:space:]]+development' \
  "dev frontend service must build the development stage"

require_regex "$BACKEND_DOCKERFILE" \
  '^COPY[[:space:]]+pyproject[.]toml[[:space:]]+uv[.]lock[[:space:]]+[.]/[[:space:]]*$' \
  "backend Dockerfile must copy the committed uv.lock"
require_regex "$BACKEND_DOCKERFILE" \
  '^RUN[[:space:]]+uv[[:space:]]+sync[[:space:]]+--frozen[[:space:]]+--no-install-project[[:space:]]+--extra[[:space:]]+dev[[:space:]]*$' \
  "backend Dockerfile must install locked dependencies before copying source"
require_regex "$BACKEND_DOCKERFILE" \
  '^RUN[[:space:]]+uv[[:space:]]+sync[[:space:]]+--frozen[[:space:]]+--extra[[:space:]]+dev[[:space:]]*$' \
  "backend Dockerfile must install the dev extra with frozen uv sync"
require_fixed "$BACKEND_DOCKERFILE" 'ENV PATH="/app/.venv/bin:$PATH"' \
  "backend Dockerfile must expose the uv-managed environment at runtime"
require_order "$BACKEND_DOCKERFILE" \
  '^RUN[[:space:]]+uv sync[[:space:]]+--frozen[[:space:]]+--no-install-project[[:space:]]+--extra[[:space:]]+dev[[:space:]]*$' \
  '^COPY[[:space:]]+\.[[:space:]]+\.[[:space:]]*$' \
  "backend dependency sync must precede the full source copy"
require_order "$BACKEND_DOCKERFILE" \
  '^COPY[[:space:]]+\.[[:space:]]+\.[[:space:]]*$' \
  '^RUN[[:space:]]+uv sync[[:space:]]+--frozen[[:space:]]+--extra[[:space:]]+dev[[:space:]]*$' \
  "backend source copy must precede the final project sync"

require_regex "$PROD_DOCKERFILE" \
  '^COPY[[:space:]]+backend/pyproject[.]toml[[:space:]]+backend/uv[.]lock[[:space:]]+[.]/[[:space:]]*$' \
  "production Dockerfile must copy the committed uv.lock"
require_regex "$PROD_DOCKERFILE" \
  '^RUN[[:space:]]+uv[[:space:]]+sync[[:space:]]+--frozen[[:space:]]+--no-install-project[[:space:]]+--extra[[:space:]]+prod[[:space:]]*$' \
  "production Dockerfile must install locked dependencies before copying source"
require_regex "$PROD_DOCKERFILE" \
  '^RUN[[:space:]]+uv[[:space:]]+sync[[:space:]]+--frozen[[:space:]]+--extra[[:space:]]+prod[[:space:]]*$' \
  "production Dockerfile must install the prod extra with frozen uv sync"
require_fixed "$PROD_DOCKERFILE" 'ENV PATH="/app/.venv/bin:$PATH"' \
  "production Dockerfile must expose the uv-managed environment at runtime"
require_order "$PROD_DOCKERFILE" \
  '^RUN[[:space:]]+uv sync[[:space:]]+--frozen[[:space:]]+--no-install-project[[:space:]]+--extra[[:space:]]+prod[[:space:]]*$' \
  '^COPY[[:space:]]+backend/[[:space:]]+\.[[:space:]]*$' \
  "production dependency sync must precede the full source copy"
require_order "$PROD_DOCKERFILE" \
  '^COPY[[:space:]]+backend/[[:space:]]+\.[[:space:]]*$' \
  '^RUN[[:space:]]+uv sync[[:space:]]+--frozen[[:space:]]+--extra[[:space:]]+prod[[:space:]]*$' \
  "production source copy must precede the final project sync"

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
