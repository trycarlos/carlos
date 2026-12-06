#!/bin/sh
# The backend's tests: the plain ones together, those that drive a desktop session or Chromium
# (desktop-isolation.ts) one at a time, and the end-to-end ones (*.e2e.test.ts, real Chromium with
# the shell's page) one at a time after them. They used to fall into the first group and run beside
# everything else, which on a small machine (CI's) starved Chromium until a test lost it and hung.
# CARLOS_E2E=0 leaves the end-to-end ones out (CI runs them nightly, .github/workflows/e2e.yml).
set -eu

cd "$(dirname "$0")/.."

chromium=""
e2e=""
rest=""

for f in test/*.test.ts; do
  case $f in
    *.e2e.test.ts) e2e="$e2e $f"; continue ;;
  esac
  if grep -q -F "desktop-isolation.ts" "$f"; then
    chromium="$chromium $f"
  else
    rest="$rest $f"
  fi
done

status=0

if [ -n "$rest" ]; then
  node --test $rest || status=1
fi

if [ -n "$chromium" ]; then
  node --test --test-concurrency=1 $chromium || status=1
fi

if [ -n "$e2e" ] && [ "${CARLOS_E2E:-1}" != 0 ]; then
  node --test --test-concurrency=1 $e2e || status=1
fi

exit "$status"
