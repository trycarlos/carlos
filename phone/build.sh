#!/bin/sh
# Builds carlOS's binaries on the Mac and fetches them: the backend (static musl, as
# shell/build-image.sh makes it) with the page (shell/app, built) and light's client, and
# chromium-launch (static musl). No builder VM: one cross-compile, a minute or two.
#
#   phone/build.sh [aarch64|x86_64]
#
# aarch64 (the default) is the phone's: phone/dist/carlos-phone.tgz, /tmp/phone-exp.tgz on the Mac.
# x86_64 is for PCs and their virtual machines: phone/dist/carlos-phone-x86_64.tgz,
# /tmp/phone-exp-x86_64.tgz on the Mac. Both unpack to phone-exp/, their files owned by root.
#
# It builds the laptop's HEAD (or CARLOS_BUILD_REF) in its own clone on the Mac (/tmp/phone-src, from the branch
# phone-build), so the Mac's checkout, which other sessions' jobs use, is never touched.
# CARLOS_MAC must be set to the Mac that builds, as user@host.
set -eu
mac=${CARLOS_MAC:?set CARLOS_MAC to the Mac that builds, user@host}
arch=${1:-aarch64}
case $arch in
  aarch64) suffix="" ;;
  x86_64) suffix="-x86_64" ;;
  *) echo "usage: phone/build.sh [aarch64|x86_64]" >&2; exit 2 ;;
esac
here=$(cd "$(dirname "$0")" && pwd)
mkdir -p "$here/dist"

# Light is built at the commit carlOS pins (shell/LIGHT), here and on the Mac: a checkout that has
# fallen behind stops the build instead of going into it (scripts/pin-light moves the pin).
light=$(cat "$here/../shell/LIGHT")
mine=$(git -C "${LIGHT_DIR:-$here/../../light}" rev-parse HEAD)
if [ "$mine" != "$light" ]; then
  echo "phone/build.sh: Light here is at $mine, carlOS pins $light (shell/LIGHT): check out the pin, or move it with scripts/pin-light and commit it" >&2
  exit 1
fi

# CARLOS_BUILD_REF builds another commit than HEAD (phone/dev passes its working tree's, from git stash create).
git -C "$here/.." push -q -f mac "${CARLOS_BUILD_REF:-HEAD}:refs/heads/phone-build"

{ printf 'arch=%s\nsuffix=%s\nlight=%s\n' "$arch" "$suffix" "$light"; cat <<'JOB'
export PATH=$HOME/.local/bin:/run/current-system/sw/bin:/opt/homebrew/bin:$PATH
set -eu
rm -rf /tmp/phone-src
git clone -q --no-hardlinks --branch phone-build ~/Projects/carlos /tmp/phone-src
if [ "$(git -C ~/Projects/light rev-parse HEAD)" != "$light" ]; then
  echo "the Mac's Light is at $(git -C ~/Projects/light rev-parse --short HEAD), carlOS pins ${light%"${light#???????}"}: sync it (CLAUDE.local.md, Syncing the Mac)" >&2
  exit 1
fi
# The shell's dependencies and light come from the Mac's own checkouts, read-only, installed from
# their lockfiles (the shell, the page and carlOS's own packages, each linking Light beside it).
# carlOS's own packages (@carlos/*) are the clone's: the Mac's node_modules link them to its own
# checkout, which is whatever was synced last, so a change to packages/ went into no build that the
# Mac had not been reset to (0.3.5's second colour reached the phone without its styles).
for dir in shell shell/app packages/carlos-models packages/carlos-ui packages/carlos-ai; do
  (cd ~/Projects/carlos/$dir && pnpm install --frozen-lockfile --prefer-offline --silent)
done
link_modules() {
  src=~/Projects/carlos/$1/node_modules
  dst=/tmp/phone-src/$1/node_modules
  mkdir -p "$dst"
  for entry in "$src"/* "$src"/.[!.]*; do
    [ -e "$entry" ] || [ -L "$entry" ] || continue
    [ "${entry##*/}" = @carlos ] && continue
    ln -s "$entry" "$dst/${entry##*/}"
  done
  [ -d "$src/@carlos" ] || return 0
  mkdir -p "$dst/@carlos"
  for package in "$src"/@carlos/*; do
    ln -s "/tmp/phone-src/packages/carlos-${package##*/}" "$dst/@carlos/${package##*/}"
  done
}
for dir in shell shell/app packages/carlos-models packages/carlos-ui packages/carlos-ai; do
  link_modules "$dir"
done
rm -f /tmp/phone-src/shell/light && ln -s ~/Projects/light /tmp/phone-src/shell/light
cd /tmp/phone-src
out=/tmp/phone-exp
rm -rf "$out" "/tmp/phone-exp$suffix.tgz"
mkdir -p "$out/bin" "$out/share/carlos-shell/light/native/desktop"
{ git log --oneline -1; echo "light $light"; } > "$out/commit"
cd shell
# At scriptc 0.5.0's default -O2 a model write crashes in its runtime (scr_dyn_typed_ref_materialize
# under the store's add; vercel-labs/scriptc#4887); -O0 runs it. Back to the default once scriptc fixes it.
SCRIPTC_TARGET=$arch-linux-musl npx scriptc build backend.ts -o "$out/bin/carlos-shell" --optimization dev
rm -f "$out"/bin/*.ll
CARLOS_PAGE_INSTALL=0 app/build.sh "$out/share/carlos-shell/web"
cp light/packages/light/native/desktop/client.js "$out/share/carlos-shell/light/native/desktop/"
# The apps, lock screens, homes and keyboards carlOS ships, as system packages (the backend's
# --system-apps, beside web/): <id>/app.json, <id>/current naming the version, and <id>/<version>/
# the bundle the page carries.
for look in "$out"/share/carlos-shell/web/apps/*/ "$out"/share/carlos-shell/web/locks/*/ "$out"/share/carlos-shell/web/homes/*/ "$out"/share/carlos-shell/web/keyboards/*/; do
  id=$(basename "$look")
  # Of the apps the page carries only carlOS's own ship as system packages: the others (the games)
  # are there for the demo in a tab, and a phone installs them from the Store, where they update.
  case $look in
    */web/apps/*)
      node -e 'process.exit(JSON.parse(require("fs").readFileSync(process.argv[1], "utf8")).system === true ? 0 : 1)' "$look/app.json" || continue
      ;;
  esac
  version=$(node -p 'JSON.parse(require("fs").readFileSync(process.argv[1], "utf8")).version' "$look/app.json")
  mkdir -p "$out/share/carlos-shell/apps/$id/$version"
  cp -R "$look". "$out/share/carlos-shell/apps/$id/$version/"
  # An app's bundle is served at the root of its own origin: the page's copy (made relative for a tab,
  # under /apps/<id>/) gets the build's absolute asset paths back, so a deep route loads its scripts,
  # and loses the tab's <base> and the script that rewrote its path for one.
  case $look in
    */web/apps/*)
      index="$out/share/carlos-shell/apps/$id/$version/index.html"
      sed -e 's#href="\./#href="/#g' -e 's#src="\./#src="/#g' -e 's#<base href="/apps/[^"]*/"><script>.*</script>##' "$index" > "$index.tmp" && mv "$index.tmp" "$index"
      ;;
  esac
  mv "$out/share/carlos-shell/apps/$id/$version/app.json" "$out/share/carlos-shell/apps/$id/app.json"
  printf '%s\n' "$version" > "$out/share/carlos-shell/apps/$id/current"
done
ls "$out/share/carlos-shell/apps"
cd ..
zig cc -target $arch-linux-musl -static -O2 pkgs/chromium-launch/launch.c -o "$out/bin/chromium-launch"
zig cc -target $arch-linux-musl -static -O2 pkgs/devvm-agent/agent.c -o "$out/bin/carlos-devvm-agent"
file "$out/bin/carlos-shell" "$out/bin/chromium-launch" "$out/bin/carlos-devvm-agent"
cd /tmp && COPYFILE_DISABLE=1 tar --no-xattrs --uid 0 --gid 0 --uname root --gname root -czf "phone-exp$suffix.tgz" phone-exp
echo DONE
JOB
} > /tmp/phone-build.sh

scp -q /tmp/phone-build.sh "$mac:/tmp/"
ssh -o BatchMode=yes "$mac" 'nohup caffeinate -i sh /tmp/phone-build.sh > /tmp/phone-build.log 2>&1 < /dev/null &'
while ssh -o BatchMode=yes "$mac" 'pgrep -f "sh /tmp/phone-build.sh" >/dev/null'; do sleep 10; done
ssh -o BatchMode=yes "$mac" 'tail -4 /tmp/phone-build.log'
ssh -o BatchMode=yes "$mac" 'tail -1 /tmp/phone-build.log' | grep -q DONE || { echo "build failed: ssh $mac cat /tmp/phone-build.log" >&2; exit 1; }
scp -q "$mac:/tmp/phone-exp$suffix.tgz" "$here/dist/carlos-phone$suffix.tgz"
echo "phone/dist/carlos-phone$suffix.tgz ($arch, $(tar xzOf "$here/dist/carlos-phone$suffix.tgz" phone-exp/commit | head -1))"
