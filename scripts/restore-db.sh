#!/usr/bin/env bash
# Restore a pg_dump SQL backup into a scratch/test database (never the live DB by default).
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

DEFAULT_SCRATCH_DB="kshetranetra_restore_drill"

usage() {
  cat <<'EOF'
Usage: scripts/restore-db.sh BACKUP_FILE [options]

Restore a gzip-compressed plain SQL dump into a scratch database for verification.

Options:
  --target-db NAME   Database to restore into (default: kshetranetra_restore_drill)
  --force            Skip interactive confirmation (for CI / automation)
  --keep             Do not drop the scratch database before restore
  --verify-only      Run verification queries against --target-db (no restore)
  -h, --help         Show this help

Safety:
  - Refuses to restore into the production DB_NAME unless --force is set.
  - Prompts before dropping an existing scratch database (unless --force).

Example:
  ./scripts/restore-db.sh backups/kshetranetra_20250609T120000Z.sql.gz
  ./scripts/restore-db.sh backups/latest.sql.gz --force --verify-only
EOF
}

BACKUP_FILE=""
TARGET_DB="$DEFAULT_SCRATCH_DB"
FORCE=false
KEEP=false
VERIFY_ONLY=false

while [[ $# -gt 0 ]]; do
  case "$1" in
    --target-db)
      TARGET_DB="$2"
      shift 2
      ;;
    --force)
      FORCE=true
      shift
      ;;
    --keep)
      KEEP=true
      shift
      ;;
    --verify-only)
      VERIFY_ONLY=true
      shift
      ;;
    -h|--help)
      usage
      exit 0
      ;;
    -*)
      echo "Unknown option: $1" >&2
      usage >&2
      exit 1
      ;;
    *)
      if [[ -z "$BACKUP_FILE" ]]; then
        BACKUP_FILE="$1"
      else
        echo "Unexpected argument: $1" >&2
        usage >&2
        exit 1
      fi
      shift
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

if [[ "$VERIFY_ONLY" == false && -z "$BACKUP_FILE" ]]; then
  echo "BACKUP_FILE is required unless --verify-only is set." >&2
  usage >&2
  exit 1
fi

if [[ -n "$BACKUP_FILE" && ! -f "$BACKUP_FILE" ]]; then
  echo "Backup file not found: $BACKUP_FILE" >&2
  exit 1
fi

if [[ "$TARGET_DB" == "$DB_NAME" && "$FORCE" == false ]]; then
  echo "Refusing to restore into production database '${DB_NAME}'." >&2
  echo "Use --target-db for a scratch database, or --force to override (dangerous)." >&2
  exit 1
fi

use_docker=false
if command -v docker >/dev/null 2>&1; then
  if docker compose ps --status running --services 2>/dev/null | grep -qx 'db'; then
    use_docker=true
  fi
fi

psql_exec() {
  local db="$1"
  shift
  if [[ "$use_docker" == true ]]; then
    docker compose exec -T db psql -v ON_ERROR_STOP=1 -U "$DB_USER" -d "$db" "$@"
  else
    PGPASSWORD="$DB_PASSWORD" psql -v ON_ERROR_STOP=1 -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -d "$db" "$@"
  fi
}

psql_admin() {
  shift
  if [[ "$use_docker" == true ]]; then
    docker compose exec -T db psql -v ON_ERROR_STOP=1 -U "$DB_USER" -d postgres "$@"
  else
    PGPASSWORD="$DB_PASSWORD" psql -v ON_ERROR_STOP=1 -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -d postgres "$@"
  fi
}

run_verification() {
  local db="$1"
  echo "==> Verification queries on '${db}'"
  psql_exec "$db" -c "SELECT current_database() AS database, now() AT TIME ZONE 'UTC' AS verified_at_utc;"
  psql_exec "$db" -c "SELECT PostGIS_Version() AS postgis_version;"
  psql_exec "$db" -c "SELECT version_num AS alembic_version FROM alembic_version LIMIT 1;"
  psql_exec "$db" -c "
    SELECT relname AS table_name, n_live_tup AS approx_rows
    FROM pg_stat_user_tables
    WHERE schemaname = 'public'
    ORDER BY n_live_tup DESC
    LIMIT 10;
  "
  psql_exec "$db" -c "
    SELECT
      (SELECT count(*) FROM information_schema.tables WHERE table_schema = 'public' AND table_type = 'BASE TABLE') AS public_tables,
      (SELECT count(*) FROM countries) AS countries,
      (SELECT count(*) FROM scenarios) AS scenarios,
      (SELECT count(*) FROM simulation_runs) AS simulation_runs;
  "
}

if [[ "$VERIFY_ONLY" == true ]]; then
  run_verification "$TARGET_DB"
  echo "==> Verify-only complete"
  exit 0
fi

if [[ "$FORCE" == false ]]; then
  echo "This will restore:"
  echo "  Backup:  ${BACKUP_FILE}"
  echo "  Target:  ${TARGET_DB}"
  echo
  read -r -p "Continue? [y/N] " reply
  if [[ ! "$reply" =~ ^[Yy]$ ]]; then
    echo "Aborted."
    exit 1
  fi
fi

db_exists() {
  local db="$1"
  psql_admin x -tAc "SELECT 1 FROM pg_database WHERE datname = '${db}'" | grep -q 1
}

if db_exists "$TARGET_DB"; then
  if [[ "$KEEP" == true ]]; then
    echo "==> Keeping existing database '${TARGET_DB}' (restore may fail on conflicts)"
  else
    if [[ "$FORCE" == false ]]; then
      read -r -p "Drop existing database '${TARGET_DB}'? [y/N] " reply
      if [[ ! "$reply" =~ ^[Yy]$ ]]; then
        echo "Aborted."
        exit 1
      fi
    fi
    echo "==> Dropping database '${TARGET_DB}'"
    psql_admin x -c "DROP DATABASE IF EXISTS \"${TARGET_DB}\";"
  fi
else
  echo "==> Scratch database '${TARGET_DB}' does not exist yet"
fi

if ! db_exists "$TARGET_DB"; then
  echo "==> Creating database '${TARGET_DB}'"
  psql_admin x -c "CREATE DATABASE \"${TARGET_DB}\";"
fi

echo "==> Restoring backup into '${TARGET_DB}'"
if [[ "$use_docker" == true ]]; then
  gunzip -c "$BACKUP_FILE" | docker compose exec -T db psql -v ON_ERROR_STOP=1 -U "$DB_USER" -d "$TARGET_DB"
else
  gunzip -c "$BACKUP_FILE" | PGPASSWORD="$DB_PASSWORD" psql -v ON_ERROR_STOP=1 -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -d "$TARGET_DB"
fi

run_verification "$TARGET_DB"
echo "==> Restore drill complete"