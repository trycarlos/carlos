#!/bin/sh
# scripts/release.test.sh: tests the pure parts of scripts/release (version compare, version
# validation, note grouping). Sourced, so the release script's main does not run.
set -eu

here=$(cd "$(dirname "$0")" && pwd)
RELEASE_LIB_ONLY=1 . "$here/release"

fail=0
check() {
  name=$1
  expected=$2
  actual=$3
  if [ "$expected" = "$actual" ]; then
    printf 'ok   %s\n' "$name"
  else
    printf 'FAIL %s\n  expected: %s\n  actual:   %s\n' "$name" "$expected" "$actual" >&2
    fail=1
  fi
}

# grep-based predicates answer through their exit status.
if valid_version 0.3.0; then v=yes; else v=no; fi
check "valid 0.3.0" yes "$v"
if valid_version 1.0; then v=yes; else v=no; fi
check "invalid 1.0" no "$v"
if valid_version v1.0.0; then v=yes; else v=no; fi
check "invalid v1.0.0" no "$v"
if valid_version 0.3.0-rc1; then v=yes; else v=no; fi
check "invalid 0.3.0-rc1" no "$v"
if valid_version 10.20.30; then v=yes; else v=no; fi
check "valid 10.20.30" yes "$v"

if version_gt 0.3.0 0.2.0; then v=yes; else v=no; fi
check "0.3.0 > 0.2.0" yes "$v"
if version_gt 0.2.1 0.2.0; then v=yes; else v=no; fi
check "0.2.1 > 0.2.0" yes "$v"
if version_gt 0.2.0 0.2.0; then v=yes; else v=no; fi
check "0.2.0 > 0.2.0" no "$v"
if version_gt 0.2.0 0.2.1; then v=yes; else v=no; fi
check "0.2.0 > 0.2.1" no "$v"
if version_gt 0.10.0 0.9.9; then v=yes; else v=no; fi
check "0.10.0 > 0.9.9" yes "$v"
if version_gt 1.0.0 0.99.99; then v=yes; else v=no; fi
check "1.0.0 > 0.99.99" yes "$v"

subjects='shell/app: a view change
shell: a backend change
phone: a change
apps: another
shell: a second backend change
docs: writing
carlos 0.3.0: the release itself
an ungrouped subject'
expected='## shell/app

- a view change

## shell

- a backend change
- a second backend change

## phone

- a change

## apps

- another

## docs

- writing

## Other

- an ungrouped subject'
actual=$(printf '%s\n' "$subjects" | group_subjects)
check "grouping by area" "$expected" "$actual"

if [ "$fail" -ne 0 ]; then exit 1; fi
printf '\nrelease pure parts: all passed\n'
