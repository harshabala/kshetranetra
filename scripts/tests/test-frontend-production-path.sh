#!/usr/bin/env bash
# Static red/green validation for the frontend production image path.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
DOCKERFILE="$ROOT/frontend/Dockerfile"
NEXT_CONFIG="$ROOT/frontend/next.config.js"
COMPOSE_FILE="$ROOT/docker-compose.prod.yml"
SMOKE_SCRIPT="$ROOT/scripts/frontend-production-smoke.sh"

fail() {
  echo "frontend production image validation failed: $*" >&2
  exit 1
}

grep -Eq '^RUN[[:space:]]+npm ci([[:space:]]|$)' "$DOCKERFILE" || fail "Dockerfile must use npm ci"
grep -Fq 'ARG NEXT_PUBLIC_API_URL' "$DOCKERFILE" || fail "Dockerfile must declare NEXT_PUBLIC_API_URL"
grep -Fq 'ARG NEXT_PUBLIC_WS_URL' "$DOCKERFILE" || fail "Dockerfile must declare NEXT_PUBLIC_WS_URL"
grep -Fq 'ARG BACKEND_URL' "$DOCKERFILE" || fail "Dockerfile must declare BACKEND_URL for the build"
grep -Fq 'ENV NEXT_PUBLIC_API_URL=' "$DOCKERFILE" || fail "Dockerfile must persist NEXT_PUBLIC_API_URL for the build"
grep -Fq 'ENV NEXT_PUBLIC_WS_URL=' "$DOCKERFILE" || fail "Dockerfile must persist NEXT_PUBLIC_WS_URL for the build"
grep -Fq 'ENV BACKEND_URL=$BACKEND_URL' "$DOCKERFILE" || fail "Dockerfile must persist BACKEND_URL for the build"
grep -Fq 'process.env.BACKEND_URL' "$NEXT_CONFIG" || fail "next.config.js must read BACKEND_URL"
backend_url_count="$(grep -Fc 'BACKEND_URL: http://backend:8000' "$COMPOSE_FILE")"
[[ "$backend_url_count" -eq 2 ]] || fail "Compose must pass and preserve BACKEND_URL for production"
grep -Fq 'BACKEND_URL="${BACKEND_URL:-$API_URL}"' "$SMOKE_SCRIPT" || fail "smoke script must define BACKEND_URL"
grep -Fq -- '--build-arg "BACKEND_URL=$BACKEND_URL"' "$SMOKE_SCRIPT" || fail "smoke script must pass BACKEND_URL to the build"
grep -Fq 'RUN npm run build' "$DOCKERFILE" || fail "Dockerfile must build the Next.js app"
grep -Fq 'CMD ["npm", "run", "start"]' "$DOCKERFILE" || fail "Dockerfile must start with npm run start"
grep -Eq '^FROM[[:space:]].+[[:space:]]AS[[:space:]]' "$DOCKERFILE" || fail "Dockerfile must use multiple named stages"
runtime_user="$(awk '$1 == "USER" { user = $2 } END { print user }' "$DOCKERFILE")"
[[ -n "$runtime_user" ]] || fail "runtime stage must switch away from root"
case "$runtime_user" in
  root|root:*|0|0:*) fail "runtime stage must not run as root (got: $runtime_user)" ;;
esac

build_line="$(grep -nF 'RUN npm run build' "$DOCKERFILE" | head -n 1 | cut -d: -f1)"
start_line="$(grep -nF 'CMD ["npm", "run", "start"]' "$DOCKERFILE" | tail -n 1 | cut -d: -f1)"
[[ -n "$build_line" && -n "$start_line" && "$build_line" -lt "$start_line" ]] || \
  fail "production start must appear after the image build"

if grep -Fq 'npm run dev' "$DOCKERFILE"; then
  fail "production Dockerfile must not start the development server"
fi

echo "frontend production image validation passed"
