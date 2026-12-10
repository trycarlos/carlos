#!/bin/sh
set -eu

dir=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
cd "$dir"

./node_modules/.bin/light build

build=$(readlink -f .deployed/current)
theme="$dir/../../packages/carlos-games/cards/themes/classic"
mkdir -p "$build/cards/classic"
cp "$theme"/*.svg "$build/cards/classic/"
rm -rf bundle
mkdir -p bundle
cp -R "$build"/. bundle/

python3 - "$dir" <<'PY'
import json
import pathlib
import sys

root = pathlib.Path(sys.argv[1])
version = json.loads((root / "app.json").read_text())["version"]
bundle = root / "bundle"
files = []
for path in bundle.rglob("*"):
    if not path.is_file():
        continue
    relative = path.relative_to(bundle).as_posix()
    if relative == "files.json":
        continue
    files.append({"path": relative, "size": path.stat().st_size})
files.sort(key=lambda item: item["path"])
(bundle / "files.json").write_text(json.dumps({"version": version, "files": files}, indent=2) + "\n")
total = sum(item["size"] for item in files)
print(f"bundle: {len(files)} file(s), {total} bytes, version {version}")
PY

# The shell's demo and tests load the package from the page's own build.
apps="$dir/../../shell/app/public/apps/$(basename "$dir")"
rm -rf "$apps" && mkdir -p "$apps"
cp -R bundle/. "$apps/"
cp app.json "$apps/app.json"
# On carlOS an app is served at the root of its own origin, so the bundle keeps the build's absolute
# asset paths (a deep route, /photo/<name> or /folder/<path>, loads correctly). In the shell's page in
# a tab it sits under /apps/<id>/, so the copy there uses relative paths instead.
sed -i -e 's#href="/#href="./#g' -e 's#src="/#src="./#g' "$apps/index.html"
# Its router knows only the root, so the copy names its folder as the base for its files and tells
# the router its path: the route the shell put in ?__route=, else the path without that folder (the address bar of a frame in a tab is nobody's to read).
sed -i "s#<head>#<head><base href=\"/apps/$(basename "$dir")/\"><script>(function(){var q=new URLSearchParams(location.search),r=q.get(\"__route\");q.delete(\"__route\");var s=q.toString();history.replaceState(history.state,\"\",r!==null?r+(s?(r.indexOf(\"?\")<0?\"?\":\"\&\")+s:\"\"):(location.pathname.slice(\"/apps/$(basename "$dir")\".length)||\"/\")+location.search+location.hash)})()</script>#" "$apps/index.html"
echo "copied to $apps"
