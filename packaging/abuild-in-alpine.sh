#!/bin/sh
# Runs in carlOS's Alpine VM on the Mac (scripts/build-packages pipes it there, scripts/pmb-vm):
# builds the packages in /tmp/carlos-apk/carlos/ with abuild, in an Alpine userland of the phone's
# release, made with bubblewrap in a user namespace, and signs them and the index with the key in
# /tmp/carlos-apk/, for aarch64 and x86_64. carlOS's own packages repack prebuilt files, so one
# build machine serves both; a package that compiles (tqftpserv) lists only aarch64, the VM's own
# architecture, and is skipped for the other. The repository lands in /tmp/carlos-apk/repo/carlos/<arch>/.
set -eu
alpine=${ALPINE:-3.24}
root=$HOME/alpine-$alpine
work=/tmp/carlos-apk
command -v bwrap >/dev/null || doas apk add -q bubblewrap
bw() {
  bwrap --unshare-user --uid 0 --gid 0 --bind "$root" / --dev /dev --proc /proc --tmpfs /tmp \
      --ro-bind /etc/resolv.conf /etc/resolv.conf --bind "$work" /work --setenv HOME /root \
      --setenv PATH /usr/sbin:/usr/bin:/sbin:/bin "$@"
}
if [ ! -x "$root/sbin/apk" ]; then
  base=https://dl-cdn.alpinelinux.org/alpine/v$alpine/releases/aarch64
  file=$(curl -fsSL "$base/latest-releases.yaml" | sed -n 's/^ *file: \(alpine-minirootfs-[^ ]*-aarch64.tar.gz\)$/\1/p' | head -1)
  [ -n "$file" ] || { echo "no minirootfs for Alpine $alpine" >&2; exit 1; }
  rm -rf "$root" && mkdir -p "$root"
  curl -fsSL "$base/$file" | tar -xz -C "$root"
fi
[ -x "$root/usr/bin/abuild" ] || bw /bin/sh -c 'apk add -q abuild'
# The sources fetched by earlier builds (the kernel's 200 MB tarball) stay in the VM, in
# ~/carlos-src, and go into this build's SRCDEST first: GitHub refuses the same download after a
# few in a day, and a build then failed at its checksum.
mkdir -p "$HOME/carlos-src" "$work/src"
cp "$HOME"/carlos-src/* "$work/src/" 2>/dev/null || true
bw /bin/sh -euc '
  key=$(ls /work/*.rsa)
  cp "$key.pub" /etc/apk/keys/
  export PACKAGER="carlOS <packages@trycarlos.dev>" PACKAGER_PRIVKEY="$key" REPODEST=/work/repo SRCDEST=/work/src
  cp "$key.pub" /work/carlos/carlos-phone/
  for target in aarch64 x86_64; do
    [ -f /work/src/carlos-*-$target.tar.gz ] || { echo "no tarball for $target" >&2; exit 1; }
    for pkg in $(ls /work/carlos); do
      cd /work/carlos/$pkg
      case " $(set +u; CARCH=$target; . ./APKBUILD; echo $arch) " in *" all "*|*" noarch "*|*" $target "*) ;; *) continue ;; esac
      # A package the last build made at this same version (the kernel, an hour to build) is reused.
      apk=$(set +u; CARCH=$target; . ./APKBUILD; echo "$pkgname-$pkgver-r$pkgrel.apk")
      if [ -f "/work/cache/$target/$apk" ]; then
        mkdir -p /work/repo/carlos/$target
        cp "/work/cache/$target/$apk" /work/repo/carlos/$target/
        echo "$apk: reused from the last build"
        continue
      fi
      makedeps=$(set +u; CARCH=$target; . ./APKBUILD; echo $makedepends)
      [ -z "$makedeps" ] || apk add -q build-base $makedeps
      CARCH=$target abuild -F checksum
      CARCH=$target abuild -F -d
    done
    # The previous release kept beside this one (scripts/build-packages), indexed and signed with it
    # as abuild indexes its own, so a phone can fetch the version it runs for Go back.
    if [ -n "$(ls /work/keep/$target 2>/dev/null)" ]; then
      cp /work/keep/$target/*.apk /work/repo/carlos/$target/
      cd /work/repo/carlos/$target
      apk index --quiet --output APKINDEX.tar.gz.unsigned --description carlos --rewrite-arch $target *.apk
      abuild-sign -q -k "$key" APKINDEX.tar.gz.unsigned
      mv APKINDEX.tar.gz.unsigned APKINDEX.tar.gz
    fi
    ls -l /work/repo/carlos/$target
  done
'
# What this build fetched is kept for the next one.
cp "$work"/src/*.tar.* "$HOME/carlos-src/" 2>/dev/null || true
