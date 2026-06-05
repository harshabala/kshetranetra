#!/usr/bin/env bash
# Brings up Compose stack, hits health endpoints, tears down.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

if [[ ! -f .env ]]; then
  echo "Missing .env — copy from .env.example and set JWT_SECRET, DB_USER, DB_PASSWORD" >&2
  exit 1
fi

# shellcheck disable=SC1091
set -a
source .env
set +a

for var in JWT_SECRET DB_USER DB_PASSWORD; do
  if [[ -z "${!var:-}" ]]; then
    echo "Required env var $var is not set in .env" >&2
    exit 1
  fi
done

cleanup() {
  docker compose down -v --remove-orphans 2>/dev/null || true
}
trap cleanup EXIT

echo "==> docker compose up"
docker compose up -d --build

echo "==> waiting for backend health"
for i in $(seq 1 60); do
  if curl -sf http://localhost:8000/api/health >/dev/null 2>&1; then
    break
  fi
  sleep 2
done

echo "==> GET /api/health"
curl -sf http://localhost:8000/api/health | head -c 500
echo

echo "==> GET /api/stats/public"
curl -sf http://localhost:8000/api/stats/public | head -c 500
echo

echo "==> docker smoke passed"