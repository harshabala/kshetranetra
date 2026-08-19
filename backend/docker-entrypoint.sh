#!/bin/sh
set -eu

if [ "$(id -u)" = "0" ]; then
    install -d -o appuser -g appuser /app/data/generated /app/data/telemetry
    chown -R appuser:appuser /app/data/generated /app/data/telemetry
    exec gosu appuser "$@"
fi

exec "$@"
