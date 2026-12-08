#!/bin/sh
set -eu

dir=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
cd "$dir"

./node_modules/.bin/light build

build=$(readlink -f .deployed/current)
rm -rf bundle
mkdir -p bundle
cp -R "$build"/. bundle/
# Relative asset paths, so the same bundle works at the root of its own origin on carlOS and under
# /apps/<id>/ in the shell's page in a tab.
sed -i -e 's#href="/#href="./#g' -e 's#src="/#src="./#g' bundle/index.html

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
echo "copied to $apps"
