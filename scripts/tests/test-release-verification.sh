#!/usr/bin/env bash
# Focused, dependency-free checks for the release verification entrypoints.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/../.." && pwd)"

if [[ ! -x "$ROOT/scripts/verify-restore-drill.sh" ]]; then
  echo "verify-restore-drill.sh must be executable" >&2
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
