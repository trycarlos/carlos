#!/bin/sh
# Builds carlOS's binaries on the Mac and fetches them: the backend (static musl)
# with the page (system/shell, built) and light's client, and
# chromium-launch (static musl). No builder VM: one cross-compile, a minute or two.
#
#   distribution/build.sh [aarch64|x86_64]
#
# aarch64 (the default) is the phone's: platforms/phone/dist/carlos-phone.tgz, /tmp/phone-exp.tgz on the Mac.
# x86_64 is for PCs and their virtual machines: platforms/phone/dist/carlos-phone-x86_64.tgz,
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
  *) echo "usage: distribution/build.sh [aarch64|x86_64]" >&2; exit 2 ;;
esac
here=$(cd "$(dirname "$0")" && pwd)
root=$(cd "$here/.." && pwd)
outdir="$root/platforms/phone/dist"
mkdir -p "$outdir"

# Light is built at the commit carlOS pins (LIGHT), here and on the Mac: a checkout that has
# fallen behind stops the build instead of going into it (scripts/pin-light moves the pin).
light=$(cat "$root/LIGHT")
mine=$(git -C "${LIGHT_DIR:-$root/../light}" rev-parse HEAD)
if [ "$mine" != "$light" ]; then
  echo "distribution/build.sh: Light here is at $mine, carlOS pins $light (LIGHT): check out the pin, or move it with scripts/pin-light and commit it" >&2
  exit 1
fi

# CARLOS_BUILD_REF builds another commit than HEAD (platforms/phone/dev passes its working tree's, from git stash create).
git -C "$root" push -q -f mac "${CARLOS_BUILD_REF:-HEAD}:refs/heads/phone-build"

{ printf 'arch=%s\nsuffix=%s\nlight=%s\n' "$arch" "$suffix" "$light"; cat <<'JOB'
export PATH=$HOME/.local/bin:/run/current-system/sw/bin:/opt/homebrew/bin:$PATH
set -eu
rm -rf /tmp/phone-src
git clone -q --no-hardlinks --branch phone-build ~/Projects/carlos /tmp/phone-src
if [ "$(git -C ~/Projects/light rev-parse HEAD)" != "$light" ]; then
  echo "the Mac's Light is at $(git -C ~/Projects/light rev-parse --short HEAD), carlOS pins ${light%"${light#???????}"}: sync it (AGENTS.local.md, Syncing the Mac)" >&2
  exit 1
fi
# The shell's dependencies and light come from the Mac's own checkouts, read-only, installed from
# their lockfiles (the shell, the page and carlOS's own packages, each linking Light beside it).
# carlOS's own packages (@carlos/*) are the clone's: the Mac's node_modules link them to its own
# checkout, which is whatever was synced last, so a change to packages/ went into no build that the
# Mac had not been reset to (0.3.5's second colour reached the phone without its styles).
for dir in system/backend system/shell packages/carlos-models packages/carlos-ui packages/carlos-ai; do
  (cd ~/Projects/carlos/$dir && pnpm install --frozen-lockfile --prefer-offline --reporter=silent || { echo "pnpm install failed in $dir:" >&2; pnpm install --frozen-lockfile --prefer-offline >&2; exit 1; })
done
# scriptc runs the TypeScript checker it bundles (tsc-ts) as a program, and pnpm can unpack it
# without its execute bit (a fresh node_modules after 2026-12-15's move did): the build then
# stopped at "TypeScript server startup: Permission denied".
find -L ~/Projects/carlos/system/backend/node_modules/.pnpm -path "*/tsc-ts/lib/tsc-ts" -type f -exec chmod +x {} + 2>/dev/null || :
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
for dir in system/backend system/shell packages/carlos-models packages/carlos-ui packages/carlos-ai; do
  link_modules "$dir"
done
rm -f /tmp/phone-src/system/backend/light && ln -s ~/Projects/light /tmp/phone-src/system/backend/light
cd /tmp/phone-src
out=/tmp/phone-exp
rm -rf "$out" "/tmp/phone-exp$suffix.tgz"
mkdir -p "$out/bin" "$out/share/carlos-shell/light/native/desktop"
{ git log --oneline -1; echo "light $light"; } > "$out/commit"
cd system/backend
# At scriptc 0.5.0's default -O2 a model write crashes in its runtime (scr_dyn_typed_ref_materialize
# under the store's add; vercel-labs/scriptc#4887); -O0 runs it. Back to the default once scriptc fixes it.
SCRIPTC_TARGET=$arch-linux-musl npx scriptc build backend.ts -o "$out/bin/carlos-shell" --optimization dev
rm -f "$out"/bin/*.ll
CARLOS_PAGE_INSTALL=0 ../shell/build.sh "$out/share/carlos-shell/web"
cp light/packages/light/native/desktop/client.js "$out/share/carlos-shell/light/native/desktop/"
# The apps, lock screens, homes and keyboards carlOS ships, as system packages (the backend's
# --system-apps, beside web/): <id>/app.json, <id>/current naming the version, and <id>/<version>/
# the repository's bundle. The page carries the same ids in web/ for its demo and tests, and names
# which ones to build; their files come from apps/<id>/, from the repository root beside system/backend/.
repo=$(cd ../.. && pwd)
# Player ships with the shell so its private media route and app update together.
mkdir -p "$out/share/carlos-shell/web/apps/player"
cp -R "$repo/apps/player/bundle/." "$out/share/carlos-shell/web/apps/player/"
for look in "$out"/share/carlos-shell/web/apps/*/ "$out"/share/carlos-shell/web/locks/*/ "$out"/share/carlos-shell/web/homes/*/ "$out"/share/carlos-shell/web/keyboards/*/; do
  id=$(basename "$look")
  app="$repo/apps/$id"
  # Of the apps the page carries only carlOS's own ship as system packages: the others (the games)
  # are there for the demo in a tab, and a phone installs them from the Store, where they update.
  case $look in
    */web/apps/*)
      node -e 'process.exit(JSON.parse(require("fs").readFileSync(process.argv[1], "utf8")).system === true ? 0 : 1)' "$app/app.json" || continue
      ;;
  esac
  version=$(node -p 'JSON.parse(require("fs").readFileSync(process.argv[1], "utf8")).version' "$app/app.json")
  entry=$(node -p 'JSON.parse(require("fs").readFileSync(process.argv[1], "utf8")).entry' "$app/app.json")
  mkdir -p "$out/share/carlos-shell/apps/$id/$version"
  cp -R "$app/$entry". "$out/share/carlos-shell/apps/$id/$version/"
  cp "$app/app.json" "$out/share/carlos-shell/apps/$id/app.json"
  printf '%s\n' "$version" > "$out/share/carlos-shell/apps/$id/current"
done
ls "$out/share/carlos-shell/apps"
cd ../..
zig cc -target $arch-linux-musl -static -O2 system/native/chromium-launch/launch.c -o "$out/bin/chromium-launch"
zig cc -target $arch-linux-musl -static -O2 system/native/devvm-agent/agent.c -o "$out/bin/carlos-devvm-agent"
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
scp -q "$mac:/tmp/phone-exp$suffix.tgz" "$outdir/carlos-phone$suffix.tgz"
echo "platforms/phone/dist/carlos-phone$suffix.tgz ($arch, $(tar xzOf "$outdir/carlos-phone$suffix.tgz" phone-exp/commit | head -1))"
