#!/usr/bin/env bash
# Full local release verification.  Docker and network-backed security checks
# can be skipped explicitly for an offline inner-loop run, but are enabled by
# default so this command remains a meaningful production gate.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

SKIP_DOCKER=false
SKIP_SECURITY=false

usage() {
  cat <<'EOF'
Usage: scripts/verify-stack.sh [options]

Runs the production compose validation, backend tests/migration checks,
frontend lint/typecheck/Jest/build, guarded release-entrypoint assertions, and
dependency audits.

Options:
  --skip-docker      Skip production Compose config validation.
  --skip-security    Skip npm audit and pip-audit (offline inner-loop only).
  -h, --help         Show this help.

The default path expects .env with production-shaped Compose variables and a
reachable database for `alembic check`.  CI still runs migration upgrades and
security scanning in disposable services/images; those checks are intentionally
kept as separate CI jobs because this script is a local release gate.
EOF
}

while [[ $# -gt 0 ]]; do
  case "$1" in
    --skip-docker) SKIP_DOCKER=true; shift ;;
    --skip-security) SKIP_SECURITY=true; shift ;;
    -h|--help) usage; exit 0 ;;
    *) echo "Unknown option: $1" >&2; usage >&2; exit 2 ;;
  esac
done

# Match the other operational scripts: local .env values are available to
# Alembic and Compose, while exported CI values remain authoritative.
if [[ -f "$ROOT/.env" ]]; then
  set -a
  # shellcheck disable=SC1091
  source "$ROOT/.env"
  set +a
fi

if [[ "$SKIP_DOCKER" == false ]]; then
  command -v docker >/dev/null 2>&1 || {
    echo "docker is required (or pass --skip-docker for an inner-loop run)" >&2
    exit 1
  }
  [[ -f "$ROOT/.env" ]] || {
    echo "Missing .env for production Compose validation; copy .env.example or pass --skip-docker" >&2
    exit 1
  }
  echo "==> production Docker Compose config"
  docker compose -f docker-compose.prod.yml config -q
else
  echo "==> production Docker Compose config (skipped)"
fi

echo "==> migration chain"
cd "$ROOT/backend"
heads="$(uv run alembic heads | awk 'NF { count += 1 } END { print count + 0 }')"
if [[ "$heads" != "1" ]]; then
  echo "Expected exactly one Alembic head, found $heads" >&2
  uv run alembic heads >&2 || true
  exit 1
fi
uv run alembic check

echo "==> backend pytest"
uv run pytest tests/ -q

echo "==> frontend lint, typecheck, Jest, metadata, and production build"
cd "$ROOT/frontend"
npm run lint
npm run typecheck
npm test -- --runInBand --forceExit
npm run check:metadata
npm run build

echo "==> release entrypoint assertions"
cd "$ROOT"
bash scripts/tests/test-release-verification.sh

if [[ "$SKIP_SECURITY" == false ]]; then
  echo "==> npm dependency audit (high/critical)"
  npm --prefix "$ROOT/frontend" audit --audit-level=high

  echo "==> Python dependency audit"
  cd "$ROOT/backend"
  if command -v pip-audit >/dev/null 2>&1; then
    pip-audit -l
  else
    uv run --with pip-audit pip-audit -l
  fi
else
  echo "==> dependency audits (skipped; pass --skip-security only when offline)"
fi

echo "==> OK: full stack verification passed"
