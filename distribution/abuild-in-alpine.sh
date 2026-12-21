#!/bin/sh
# Runs in carlOS's Alpine VM on the Mac (distribution/scripts/build-packages pipes it there, distribution/scripts/pmb-vm):
# builds the packages in /tmp/carlos-apk/carlos/ with abuild, in an Alpine userland of the phone's
# release, made with bubblewrap in a user namespace, and signs them and the index with the key in
# /tmp/carlos-apk/, for aarch64 and x86_64. carlOS's own packages repack prebuilt files, so one
# build machine serves both. A package compiled from source ($compiled) builds in an Alpine
# userland of its own architecture: x86_64's runs here under QEMU's user emulation (binfmt_misc),
# slower, so only for what compiles. ONLY (package names) builds just those, beside the
# repository already in /tmp/carlos-apk/repo, whose index is signed again (no carlOS tarball
# needed). The repository lands in /tmp/carlos-apk/repo/carlos/<arch>/.
set -eu
alpine=${ALPINE:-3.24}
host=$(uname -m)
work=/tmp/carlos-apk
compiled="carlos-player carlos-identity carlos-lock carlos-sway"
only=${ONLY:-}
command -v bwrap >/dev/null || doas apk add -q bubblewrap
# bw ROOT COMMAND...: COMMAND in the Alpine userland at ROOT.
bw() {
  _root=$1
  shift
  bwrap --unshare-user --uid 0 --gid 0 --bind "$_root" / --dev /dev --proc /proc --tmpfs /tmp \
      --ro-bind /etc/resolv.conf /etc/resolv.conf --bind "$work" /work --setenv HOME /root \
      --setenv PATH /usr/sbin:/usr/bin:/sbin:/bin "$@"
}
# userland ARCH: the Alpine minirootfs of ARCH, with abuild, made once in $HOME.
userland() {
  _root=$HOME/alpine-$alpine
  [ "$1" = "$host" ] || _root=$HOME/alpine-$alpine-$1
  if [ ! -x "$_root/sbin/apk" ]; then
    _base=https://dl-cdn.alpinelinux.org/alpine/v$alpine/releases/$1
    _file=$(curl -fsSL "$_base/latest-releases.yaml" | sed -n "s/^ *file: \(alpine-minirootfs-[^ ]*-$1.tar.gz\)\$/\1/p" | head -1)
    [ -n "$_file" ] || { echo "no minirootfs for Alpine $alpine $1" >&2; exit 1; }
    rm -rf "$_root" && mkdir -p "$_root"
    curl -fsSL "$_base/$_file" | tar -xz -C "$_root"
  fi
  [ -x "$_root/usr/bin/abuild" ] || bw "$_root" /bin/sh -c 'apk add -q abuild' >&2
  echo "$_root"
}
# emulate ARCH: QEMU's user emulation of ARCH registered with binfmt_misc, flag F, so it runs in
# the sandbox's own root.
emulate() {
  [ -e "/proc/sys/fs/binfmt_misc/qemu-$1" ] && return 0
  doas apk add -q "qemu-$1" qemu-openrc
  mountpoint -q /proc/sys/fs/binfmt_misc || doas mount -t binfmt_misc binfmt_misc /proc/sys/fs/binfmt_misc
  doas rc-service qemu-binfmt restart >/dev/null
  [ -e "/proc/sys/fs/binfmt_misc/qemu-$1" ] || { echo "no emulation of $1" >&2; exit 1; }
}
root=$(userland "$host")
# The sources fetched by earlier builds (the kernel's 200 MB tarball, the devices repository's) stay in the VM, in
# ~/carlos-src, and go into this build's SRCDEST first: GitHub refuses the same download after a
# few in a day, and a build then failed at its checksum.
mkdir -p "$HOME/carlos-src" "$work/src"
# Never over what this build staged: carlOS's own tarball for this version is the one to package
# (a cached one of the same name was copied over it before 2026-12-13, so every rebuild at a version
# packaged that version's first build).
cp -n "$HOME"/carlos-src/* "$work/src/" 2>/dev/null || true
# A package already built in its own architecture's userland is not built again here: what
# compiles, for an architecture that is not the VM's.
for target in aarch64 x86_64; do
  [ "$target" = "$host" ] && continue
  todo=""
  for pkg in $compiled; do
    [ -d "$work/carlos/$pkg" ] || continue
    [ -z "$only" ] || case " $only " in *" $pkg "*) ;; *) continue ;; esac
    todo="$todo $pkg"
  done
  [ -n "$todo" ] || continue
  emulate "$target"
  troot=$(userland "$target")
  bw "$troot" /bin/sh -euc '
    key=$(ls /work/*.rsa)
    cp "$key.pub" /etc/apk/keys/
    export PACKAGER="carlOS <packages@trycarlos.dev>" PACKAGER_PRIVKEY="$key" REPODEST=/work/repo SRCDEST=/work/src
    for pkg in '"$todo"'; do
      cd /work/carlos/$pkg
      makedeps=$(set +u; . ./APKBUILD; echo $makedepends)
      apk add -q build-base $makedeps || echo "apk: problems installing build-base $makedeps; building anyway"
      abuild -F checksum
      abuild -F -d
    done
  '
done
bw "$root" /bin/sh -euc '
  key=$(ls /work/*.rsa)
  cp "$key.pub" /etc/apk/keys/
  export PACKAGER="carlOS <packages@trycarlos.dev>" PACKAGER_PRIVKEY="$key" REPODEST=/work/repo SRCDEST=/work/src
  for pkg in carlos-phone carlos-desktop; do cp "$key.pub" "/work/carlos/$pkg/"; done
  for target in aarch64 x86_64; do
    version=$(set +u; . /work/carlos/carlos/APKBUILD; echo "$pkgver")
    [ -n "'"$only"'" ] || [ -f "/work/src/carlos-$version-$target.tar.gz" ] || { echo "no tarball for $target ($version)" >&2; exit 1; }
    for pkg in $(ls /work/carlos); do
      [ -z "'"$only"'" ] || case " '"$only"' " in *" $pkg "*) ;; *) continue ;; esac
      cd /work/carlos/$pkg
      case " $(set +u; CARCH=$target; . ./APKBUILD; echo $arch) " in *" all "*|*" noarch "*|*" $target "*) ;; *) continue ;; esac
      # A package the last build made at this same version (the kernel, an hour to build, in the
      # devices repository) is reused.
      apk=$(set +u; CARCH=$target; . ./APKBUILD; echo "$pkgname-$pkgver-r$pkgrel.apk")
      if [ -f "/work/repo/carlos/$target/$apk" ] && [ "$target" != "'"$host"'" ]; then
        echo "$apk: built in its own architecture"
        continue
      fi
      if [ -f "/work/cache/$target/$apk" ]; then
        mkdir -p /work/repo/carlos/$target
        cp "/work/cache/$target/$apk" /work/repo/carlos/$target/
        echo "$apk: reused from the last build"
        continue
      fi
      makedeps=$(set +u; CARCH=$target; . ./APKBUILD; echo $makedepends)
      # Packages with no makedepends can still need a compiler.
      if [ -n "$makedeps" ] || case " '"$compiled"' " in *" $pkg "*) true ;; *) false ;; esac; then
        # apk installs every file but exits 1 when this sandbox cannot keep a file owner or extended
        # attributes (unix_chkpwd of linux-pam, the ptp helper of gstreamer, pulled in by the makedepends
        # of carlos-player): nothing a build needs, and abuild fails on its own if a tool is missing.
        apk add -q build-base $makedeps || echo "apk: problems installing build-base $makedeps; building anyway"
      fi
      CARCH=$target abuild -F checksum
      CARCH=$target abuild -F -d
    done
    # The previous release kept beside this one (distribution/scripts/build-packages), indexed and signed with it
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
# Downloads are cached; carlOS's own build tarballs are not (each build brings its own).
for file in "$work"/src/*.tar.*; do
  case ${file##*/} in carlos-[0-9]*-aarch64.tar.gz|carlos-[0-9]*-x86_64.tar.gz) continue ;; esac
  cp "$file" "$HOME/carlos-src/" 2>/dev/null || true
done
