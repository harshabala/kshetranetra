#!/usr/bin/env bash
# Dump PostgreSQL/PostGIS database to backups/ with a timestamped filename.
# Uses docker compose exec when the db service is running; falls back to local pg_dump.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

usage() {
  cat <<'EOF'
Usage: scripts/backup-db.sh [options]

Options:
  --output-dir DIR   Directory for backup files (default: backups/)
  --label LABEL      Optional suffix appended to the filename
  -h, --help         Show this help

Environment (from .env):
  DB_USER, DB_PASSWORD, DB_NAME, DB_HOST, DB_PORT

Example:
  ./scripts/backup-db.sh
  ./scripts/backup-db.sh --label pre-migration
EOF
}

OUTPUT_DIR="${ROOT}/backups"
LABEL=""

while [[ $# -gt 0 ]]; do
  case "$1" in
    --output-dir)
      OUTPUT_DIR="$2"
      shift 2
      ;;
    --label)
      LABEL="$2"
      shift 2
      ;;
    -h|--help)
      usage
      exit 0
      ;;
    *)
      echo "Unknown option: $1" >&2
      usage >&2
      exit 1
      ;;
  esac
done

if [[ ! -f .env ]]; then
  echo "Missing .env — copy from .env.example and set DB_USER, DB_PASSWORD" >&2
  exit 1
fi

# shellcheck disable=SC1091
set -a
source .env
set +a

DB_NAME="${DB_NAME:-kshetranetra}"
DB_HOST="${DB_HOST:-localhost}"
DB_PORT="${DB_PORT:-5432}"

for var in DB_USER DB_PASSWORD; do
  if [[ -z "${!var:-}" ]]; then
    echo "Required env var $var is not set in .env" >&2
    exit 1
  fi
done

mkdir -p "$OUTPUT_DIR"

TIMESTAMP="$(date -u +"%Y%m%dT%H%M%SZ")"
if [[ -n "$LABEL" ]]; then
  SAFE_LABEL="$(echo "$LABEL" | tr ' /:' '---')"
  BACKUP_FILE="${OUTPUT_DIR}/${DB_NAME}_${TIMESTAMP}_${SAFE_LABEL}.sql.gz"
else
  BACKUP_FILE="${OUTPUT_DIR}/${DB_NAME}_${TIMESTAMP}.sql.gz"
fi

use_docker=false
if command -v docker >/dev/null 2>&1; then
  if docker compose ps --status running --services 2>/dev/null | grep -qx 'db'; then
    use_docker=true
  fi
fi

echo "==> Backing up database: ${DB_NAME}"
echo "    Destination: ${BACKUP_FILE}"

if [[ "$use_docker" == true ]]; then
  echo "    Method: docker compose exec db (pg_dump)"
  docker compose exec -T db pg_dump \
    -U "$DB_USER" \
    -d "$DB_NAME" \
    --no-owner \
    --no-acl \
    --format=plain \
    | gzip -9 >"$BACKUP_FILE"
else
  if ! command -v pg_dump >/dev/null 2>&1; then
    echo "pg_dump not found and docker db service is not running." >&2
    echo "Start the stack with: docker compose up -d db" >&2
    exit 1
  fi
  echo "    Method: local pg_dump (${DB_HOST}:${DB_PORT})"
  PGPASSWORD="$DB_PASSWORD" pg_dump \
    -h "$DB_HOST" \
    -p "$DB_PORT" \
    -U "$DB_USER" \
    -d "$DB_NAME" \
    --no-owner \
    --no-acl \
    --format=plain \
    | gzip -9 >"$BACKUP_FILE"
fi

if [[ ! -s "$BACKUP_FILE" ]]; then
  echo "Backup failed: ${BACKUP_FILE} is empty or missing" >&2
  exit 1
fi

BYTES="$(wc -c <"$BACKUP_FILE" | tr -d ' ')"
echo "==> Backup complete (${BYTES} bytes compressed)"
echo "$BACKUP_FILE"