#!/usr/bin/env python3
"""Regenerates the app table in apps/README.md and apps/catalogue.json from every apps/<id>/app.json.

Usage: python3 apps/catalogue.py   (rewrites the lines between the two CATALOGUE markers, and the JSON)

catalogue.json is for programs: an app store (carlOS's Store) or an installer reads it from the
repository instead of every folder. It carries the catalogue's base address and every app record in
the same shape as app.json, with `source` set to "catalogue".
"""
import hashlib
import json
import pathlib
import re
import sys
import urllib.parse

here = pathlib.Path(__file__).resolve().parent
base = "https://raw.githubusercontent.com/trycarlos/carlos/main/apps/"
ID = re.compile(r'^[a-z0-9-]{1,40}$')
COLOR = re.compile(r'^#[0-9a-f]{6}$')
USE = re.compile(r'^[a-z]+(-[a-z]+)*(:[a-z*-]+)?$')
KINDS = {"shell", "site", "pwa", "light", "lockscreen", "home", "keyboard"}
# The app API levels, copied from system/shell/src/lib/host-api.js (API_LEVEL, API_FLOOR): the catalogue
# refuses an app that needs a newer level than carlOS serves or an older one than its floor.
API_LEVEL = 7
API_FLOOR = 1
# carlOS's own apps join this tuple as they move out of the shell; only these ids may set `system`.
SYSTEM_APPS = ("terminal", "camera", "photos", "files", "music", "people", "phone", "messages", "video", "image", "carousel", "audio", "posts", "deals", "coach", "player")
# The folders the homes gather apps in (`folder` in an app's record); the shell names them
# (system/shell/src/lib/folders.js).
FOLDERS = ("studio",)
# The capabilities only a system app may use (the same names as system/shell/src/lib/permissions.js PRIVILEGED).
PRIVILEGED = ("terminal", "files:all", "people:all", "calls:all", "messages:all", "library:all")
NEEDS = ("camera", "modem", "touch", "keyboard")
GAME_PLAYERS = ("1", "2", "2-4", "online", "daily")
GAME_CONTROLS = ("touch", "keyboard", "controller")
GAME_FAIR = ("winnable", "no-guess")
ACTION_NAME = re.compile(r"^[A-Za-z0-9_.-]{1,128}$")
ACTIONS_MAX = 20
ACTION_DESCRIPTION_MAX = 200
KNOWN_USES = (
    "camera",
    "microphone",
    "screen",
    "location",
    "clipboard-read",
    "bluetooth",
    "notifications",
    "system:battery",
    "system:network",
    "files:pictures",
    "files:downloads",
    "files:videos",
    "files:music",
    "files:documents",
    "files:all",
    "contacts:read",
    "contacts:write",
    "people:read",
    "people:write",
    "people:provide",
    "people:all",
    "calls:provide",
    "calls:all",
    "messages:provide",
    "messages:all",
    "photos:read",
    "photos:write",
    "media",
    "music:read",
    "terminal",
    "games:saves",
    "tile",
    "vibrate",
    "workout",
    "activity:read",
    "fitness:read",
    "fitness:write",
    "live",
    "library:read",
    "library:write",
    "library:all",
    "tasks:contribute",
)
LIGHT_MAX_FILES = 500
LIGHT_MAX_FILE = 5 * 1024 * 1024
LIGHT_MAX_TOTAL = 30 * 1024 * 1024
LIGHT_PATH = 200


def text_of(value):
    return value if isinstance(value, str) else ""


def is_https(value):
    try:
        parts = urllib.parse.urlsplit(value)
    except ValueError:
        return False
    return parts.scheme == "https" and bool(parts.netloc)


def relative_of(value):
    text = text_of(value)
    if text == "":
        return ""
    if len(text) > 200:
        return None
    if "\0" in text or "\\" in text or text.startswith("/"):
        return None
    if ".." in text.split("/"):
        return None
    return text


def https_or_empty(value):
    text = text_of(value)
    if text == "":
        return ""
    return text if is_https(text) else ""


def color_of(value):
    text = text_of(value).strip().lower()
    return text if COLOR.fullmatch(text) else ""


def categories_of(value):
    if not isinstance(value, list):
        return []
    return [item[:40] for item in value if isinstance(item, str)][:10]


def layouts_of(value):
    if not isinstance(value, list):
        return ["phone", "desktop"]
    result = []
    for item in value:
        if item in ("phone", "desktop") and item not in result:
            result.append(item)
    return result


def uses_of(value):
    if not isinstance(value, list):
        return []
    return [item for item in value if isinstance(item, str) and USE.fullmatch(item)][:20]


def needs_of(value):
    """The hardware an app needs: a list from NEEDS, without repeats; None when it is not one."""
    if not isinstance(value, list):
        return None
    result = []
    for item in value:
        if not isinstance(item, str) or item not in NEEDS:
            return None
        if item not in result:
            result.append(item)
    return result


def positive_int_of(value):
    if isinstance(value, bool) or not isinstance(value, int):
        return None
    return value if 1 <= value <= 10000 else None


def api_of(value):
    """The app API level a record names: 1 when it names none, None when it is outside the served range."""
    if value is None:
        return API_FLOOR
    if isinstance(value, bool) or not isinstance(value, int):
        return None
    return value if API_FLOOR <= value <= API_LEVEL else None


def window_of(value):
    if not isinstance(value, dict):
        return None
    width = positive_int_of(value.get("width"))
    height = positive_int_of(value.get("height"))
    if width is None or height is None:
        return None
    result = {"width": width, "height": height, "bare": value.get("bare") is True}
    for field in ("minWidth", "minHeight"):
        if field in value:
            size = positive_int_of(value.get(field))
            if size is None:
                return None
            result[field] = size
    if "resizable" in value:
        if not isinstance(value.get("resizable"), bool):
            return None
        result["resizable"] = value.get("resizable")
    return result


def adapter_of(value):
    if not isinstance(value, dict):
        return None
    run_at = value.get("runAt")
    if run_at not in ("document-idle", "document-start"):
        run_at = "document-idle"
    return {
        "css": relative_of(value.get("css")) or "",
        "js": relative_of(value.get("js")) or "",
        "runAt": run_at,
    }


def icon_of(value):
    if not isinstance(value, dict):
        return {"name": "", "url": "", "file": "", "text": "", "ink": False}
    return {
        "name": text_of(value.get("name")),
        "url": https_or_empty(value.get("url")),
        "file": relative_of(value.get("file")) or "",
        "text": text_of(value.get("text")),
        "ink": value.get("ink") is True,
    }


def suggested_of(value):
    """The system theme a look suggests: an id, "" for none, None when it is not an id."""
    if value is None or value == "":
        return ""
    text = text_of(value)
    return text if ID.fullmatch(text) else None


def lock_of(value):
    if not isinstance(value, dict):
        return None
    theme = suggested_of(value.get("theme"))
    mark = relative_of(value.get("mark"))
    preview = relative_of(value.get("preview"))
    if theme is None or mark is None or preview is None:
        return None
    return {"theme": theme, "mark": mark, "preview": preview}


def home_option_of(value):
    if not isinstance(value, dict):
        return None
    option_id = text_of(value.get("id"))
    name = text_of(value.get("name")).strip()
    if not ID.fullmatch(option_id) or not 1 <= len(name) <= 40:
        return None
    raw = value.get("choices")
    if not isinstance(raw, list) or not 2 <= len(raw) <= 8:
        return None
    choices = []
    for item in raw:
        if not isinstance(item, dict):
            return None
        choice_id = text_of(item.get("id"))
        choice_name = text_of(item.get("name")).strip()
        if not ID.fullmatch(choice_id) or not 1 <= len(choice_name) <= 40 or choice_id in {c["id"] for c in choices}:
            return None
        choices.append({"id": choice_id, "name": choice_name})
    default = text_of(value.get("default"))
    if default not in {choice["id"] for choice in choices}:
        return None
    return {"id": option_id, "name": name, "choices": choices, "default": default}


def keyboard_of(value):
    """A keyboard's own field: the keyboard contract's version it speaks, how it is drawn (its
    layout file in its bundle, or its own page in a frame) and its preview; None when it does not fit."""
    if not isinstance(value, dict):
        return None
    api = value.get("api")
    if not isinstance(api, int) or isinstance(api, bool) or api < 1:
        return None
    mode = "frame" if value.get("mode") == "frame" else "layout"
    layout = relative_of(value.get("layout", "layout.json")) if mode == "layout" else ""
    preview = relative_of(value.get("preview"))
    if layout is None or preview is None or (mode == "layout" and layout == ""):
        return None
    return {"api": api, "mode": mode, "layout": layout, "preview": preview}


def home_of(value):
    if not isinstance(value, dict):
        return None
    theme = suggested_of(value.get("theme"))
    raw_options = value.get("options", [])
    if theme is None or not isinstance(raw_options, list) or len(raw_options) > 8:
        return None
    options = []
    for item in raw_options:
        option = home_option_of(item)
        if option is None or option["id"] in {o["id"] for o in options}:
            return None
        options.append(option)
    preview = relative_of(value.get("preview"))
    if preview is None:
        return None
    return {"theme": theme, "options": options, "preview": preview}


def game_of(value):
    """A game's block: its players, controls, offline play and the replays in its bundle; None when it does not fit."""
    if not isinstance(value, dict):
        return None
    players = value.get("players")
    if not isinstance(players, str) or players not in GAME_PLAYERS:
        return None
    raw_controls = value.get("controls")
    if not isinstance(raw_controls, list):
        return None
    controls = []
    for item in raw_controls:
        if not isinstance(item, str) or item not in GAME_CONTROLS or item in controls:
            return None
        controls.append(item)
    offline = value.get("offline")
    if not isinstance(offline, bool):
        return None
    record = {"players": players, "controls": controls, "offline": offline}
    fair = value.get("fair")
    if fair is not None:
        if fair not in GAME_FAIR:
            return None
        record["fair"] = fair
    preview = value.get("preview")
    if preview is not None:
        if not isinstance(preview, dict):
            return None
        raw = preview.get("replays")
        if not isinstance(raw, list) or len(raw) > 20:
            return None
        replays = []
        for item in raw:
            path = relative_of(item)
            if path is None or path == "" or path in replays:
                return None
            replays.append(path)
        record["preview"] = {"replays": replays}
    return record


def actions_of(value):
    """An app's actions block: WebMCP tool names and one-line descriptions; None when it does not fit."""
    if not isinstance(value, list) or len(value) > ACTIONS_MAX:
        return None
    actions = []
    seen = set()
    for item in value:
        if not isinstance(item, dict):
            return None
        name = item.get("name")
        description = item.get("description")
        if not isinstance(name, str) or ACTION_NAME.fullmatch(name) is None or name in seen:
            return None
        if not isinstance(description, str) or description.strip() == "" or len(description) > ACTION_DESCRIPTION_MAX:
            return None
        seen.add(name)
        actions.append({"name": name, "description": description})
    return actions


def tested_of(value):
    if not isinstance(value, list):
        return []
    result = []
    for item in value:
        if not isinstance(item, dict):
            continue
        result.append({
            "date": text_of(item.get("date")),
            "device": text_of(item.get("device")),
            "os": text_of(item.get("os")),
        })
    return result[:10]


def entry_of(kind, value):
    text = text_of(value)
    if kind == "shell":
        return "" if text == "" else None
    if kind in ("site", "pwa"):
        return text if is_https(text) else None
    if is_https(text):
        return None
    relative = relative_of(value)
    if relative is None or not relative.endswith("/"):
        return None
    return relative


def light_file_path(value):
    if not isinstance(value, str) or value == "" or len(value) > LIGHT_PATH:
        return False
    if "\\" in value or value.startswith("/"):
        return False
    return all(part not in ("", ".", "..") for part in value.split("/"))


def sha256_of(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def validate_light(record, manifest, write=True):
    app_id = record["id"]

    def refuse(problem):
        print(f"{app_id}: {problem}", file=sys.stderr)
        raise SystemExit(1)

    folder = manifest.parent / record["entry"]
    if not folder.is_dir():
        refuse("entry")
    listing_file = folder / "files.json"
    if not listing_file.is_file():
        refuse("files.json")
    try:
        listing = json.loads(listing_file.read_text())
    except (OSError, json.JSONDecodeError):
        refuse("files.json")
    if not isinstance(listing, dict):
        refuse("files.json")
    if listing.get("version") != record["version"]:
        refuse("files.json version")
    listed_items = listing.get("files")
    if not isinstance(listed_items, list):
        refuse("files.json files")

    actual = {}
    for path in folder.rglob("*"):
        if not path.is_file():
            continue
        relative = path.relative_to(folder).as_posix()
        if relative == "files.json":
            continue
        if not light_file_path(relative):
            refuse(f"files.json path {relative}")
        size = path.stat().st_size
        if size > LIGHT_MAX_FILE:
            refuse(f"files.json size of {relative}")
        actual[relative] = (size, sha256_of(path))
    if len(actual) > LIGHT_MAX_FILES:
        refuse("files.json files")
    if sum(size for size, _digest in actual.values()) > LIGHT_MAX_TOTAL:
        refuse("files.json total size")

    listed = []
    previous = None
    seen = set()
    for item in listed_items:
        if not isinstance(item, dict):
            refuse("files.json files")
        relative = item.get("path")
        size = item.get("size")
        digest = item.get("sha256")
        if not light_file_path(relative):
            refuse("files.json path")
        if isinstance(size, bool) or not isinstance(size, int) or size < 0:
            refuse(f"files.json size of {relative}")
        if relative in seen:
            refuse(f"files.json duplicate {relative}")
        if previous is not None and relative <= previous:
            refuse("files.json order")
        previous = relative
        seen.add(relative)
        if size > LIGHT_MAX_FILE:
            refuse(f"files.json size of {relative}")
        if digest is not None and (not isinstance(digest, str) or re.fullmatch(r"[0-9a-f]{64}", digest) is None):
            refuse(f"files.json sha256 of {relative}")
        if digest is None and not write:
            refuse(f"files.json sha256 of {relative}")
        if digest is not None and digest != actual.get(relative, (0, ""))[1]:
            refuse(f"files.json sha256 of {relative}")
        listed.append({"path": relative, "size": size, "sha256": actual.get(relative, (0, ""))[1]})
    if len(listed) > LIGHT_MAX_FILES:
        refuse("files.json files")
    if sum(item["size"] for item in listed) > LIGHT_MAX_TOTAL:
        refuse("files.json total size")

    missing = sorted(actual.keys() - seen)
    unexpected = sorted(seen - actual.keys())
    changed = sorted(path for path in actual.keys() & seen if actual[path][0] != next(item["size"] for item in listed if item["path"] == path))
    if missing:
        refuse(f"files.json missing {missing[0]}")
    if unexpected:
        refuse(f"files.json unexpected {unexpected[0]}")
    if changed:
        refuse(f"files.json size of {changed[0]}")

    if write:
        listing_file.write_text(json.dumps({"version": record["version"], "files": listed}, indent=2) + "\n")
    files_hash = hashlib.sha256(listing_file.read_bytes()).hexdigest()
    return listed, files_hash


def app_of(raw, where, write=True):
    item = raw if isinstance(raw, dict) else {}
    app_id = text_of(item.get("id"))

    def refuse(field):
        print(f"{app_id or where.parent.name}: {field}", file=sys.stderr)
        raise SystemExit(1)

    if not ID.fullmatch(app_id):
        refuse("id")
    kind = text_of(item.get("kind"))
    if kind not in KINDS:
        refuse("kind")
    name = text_of(item.get("name")).strip()
    if not 1 <= len(name) <= 60:
        refuse("name")
    entry = entry_of(kind, item.get("entry"))
    if entry is None:
        refuse("entry")
    version = text_of(item.get("version"))[:40]
    if kind in ("light", "lockscreen", "home", "keyboard") and version == "":
        refuse("version")
    system = item.get("system") is True
    if system and app_id not in SYSTEM_APPS:
        refuse("system")
    folder = text_of(item.get("folder"))
    if folder != "" and folder not in FOLDERS:
        refuse("folder")
    api = None
    if kind in ("light", "lockscreen", "home", "keyboard"):
        api = api_of(item.get("api"))
        if api is None:
            refuse("api")
    lock = None
    if kind == "lockscreen":
        lock = lock_of(item.get("lock"))
        if lock is None:
            refuse("lock")
    home = None
    if kind == "home":
        home = home_of(item.get("home"))
        if home is None:
            refuse("home")
    keyboard = None
    if kind == "keyboard":
        keyboard = keyboard_of(item.get("keyboard"))
        if keyboard is None:
            refuse("keyboard")
    game = None
    if "game" in item:
        game = game_of(item.get("game"))
        if game is None:
            refuse("game")
    actions = None
    if "actions" in item:
        actions = actions_of(item.get("actions"))
        if actions is None:
            refuse("actions")
    needs = None
    if "needs" in item:
        needs = needs_of(item.get("needs"))
        if needs is None:
            refuse("needs")
    uses = uses_of(item.get("uses"))
    for use in uses:
        if use not in KNOWN_USES:
            refuse(f"uses {use}")
        if use in PRIVILEGED and not system:
            refuse(f"uses {use}")
    record = {
        "id": app_id,
        "kind": kind,
        "name": name,
        "description": text_of(item.get("description"))[:300],
        "icon": icon_of(item.get("icon")),
        "color": color_of(item.get("color")),
        "categories": categories_of(item.get("categories")),
        "layouts": layouts_of(item.get("layouts")),
        "entry": entry,
        "window": window_of(item.get("window")),
        "adapter": adapter_of(item.get("adapter")),
        "uses": uses,
        "version": version,
        "filesHash": "",
        "lock": lock,
        "home": home,
        "source": "catalogue",
        "tested": tested_of(item.get("tested")),
    }
    if needs is not None:
        record["needs"] = needs
    if keyboard is not None:
        record["keyboard"] = keyboard
    if game is not None:
        record["game"] = game
    if actions is not None:
        record["actions"] = actions
    if api is not None and "api" in item:
        record["api"] = api
    if system:
        record["system"] = True
    if folder != "":
        record["folder"] = folder
    if kind in ("light", "lockscreen", "home", "keyboard"):
        # A folder with a package.json is built by `light build`, which writes files.json; the
        # catalogue only verifies it (and its sha256). A folder without one (the keyboard) has no
        # build, so the catalogue writes its files.json here.
        built = (where.parent / "package.json").is_file()
        listed, files_hash = validate_light(record, where, write and not built)
        record["filesHash"] = files_hash
        paths = {item["path"] for item in listed}
        if kind == "lockscreen":
            for field in ("mark", "preview"):
                path = lock[field]
                if path != "" and path not in paths:
                    refuse(f"lock {field}")
        if kind == "home" and home["preview"] != "" and home["preview"] not in paths:
            refuse("home preview")
        if kind == "keyboard":
            for field in ("layout", "preview"):
                path = keyboard[field]
                if path != "" and path not in paths:
                    refuse(f"keyboard {field}")
        if game is not None and "preview" in game:
            for path in game["preview"]["replays"]:
                if path not in paths:
                    refuse(f"game preview {path}")
    return record


def main():
    entries = []
    for manifest in sorted(here.glob('*/app.json')):
        raw = json.loads(manifest.read_text())
        # carlOS's own apps are checked like any other but neither listed nor rewritten: they ship
        # inside carlOS and update with it, never from the catalogue (the Store refuses them).
        if isinstance(raw, dict) and raw.get("system") is True:
            app_of(raw, manifest, write=False)
            continue
        entries.append(app_of(raw, manifest))
    entries.sort(key=lambda app: app["id"])

    defaults = []
    defaults_file = here / 'defaults.json'
    if defaults_file.exists():
        raw = json.loads(defaults_file.read_text())
        if not isinstance(raw, list):
            print("defaults.json: defaults", file=sys.stderr)
            raise SystemExit(1)
        known = {app["id"] for app in entries}
        for item in raw:
            record = item if isinstance(item, dict) else {}
            app_id = text_of(record.get("id"))
            if app_id not in known:
                print(f"{app_id or 'defaults'}: id", file=sys.stderr)
                raise SystemExit(1)
            defaults.append({"id": app_id, "start": record.get("start") is True})

    rows = []
    for app in entries:
        tested = app["tested"]
        last = tested[0] if tested else {}
        where = f"{last.get('device', '?')}, {last.get('os', '?')} ({last.get('date', '?')})" if last else 'not tested yet'
        rows.append(
            f"| [{app['name']}]({app['id']}/) | {app['description']} | {app['kind']} | "
            f"{', '.join(app['layouts'])} | {where} |"
        )

    table = ['| App | What it is | Kind | Layouts | Last tested on |', '|---|---|---|---|---|', *rows]
    readme = here / 'README.md'
    text = readme.read_text()
    start, end = '<!-- CATALOGUE:START -->', '<!-- CATALOGUE:END -->'
    before, rest = text.split(start, 1)
    _, after = rest.split(end, 1)
    readme.write_text(f"{before}{start}\n{chr(10).join(table)}\n{end}{after}")
    catalogue = json.dumps({'base': base, 'apps': entries, 'defaults': defaults}, ensure_ascii=False, indent=2) + '\n'
    (here / 'catalogue.json').write_text(catalogue)
    demo = here.parent / 'system' / 'shell' / 'public' / 'demo' / 'catalogue.json'
    demo.parent.mkdir(parents=True, exist_ok=True)
    demo.write_text(catalogue)
    print(f"{len(rows)} app(s) in the catalogue")


if __name__ == "__main__":
    main()
