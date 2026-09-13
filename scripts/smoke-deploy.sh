#!/usr/bin/env bash
# Verify that a deployed backend is ready to serve traffic.
# This is intentionally read-only and safe to run repeatedly after a release.
set -euo pipefail

BASE_URL="${BASE_URL:-}"
CURL_TIMEOUT="${CURL_TIMEOUT:-15}"
CURL_RETRIES="${CURL_RETRIES:-6}"
CURL_RETRY_DELAY="${CURL_RETRY_DELAY:-5}"

if [[ -z "$BASE_URL" ]]; then
  echo "BASE_URL is required (for example, https://kshetranetra.fly.dev)" >&2
  exit 2
fi

if [[ ! "$BASE_URL" =~ ^https://[^/]+/?$ ]]; then
  echo "BASE_URL must be an https origin without a path: $BASE_URL" >&2
  exit 2
fi

BASE_URL="${BASE_URL%/}"
RESPONSE_FILE="$(mktemp)"
trap 'rm -f "$RESPONSE_FILE"' EXIT

echo "==> Checking deployed readiness: ${BASE_URL}/api/readyz"
set +e
HTTP_CODE="$(curl \
  --silent \
  --show-error \
  --location \
  --connect-timeout 5 \
  --max-time "$CURL_TIMEOUT" \
  --retry "$CURL_RETRIES" \
  --retry-delay "$CURL_RETRY_DELAY" \
  --retry-connrefused \
  --output "$RESPONSE_FILE" \
  --write-out '%{http_code}' \
  "$BASE_URL/api/readyz")"
CURL_STATUS=$?
set -e

if [[ "$CURL_STATUS" -ne 0 || "$HTTP_CODE" != "200" ]]; then
  echo "Readiness check failed (curl=$CURL_STATUS, http=${HTTP_CODE:-unknown})" >&2
  [[ -s "$RESPONSE_FILE" ]] && sed -n '1,80p' "$RESPONSE_FILE" >&2
  exit 1
fi

python3 - "$RESPONSE_FILE" <<'PY'
import json
import pathlib
import sys

response_path = pathlib.Path(sys.argv[1])
try:
    payload = json.loads(response_path.read_text())
except (OSError, json.JSONDecodeError) as exc:
    raise SystemExit(f"Readiness response is not valid JSON: {exc}")

if payload.get("status") != "ready":
    raise SystemExit(f"Readiness response is not ready: {payload.get('status')!r}")

checks = payload.get("checks")
if not isinstance(checks, dict):
    raise SystemExit("Readiness response is missing checks")

for name in ("database", "migrations"):
    check = checks.get(name)
    if not isinstance(check, dict) or check.get("ok") is not True:
        raise SystemExit(f"Readiness check failed for {name}: {check!r}")
PY

echo "DEPLOY_READINESS_ASSERTION=pass"
