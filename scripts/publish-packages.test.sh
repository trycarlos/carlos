#!/bin/sh
# scripts/publish-packages.test.sh: the notes layout publish-packages writes, without a Mac or a
# push. It sources the script's pure functions (PUBLISH_LIB_ONLY) and checks that notes land beside
# the architectures at notes/VERSION.md, where shell/src/settings.ts updateNotes looks, and stay
# there when the packages move under testing/.
set -eu

here=$(cd "$(dirname "$0")" && pwd)
PUBLISH_LIB_ONLY=1 . "$here/publish-packages"

work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT

fail=0
check() {
  name=$1
  if [ "$2" = "$3" ]; then
    printf 'ok   %s\n' "$name"
  else
    printf 'FAIL %s\n  expected: %s\n  actual:   %s\n' "$name" "$2" "$3" >&2
    fail=1
  fi
}

dist="$work/dist"
repo="$work/carlos"
mkdir -p "$dist" "$repo/aarch64"
printf '# carlOS 0.3.0\n\n## shell\n\n- a change\n' > "$dist/release-notes-0.3.0.md"
printf '# carlOS 0.2.0\n\n## Other\n\n- an old change\n' > "$dist/release-notes-0.2.0.md"
printf 'ignored\n' > "$dist/notes.txt"
printf 'index\n' > "$repo/aarch64/APKINDEX.tar.gz"

place_notes "$repo" "$dist"
check "0.3.0 notes land at notes/" "yes" "$( [ -f "$repo/notes/0.3.0.md" ] && echo yes || echo no )"
check "0.2.0 notes land at notes/" "yes" "$( [ -f "$repo/notes/0.2.0.md" ] && echo yes || echo no )"
check "a file that is not release notes is left out" "no" "$( [ -e "$repo/notes/notes.txt" ] && echo yes || echo no )"
check "the notes name the version updateNotes asks for" "# carlOS 0.3.0" "$(sed -n '1p' "$repo/notes/0.3.0.md")"

move_to_testing "$repo"
check "packages move under testing/" "yes" "$( [ -f "$repo/testing/aarch64/APKINDEX.tar.gz" ] && echo yes || echo no )"
check "notes stay at the repository root for both channels" "yes" "$( [ -f "$repo/notes/0.3.0.md" ] && echo yes || echo no )"
check "testing/ has no notes of its own" "no" "$( [ -e "$repo/testing/notes" ] && echo yes || echo no )"

if [ "$fail" -ne 0 ]; then exit 1; fi
printf '\npublish-packages notes: all passed\n'
