#!/usr/bin/env bash
# Restore a backup into a scratch database and prove critical data survived.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

usage() {
  cat <<'EOF'
Usage: scripts/verify-restore-drill.sh BACKUP_FILE [--target-db NAME]

Restores BACKUP_FILE into a scratch database, then compares the production and
scratch database's Alembic revision and critical-table row counts.  This is a
safe recovery drill: restoring into DB_NAME is always refused.

Requires a configured .env and the same Docker/local PostgreSQL access as
backup-db.sh and restore-db.sh.
EOF
}

BACKUP_FILE=""
TARGET_DB="kshetranetra_restore_drill"
while [[ $# -gt 0 ]]; do
  case "$1" in
    --target-db) TARGET_DB="$2"; shift 2 ;;
    -h|--help) usage; exit 0 ;;
    -*) usage >&2; exit 1 ;;
    *) [[ -z "$BACKUP_FILE" ]] || { echo "Only one backup file is accepted" >&2; exit 1; }; BACKUP_FILE="$1"; shift ;;
  esac
done

[[ -n "$BACKUP_FILE" ]] || { usage >&2; exit 1; }
[[ -f .env ]] || { echo "Missing .env" >&2; exit 1; }
# shellcheck disable=SC1091
set -a; source .env; set +a
DB_NAME="${DB_NAME:-kshetranetra}"
DB_HOST="${DB_HOST:-localhost}"
DB_PORT="${DB_PORT:-5432}"

[[ "$TARGET_DB" != "$DB_NAME" ]] || { echo "Restore drills must use a scratch database" >&2; exit 1; }
[[ "$TARGET_DB" =~ ^[A-Za-z_][A-Za-z0-9_]*$ ]] || { echo "Invalid scratch database name" >&2; exit 1; }
for variable in DB_USER DB_PASSWORD; do [[ -n "${!variable:-}" ]] || { echo "Required $variable is missing" >&2; exit 1; }; done

"$ROOT/scripts/restore-db.sh" "$BACKUP_FILE" --target-db "$TARGET_DB" --force

use_docker=false
if command -v docker >/dev/null 2>&1 && docker compose ps --status running --services 2>/dev/null | grep -qx db; then use_docker=true; fi
query() {
  local database="$1"
  if [[ "$use_docker" == true ]]; then
    docker compose exec -T db psql -v ON_ERROR_STOP=1 -At -U "$DB_USER" -d "$database" -c "$2"
  else
    PGPASSWORD="$DB_PASSWORD" psql -v ON_ERROR_STOP=1 -At -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -d "$database" -c "$2"
  fi
}

# Tables selected here are essential to a playable and auditable restored app.
fingerprint_sql="SELECT (SELECT version_num FROM alembic_version LIMIT 1), (SELECT count(*) FROM countries), (SELECT count(*) FROM scenarios), (SELECT count(*) FROM simulation_runs), (SELECT count(*) FROM game_sessions), (SELECT count(*) FROM wargame_turns);"
source_fingerprint="$(query "$DB_NAME" "$fingerprint_sql")"
restored_fingerprint="$(query "$TARGET_DB" "$fingerprint_sql")"

if [[ "$source_fingerprint" != "$restored_fingerprint" ]]; then
  echo "Restore assertion failed: source and scratch fingerprints differ" >&2
  echo "source:   $source_fingerprint" >&2
  echo "restored: $restored_fingerprint" >&2
  exit 1
fi

echo "RESTORE_DRILL_ASSERTION=pass target=$TARGET_DB fingerprint=$restored_fingerprint"
