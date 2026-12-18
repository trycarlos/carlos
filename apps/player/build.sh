#!/bin/sh
set -eu
cd "$(dirname "$0")"
"${ESBUILD:-esbuild}" main.js --bundle --format=esm --minify --outfile=bundle/player.js
python3 - <<'PY'
import hashlib,json,pathlib
root=pathlib.Path("bundle")
files=[dict(path=p.name,size=p.stat().st_size,sha256=hashlib.sha256(p.read_bytes()).hexdigest())
       for p in sorted(root.iterdir()) if p.name != "files.json"]
(root/"files.json").write_text(json.dumps(dict(version=json.load(open("app.json"))["version"], files=files),indent=2)+"\n")
PY
python3 ../check .
