#!/usr/bin/env bash
# Static red/green validation for the frontend production image path.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
DOCKERFILE="$ROOT/frontend/Dockerfile"

fail() {
  echo "frontend production image validation failed: $*" >&2
  exit 1
}

grep -Eq '^RUN[[:space:]]+npm ci([[:space:]]|$)' "$DOCKERFILE" || fail "Dockerfile must use npm ci"
grep -Fq 'ARG NEXT_PUBLIC_API_URL' "$DOCKERFILE" || fail "Dockerfile must declare NEXT_PUBLIC_API_URL"
grep -Fq 'ARG NEXT_PUBLIC_WS_URL' "$DOCKERFILE" || fail "Dockerfile must declare NEXT_PUBLIC_WS_URL"
grep -Fq 'ENV NEXT_PUBLIC_API_URL=' "$DOCKERFILE" || fail "Dockerfile must persist NEXT_PUBLIC_API_URL for the build"
grep -Fq 'ENV NEXT_PUBLIC_WS_URL=' "$DOCKERFILE" || fail "Dockerfile must persist NEXT_PUBLIC_WS_URL for the build"
grep -Fq 'RUN npm run build' "$DOCKERFILE" || fail "Dockerfile must build the Next.js app"
grep -Fq 'CMD ["npm", "run", "start"]' "$DOCKERFILE" || fail "Dockerfile must start with npm run start"
grep -Eq '^FROM[[:space:]].+[[:space:]]AS[[:space:]]' "$DOCKERFILE" || fail "Dockerfile must use multiple named stages"
grep -Eq '^USER[[:space:]]+(nextjs|[0-9]+|[a-z_][a-z0-9_-]*)' "$DOCKERFILE" || fail "runtime stage must switch away from root"

build_line="$(grep -nF 'RUN npm run build' "$DOCKERFILE" | head -n 1 | cut -d: -f1)"
start_line="$(grep -nF 'CMD ["npm", "run", "start"]' "$DOCKERFILE" | tail -n 1 | cut -d: -f1)"
[[ -n "$build_line" && -n "$start_line" && "$build_line" -lt "$start_line" ]] || \
  fail "production start must appear after the image build"

if grep -Fq 'npm run dev' "$DOCKERFILE"; then
  fail "production Dockerfile must not start the development server"
fi

echo "frontend production image validation passed"
