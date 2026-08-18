#!/usr/bin/env bash
# Build and run the frontend's default production command, then request its home page.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
IMAGE="${FRONTEND_PRODUCTION_IMAGE:-kshetranetra-frontend:ci-production}"
API_URL="${NEXT_PUBLIC_API_URL:-http://localhost:8000}"
WS_URL="${NEXT_PUBLIC_WS_URL:-ws://localhost:8000}"
BACKEND_URL="${BACKEND_URL:-$API_URL}"
BACKEND_CHECK_URL="${FRONTEND_PRODUCTION_BACKEND_URL:-}"
BACKEND_CHECK_URL="${BACKEND_CHECK_URL%/}"
API_PATH="${FRONTEND_PRODUCTION_API_PATH:-/api/readyz}"
container_id=""

cleanup() {
  if [[ -n "$container_id" ]]; then
    docker rm -f "$container_id" >/dev/null 2>&1 || true
  fi
}
trap cleanup EXIT

echo "==> build frontend production image"
docker build \
  --file "$ROOT/frontend/Dockerfile" \
  --tag "$IMAGE" \
  --build-arg "NEXT_PUBLIC_API_URL=$API_URL" \
  --build-arg "NEXT_PUBLIC_WS_URL=$WS_URL" \
  --build-arg "BACKEND_URL=$BACKEND_URL" \
  "$ROOT/frontend"

echo "==> start frontend production command"
container_id="$(docker run --detach --publish 127.0.0.1::3000 "$IMAGE")"

runtime_user="$(docker inspect --format '{{.Config.User}}' "$container_id")"
if [[ -z "$runtime_user" || "$runtime_user" == "0" || "$runtime_user" == "root" ]]; then
  echo "frontend production container must run as a non-root user (got: ${runtime_user:-unset})" >&2
  docker logs "$container_id" >&2 || true
  exit 1
fi

command="$(docker inspect --format '{{join .Config.Cmd " "}}' "$container_id")"
if [[ "$command" != "npm run start" ]]; then
  echo "frontend production container must use npm run start (got: ${command:-unset})" >&2
  docker logs "$container_id" >&2 || true
  exit 1
fi

port=""
for attempt in $(seq 1 30); do
  port="$(docker port "$container_id" 3000/tcp 2>/dev/null | sed -n 's/.*:\([0-9][0-9]*\)$/\1/p' | head -n 1)"
  if [[ -n "$port" ]] && curl --fail --silent --show-error "http://127.0.0.1:$port/" >/dev/null; then
    frontend_url="http://127.0.0.1:$port"
    if [[ -n "$BACKEND_CHECK_URL" ]]; then
      echo "==> verify frontend API rewrite"
      if ! curl --fail --silent --show-error "$BACKEND_CHECK_URL$API_PATH" >/dev/null; then
        echo "configured backend did not serve $API_PATH" >&2
        docker logs "$container_id" >&2 || true
        exit 1
      fi
      if ! curl --fail --silent --show-error "$frontend_url$API_PATH" >/dev/null; then
        echo "frontend API rewrite did not serve $API_PATH" >&2
        docker logs "$container_id" >&2 || true
        exit 1
      fi
    fi
    echo "frontend production smoke passed (user=$runtime_user, port=$port, attempt=$attempt)"
    exit 0
  fi

  if ! docker inspect --format '{{.State.Running}}' "$container_id" 2>/dev/null | grep -qx true; then
    echo "frontend production container exited before serving HTTP" >&2
    docker logs "$container_id" >&2 || true
    exit 1
  fi
  sleep 2
done

echo "frontend production container did not serve HTTP on port 3000" >&2
docker logs "$container_id" >&2 || true
exit 1
