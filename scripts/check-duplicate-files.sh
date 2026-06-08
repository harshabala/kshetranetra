#!/usr/bin/env bash
# Fail if Finder/iCloud duplicate copies ("Foo 2.tsx") appear in the repo.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

found=0

while IFS= read -r -d '' path; do
  echo "duplicate file: $path"
  found=$((found + 1))
done < <(
  find . \
    \( -path ./node_modules -o -path ./frontend/node_modules -o -path ./frontend/.next -o -path ./.next -o -path ./backend/.venv -o -path ./.git -o -path ./.worktrees \) -prune \
    -o \( -name '* 2.*' -o -name '* 2' -o -name '* [0-9].*' \) -type f -print0 2>/dev/null
)

if [[ "$found" -gt 0 ]]; then
  echo "ERROR: $found duplicate file(s) detected. Remove them and add to .gitignore."
  exit 1
fi

echo "OK: no duplicate Finder copies found."