#!/bin/sh
# Stages what the image carries in dist/image (pkgs/carlos-shell copies it): the backend for aarch64
# Linux (static, musl; scriptc cross-compiles with zig), the page, and the light files the page
# loads. scripts/builder runs this before every build.
set -eu
cd "$(dirname "$0")"
rm -rf dist/image
SCRIPTC_TARGET=aarch64-linux-musl npx scriptc build backend.ts -o dist/image/bin/carlos-shell --npm-static @lightstart/light
rm -f dist/image/bin/*.ll
# The development environment's terminal agent (pkgs/devvm-agent), static so it runs inside Alpine.
zig cc -target aarch64-linux-musl -static -s -O2 -Wall -Wextra -o dist/image/bin/carlos-devvm-agent ../pkgs/devvm-agent/agent.c
mkdir -p dist/image/share/carlos-shell/light/native/desktop
# The page: the light app in app/, built (one bundle, no inline script, so the installed web app's
# CSP and Trusted Types accept it). It finds the backend's bridge on its own.
app/build.sh dist/image/share/carlos-shell/web
cp light/packages/light/native/desktop/client.js dist/image/share/carlos-shell/light/native/desktop/
# The apps, lock screens, homes and keyboards carlOS ships, as system packages (the backend's
# --system-apps, beside web/): <id>/app.json, <id>/current naming the version, and <id>/<version>/
# the bundle the page carries.
for look in dist/image/share/carlos-shell/web/apps/*/ dist/image/share/carlos-shell/web/locks/*/ dist/image/share/carlos-shell/web/homes/*/ dist/image/share/carlos-shell/web/keyboards/*/; do
  id=$(basename "$look")
  # Only carlOS's own apps ship as system packages; the others (the games) come from the Store.
  case $look in
    */web/apps/*)
      node -e 'process.exit(JSON.parse(require("fs").readFileSync(process.argv[1], "utf8")).system === true ? 0 : 1)' "$look/app.json" || continue
      ;;
  esac
  version=$(node -p 'JSON.parse(require("fs").readFileSync(process.argv[1], "utf8")).version' "$look/app.json")
  mkdir -p "dist/image/share/carlos-shell/apps/$id/$version"
  cp -R "$look". "dist/image/share/carlos-shell/apps/$id/$version/"
  # An app's bundle is served at the root of its own origin: the page's copy (made relative for a tab,
  # under /apps/<id>/) gets the build's absolute asset paths back, so a deep route loads its scripts,
  # and loses the tab's <base> and the script that rewrote its path for one.
  case $look in
    */web/apps/*)
      index="dist/image/share/carlos-shell/apps/$id/$version/index.html"
      sed -e 's#href="\./#href="/#g' -e 's#src="\./#src="/#g' -e 's#<base href="/apps/[^"]*/"><script>.*</script>##' "$index" > "$index.tmp" && mv "$index.tmp" "$index"
      ;;
  esac
  mv "dist/image/share/carlos-shell/apps/$id/$version/app.json" "dist/image/share/carlos-shell/apps/$id/app.json"
  printf '%s\n' "$version" > "dist/image/share/carlos-shell/apps/$id/current"
done
