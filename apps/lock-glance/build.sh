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
# /locks/<id>/ in the shell's page in a tab.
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

# The look's preview for Settings: the built face with the dev stub, 390 x 844 scaled to 195 x 422.
node scripts/preview.mjs bundle

# Refresh files.json now that the preview is in the bundle.
python3 - "$dir" <<'PY'
import json, pathlib, sys
root = pathlib.Path(sys.argv[1]); bundle = root / "bundle"
version = json.loads((root / "app.json").read_text())["version"]
files = sorted(({"path": p.relative_to(bundle).as_posix(), "size": p.stat().st_size} for p in bundle.rglob("*") if p.is_file() and p.name != "files.json"), key=lambda f: f["path"])
(bundle / "files.json").write_text(json.dumps({"version": version, "files": files}, indent=2) + "\n")
PY

# The shell's demo and tests load the package from the page's own build.
locks="$dir/../../shell/app/public/locks/$(basename "$dir")"
rm -rf "$locks" && mkdir -p "$locks"
cp -R bundle/. "$locks/"
cp app.json "$locks/app.json"
echo "copied to $locks"
