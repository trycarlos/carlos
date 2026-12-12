#!/bin/sh
# Builds carlos-voice for the phone: aarch64-linux-musl, linked dynamically against onnxruntime's
# C API and espeak-ng. The sysroot is made from Alpine v3.24 community's packages (the versions
# the phone has); it is fetched here if missing. Output: pkgs/carlos-voice/carlos-voice.
#
#   pkgs/carlos-voice/build.sh
#
# CARLOS_VOICE_SYSROOT points at an existing sysroot (usr/include, usr/lib) instead of fetching.
set -eu

here=$(cd "$(dirname "$0")" && pwd)
out=${OUT:-"$here/carlos-voice"}
sysroot=${CARLOS_VOICE_SYSROOT:-"$here/.sysroot"}
cache="$here/.cache"

base=https://dl-cdn.alpinelinux.org/alpine/v3.24/community/aarch64
onnx_version=1.24.4-r1
espeak_version=1.52.0-r1
packages="onnxruntime-$onnx_version onnxruntime-dev-$onnx_version espeak-ng-$espeak_version espeak-ng-dev-$espeak_version"

fetch() {
  mkdir -p "$cache" "$sysroot"
  for package in $packages; do
    if [ ! -f "$cache/$package.apk" ]; then
      echo "carlos-voice: fetching $package" >&2
      curl -fsSL "$base/$package.apk" -o "$cache/$package.apk"
    fi
    tar -xzf "$cache/$package.apk" -C "$sysroot" --warning=no-unknown-keyword 2>/dev/null ||
      tar -xzf "$cache/$package.apk" -C "$sysroot"
  done
}

if [ ! -f "$sysroot/usr/include/onnxruntime/onnxruntime_c_api.h" ] ||
   [ ! -f "$sysroot/usr/include/espeak-ng/speak_lib.h" ] ||
   [ ! -e "$sysroot/usr/lib/libonnxruntime.so" ] ||
   [ ! -e "$sysroot/usr/lib/libespeak-ng.so" ]; then
  fetch
fi

zig cc -target aarch64-linux-musl -O2 \
  -I"$sysroot/usr/include" \
  -L"$sysroot/usr/lib" \
  -Wl,-rpath-link,"$sysroot/usr/lib" \
  -Wl,-rpath,'$ORIGIN/../lib' \
  "$here/voice.c" -o "$out" -lonnxruntime -lespeak-ng

file "$out" >&2
echo "$out"
