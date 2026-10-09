#!/bin/sh
set -eu

# Schema migrations are opt-in (RUN_MIGRATIONS=true) and meant for a single
# local container only. Production migrates exactly once per deploy via Fly's
# [deploy] release_command or the compose `migrate` service, never per replica.
run_migrations_if_requested() {
    if [ "${RUN_MIGRATIONS:-false}" = "true" ]; then
        echo "docker-entrypoint: RUN_MIGRATIONS=true, running alembic upgrade head" >&2
        "$@" alembic upgrade head
    fi
}

if [ "$(id -u)" = "0" ]; then
    install -d -o appuser -g appuser /app/data/generated /app/data/telemetry
    chown -R appuser:appuser /app/data/generated /app/data/telemetry
    run_migrations_if_requested gosu appuser
    exec gosu appuser "$@"
fi

run_migrations_if_requested
exec "$@"
