#!/usr/bin/env bash
# Guarded k6 launcher. It is deliberately impossible to run against dev/prod.
set -euo pipefail

if [[ "${LOAD_TEST_ENV:-}" != "staging" ]]; then
  echo "Refusing load test: set LOAD_TEST_ENV=staging." >&2
  exit 2
fi

if [[ "${1:-}" == "--help" ]]; then
  cat <<'EOF'
Usage: LOAD_TEST_ENV=staging BASE_URL=https://staging.example.com \\
  scripts/staging-load-test.sh [k6 options]

Required: LOAD_TEST_ENV=staging, BASE_URL with a staging hostname, and k6.
Optional: METRICS_TOKEN (Bearer token for /api/metrics), QUEUE_DEPTH_URL and
PROVIDER_COST_URL (JSON endpoints exposing {queue_depth} and {cost_usd}).
Artifacts are written to artifacts/load-test/.
EOF
  exit 0
fi

BASE_URL="${BASE_URL:-}"
[[ "$BASE_URL" =~ ^https:// ]] || { echo "BASE_URL must be an https staging URL" >&2; exit 2; }
[[ "$BASE_URL" =~ staging ]] || { echo "BASE_URL hostname must contain 'staging'" >&2; exit 2; }
command -v k6 >/dev/null 2>&1 || { echo "k6 is required (https://grafana.com/docs/k6/latest/set-up/install-k6/)" >&2; exit 127; }

mkdir -p artifacts/load-test
k6 run --summary-export artifacts/load-test/k6-summary.json "$@" scripts/staging-load-test.js
