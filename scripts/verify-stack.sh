#!/usr/bin/env bash
# Fast local verification (no Docker required for pytest/tsc).
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

echo "==> docker compose config"
docker compose config -q

echo "==> backend pytest"
cd "$ROOT/backend"
uv run pytest tests/ -q

echo "==> frontend typecheck"
cd "$ROOT/frontend"
npm run typecheck

echo "==> OK: stack verification passed"