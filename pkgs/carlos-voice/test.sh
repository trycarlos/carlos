#!/bin/sh
# Tests carlos-voice on the phone, unprivileged, under ~/voice-test.
#
#   pkgs/carlos-voice/test.sh
#
# Copies the development binary to ~/voice-test/bin, fetches and unpacks its runtime libraries and
# espeak-ng's data there if they are missing, runs test.py against the voice and the fixture, then
# removes everything but ~/voice-test/bin and ~/voice-test/lib and reports their size.
set -eu

here=$(cd "$(dirname "$0")" && pwd)
host=${CARLOS_VOICE_PHONE:-pmos-wifi}
remote=${CARLOS_VOICE_REMOTE:-voice-test}

if [ ! -x "$here/carlos-voice" ]; then
  "$here/build.sh"
fi

echo "carlos-voice: copying the binary to $host:~/$remote/bin" >&2
ssh -o BatchMode=yes "$host" "mkdir -p ~/$remote/bin ~/$remote/lib"
scp -q -o BatchMode=yes "$here/carlos-voice" "$host:~/$remote/bin/carlos-voice"

echo "carlos-voice: preparing libraries and espeak-ng data on $host:~/$remote" >&2
ssh -o BatchMode=yes "$host" "sh -s" <<EOF
set -eu
cd ~/$remote
if [ ! -e lib/espeak-ng-data ] || [ ! -e lib/libonnxruntime.so.1 ]; then
  rm -rf pkgs root
  mkdir -p pkgs root
  apk fetch -R -o pkgs onnxruntime espeak-ng >/dev/null
  for apk in pkgs/*.apk; do
    tar -xzf "\$apk" -C root --warning=no-unknown-keyword 2>/dev/null || tar -xzf "\$apk" -C root
  done
  cp -a root/usr/lib/. lib/
  cp -a root/usr/share/espeak-ng-data lib/
  rm -rf pkgs root
fi
EOF

rc=0
python3 "$here/test.py" || rc=$?

echo "carlos-voice: cleaning up $host:~/$remote" >&2
ssh -o BatchMode=yes "$host" "sh -s" <<EOF
set -eu
cd ~/$remote
for entry in * .[!.]*; do
  [ -e "\$entry" ] || continue
  case \$entry in bin|lib) ;; *) rm -rf "\$entry" ;; esac
done
du -sh bin lib
find bin lib -maxdepth 1 -type f -o -maxdepth 1 -type l | sort | xargs -r ls -l | awk '{print \$5, \$9}'
EOF

exit "$rc"
