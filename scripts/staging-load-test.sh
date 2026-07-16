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
# Inspect the parsed hostname, never the full URL: a path, query string, or
# credential containing "staging" must not make an arbitrary host eligible.
STAGING_HOST="$(python3 - "$BASE_URL" <<'PY'
import sys
from urllib.parse import urlsplit

parsed = urlsplit(sys.argv[1])
if parsed.scheme != "https" or not parsed.hostname:
    raise SystemExit(1)
print(parsed.hostname.lower())
PY
)" || { echo "BASE_URL must be a valid https URL" >&2; exit 2; }
[[ "$STAGING_HOST" =~ (^|[.-])staging([.-]|$) ]] || { echo "BASE_URL hostname must identify a staging environment" >&2; exit 2; }
command -v k6 >/dev/null 2>&1 || { echo "k6 is required (https://grafana.com/docs/k6/latest/set-up/install-k6/)" >&2; exit 127; }

mkdir -p artifacts/load-test
k6 run --summary-export artifacts/load-test/k6-summary.json "$@" scripts/staging-load-test.js
