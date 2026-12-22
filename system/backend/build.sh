#!/bin/sh
set -eu
cd "$(dirname "$0")"
case "$1" in
  arm64) target=aarch64-linux-musl ;;
  aarch64|x86_64) target="$1-linux-musl" ;;
  *) echo "usage: $0 aarch64|x86_64 output" >&2; exit 2 ;;
esac
work=$(mktemp -d)
trap 'rm -f "$work/client.json" "$work/client.o"; rmdir "$work"' EXIT
cp ffi/lock/client.json "$work/"
zig cc -target "$target" -std=c11 -O2 -Wall -Wextra -Werror \
  -I../services/identity/gateway -c ffi/lock/client.c -o "$work/client.o"
mkdir -p "$(dirname "$2")"
SCRIPTC_TARGET="$target" npx scriptc build backend.ts --ffi "$work/client.json" --optimization dev -o "$2"
