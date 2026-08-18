#!/usr/bin/env bash
# Static red/green validation for the frontend production image path.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
DOCKERFILE="$ROOT/frontend/Dockerfile"
NEXT_CONFIG="$ROOT/frontend/next.config.js"
COMPOSE_FILE="$ROOT/docker-compose.prod.yml"
SMOKE_SCRIPT="$ROOT/scripts/frontend-production-smoke.sh"
CI_FILE="$ROOT/.github/workflows/ci.yml"

fail() {
  echo "frontend production image validation failed: $*" >&2
  exit 1
}

require_fixed() {
  local file="$1"
  local needle="$2"
  local message="$3"

  if ! grep -Fq -- "$needle" "$file"; then
    fail "$message"
  fi
}

require_regex() {
  local file="$1"
  local pattern="$2"
  local message="$3"

  if ! grep -Eq -- "$pattern" "$file"; then
    fail "$message"
  fi
}

require_regex "$DOCKERFILE" '^RUN[[:space:]]+npm ci([[:space:]]|$)' "Dockerfile must use npm ci"
require_fixed "$DOCKERFILE" 'ARG NEXT_PUBLIC_API_URL' "Dockerfile must declare NEXT_PUBLIC_API_URL"
require_fixed "$DOCKERFILE" 'ARG NEXT_PUBLIC_WS_URL' "Dockerfile must declare NEXT_PUBLIC_WS_URL"
require_fixed "$DOCKERFILE" 'ARG BACKEND_URL' "Dockerfile must declare BACKEND_URL for the build"
require_fixed "$DOCKERFILE" 'ENV NEXT_PUBLIC_API_URL=' "Dockerfile must persist NEXT_PUBLIC_API_URL for the build"
require_fixed "$DOCKERFILE" 'ENV NEXT_PUBLIC_WS_URL=' "Dockerfile must persist NEXT_PUBLIC_WS_URL for the build"
require_fixed "$DOCKERFILE" 'ENV BACKEND_URL=$BACKEND_URL' "Dockerfile must persist BACKEND_URL for the build"
require_fixed "$NEXT_CONFIG" 'process.env.BACKEND_URL' "next.config.js must read BACKEND_URL"
if ! awk '
  /^  [A-Za-z0-9_-]+:$/ {
    if ($1 == "frontend:") { in_frontend = 1; next }
    if (in_frontend) { exit !(build_url && runtime_url) }
  }
  !in_frontend { next }
  /^    build:$/ { in_build = 1; next }
  in_build && /^      args:$/ { in_args = 1; next }
  in_args && /^        BACKEND_URL: http:\/\/backend:8000$/ { build_url = 1; next }
  /^    environment:$/ { in_build = 0; in_args = 0; in_environment = 1; next }
  in_environment && /^      BACKEND_URL: http:\/\/backend:8000$/ { runtime_url = 1; next }
  END { exit !(build_url && runtime_url) }
' "$COMPOSE_FILE"; then
  fail "Compose must pass and preserve BACKEND_URL for production"
fi
require_fixed "$SMOKE_SCRIPT" 'BACKEND_URL="${BACKEND_URL:-$API_URL}"' "smoke script must define BACKEND_URL"
require_fixed "$SMOKE_SCRIPT" '--build-arg "BACKEND_URL=$BACKEND_URL"' "smoke script must pass BACKEND_URL to the build"
require_fixed "$SMOKE_SCRIPT" 'API_PATH="${FRONTEND_PRODUCTION_API_PATH:-/api/readyz}"' "smoke script must define an API rewrite path"
require_fixed "$SMOKE_SCRIPT" 'BACKEND_CHECK_URL="${FRONTEND_PRODUCTION_BACKEND_URL:-}"' "smoke script must support an optional backend check"
require_fixed "$SMOKE_SCRIPT" 'backend_response="$(curl --fail --silent --show-error "$BACKEND_CHECK_URL$API_PATH")"' "smoke script must check the backend API path"
require_fixed "$SMOKE_SCRIPT" 'rewrite_response="$(curl --fail --silent --show-error "$frontend_url$API_PATH")"' "smoke script must check the frontend API rewrite"
require_fixed "$SMOKE_SCRIPT" 'EXPECTED_API_BODY="${FRONTEND_PRODUCTION_EXPECTED_API_BODY:-}"' "smoke script must define an expected API body"
require_fixed "$SMOKE_SCRIPT" 'backend_response' "smoke script must capture the backend API body"
require_fixed "$SMOKE_SCRIPT" 'rewrite_response' "smoke script must capture the frontend API body"
require_fixed "$SMOKE_SCRIPT" '[[ "$backend_response" == "$EXPECTED_API_BODY" ]]' "smoke script must verify the backend API body"
require_fixed "$SMOKE_SCRIPT" '[[ "$rewrite_response" == "$EXPECTED_API_BODY" ]]' "smoke script must verify the rewritten API body"
require_fixed "$SMOKE_SCRIPT" 'root:*|0|0:*)' "smoke script must reject root:root and 0:0"
if ! awk '
  /^  frontend_production:$/ { in_job = 1; next }
  in_job && /^  [A-Za-z0-9_-]+:$/ { exit !(stub && build_url && check_url && expected_body && cleanup) }
  in_job && /Start deterministic frontend API stub/ { stub = 1 }
  in_job && /BACKEND_URL: http:\/\/host\.docker\.internal:8000/ { build_url = 1 }
  in_job && /FRONTEND_PRODUCTION_BACKEND_URL: http:\/\/127\.0\.0\.1:8000/ { check_url = 1 }
  in_job && /FRONTEND_PRODUCTION_EXPECTED_API_BODY: kshetranetra-production-api-stub/ { expected_body = 1 }
  in_job && /Stop deterministic frontend API stub/ { cleanup = 1 }
  END { exit !(stub && build_url && check_url && expected_body && cleanup) }
' "$CI_FILE"; then
  fail "CI must start, exercise, and stop the deterministic frontend API stub"
fi
require_fixed "$DOCKERFILE" 'RUN npm run build' "Dockerfile must build the Next.js app"
require_fixed "$DOCKERFILE" 'CMD ["npm", "run", "start"]' "Dockerfile must start with npm run start"
require_regex "$DOCKERFILE" '^FROM[[:space:]].+[[:space:]]AS[[:space:]]' "Dockerfile must use multiple named stages"

if ! NEXT_PUBLIC_SENTRY_DSN='' BACKEND_URL='https://build-backend.invalid' node - "$NEXT_CONFIG" <<'NODE'
const config = require(process.argv[2]);

async function main() {
  const rules = await config.rewrites();
  const apiRewrite = rules.find((rule) => rule.source === '/api/:path*');
  const expectedDestination = `${process.env.BACKEND_URL}/api/:path*`;

  if (!apiRewrite || apiRewrite.destination !== expectedDestination) {
    throw new Error(`expected /api/:path* to rewrite to ${expectedDestination}`);
  }
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
NODE
then
  fail "next.config.js must consume BACKEND_URL for the API rewrite"
fi

runtime_user="$(awk '$1 == "USER" { user = $2 } END { print user }' "$DOCKERFILE")"
[[ -n "$runtime_user" ]] || fail "runtime stage must switch away from root"
case "$runtime_user" in
  root|root:*|0|0:*) fail "runtime stage must not run as root (got: $runtime_user)" ;;
esac

build_line="$(awk 'index($0, "RUN npm run build") { print NR; exit }' "$DOCKERFILE")"
start_line="$(awk 'index($0, "CMD [\"npm\", \"run\", \"start\"]") { print NR; exit }' "$DOCKERFILE")"
[[ -n "$build_line" && -n "$start_line" && "$build_line" -lt "$start_line" ]] || \
  fail "production start must appear after the image build"

if grep -Fq 'npm run dev' "$DOCKERFILE"; then
  fail "production Dockerfile must not start the development server"
fi

echo "frontend production image validation passed"
