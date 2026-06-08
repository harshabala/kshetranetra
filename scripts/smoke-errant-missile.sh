#!/usr/bin/env bash
# Automated pre-check for the Errant Missile E2E smoke test (docs/SMOKE_ERRANT_MISSILE.md).
# Verifies backend health, wargame presets, and simulation-engine settings endpoints.
# Does NOT run a full playthrough — use the manual smoke doc for that.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
BACKEND_URL="${BACKEND_URL:-http://localhost:8000}"
TIMEOUT="${CURL_TIMEOUT:-10}"

pass() { echo "  ✓ $1"; }
fail() { echo "  ✗ $1" >&2; exit 1; }

echo "==> Errant Missile smoke pre-check"
echo "    Backend: $BACKEND_URL"
echo

# --- Health ---
echo "==> GET /api/health"
health_json="$(curl -sf --max-time "$TIMEOUT" "$BACKEND_URL/api/health")" || fail "health endpoint unreachable"
echo "$health_json" | head -c 400
echo
echo "$health_json" | grep -q '"status"' || fail "health response missing status field"
pass "health OK"

# --- Presets (public) ---
echo
echo "==> GET /api/wargame/presets"
presets_json="$(curl -sf --max-time "$TIMEOUT" "$BACKEND_URL/api/wargame/presets")" || fail "presets endpoint unreachable"
echo "$presets_json" | head -c 600
echo
echo "$presets_json" | grep -q '"errant-missile"' || fail "errant-missile preset not found in catalog"
pass "presets OK (errant-missile present)"

# --- Settings tabs (public read-only) ---
for endpoint in llm image video; do
  echo
  echo "==> GET /api/settings/$endpoint"
  settings_json="$(curl -sf --max-time "$TIMEOUT" "$BACKEND_URL/api/settings/$endpoint")" || fail "settings/$endpoint unreachable"
  echo "$settings_json" | head -c 400
  echo
  echo "$settings_json" | grep -q '"provider"' || fail "settings/$endpoint missing provider field"
  pass "settings/$endpoint OK"
done

echo
echo "==> Automated pre-check passed"
echo "    Next: follow docs/SMOKE_ERRANT_MISSILE.md for the manual playthrough."