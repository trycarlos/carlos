#!/bin/sh
# apps/keyboard-abnt2/build.sh: a layout keyboard has no build, only its files: files.json written
# from the bundle (every file but itself, sorted, with its size), and the bundle copied into the
# shell's page, which carries carlOS's keyboards as system packages (phone/build.sh) and loads them
# in its demo and tests.
set -eu
dir=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
python3 - "$dir" <<'PY'
import json, pathlib, sys
root = pathlib.Path(sys.argv[1]); bundle = root / "bundle"
version = json.loads((root / "app.json").read_text())["version"]
files = sorted(({"path": p.relative_to(bundle).as_posix(), "size": p.stat().st_size} for p in bundle.rglob("*") if p.is_file() and p.name != "files.json"), key=lambda f: f["path"])
(bundle / "files.json").write_text(json.dumps({"version": version, "files": files}, indent=2) + "\n")
PY
keyboards="$dir/../../shell/app/public/keyboards/$(basename "$dir")"
rm -rf "$keyboards" && mkdir -p "$keyboards"
cp -R "$dir/bundle/." "$keyboards/"
cp "$dir/app.json" "$keyboards/app.json"
echo "copied to $keyboards"
