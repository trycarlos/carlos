# @carlos/build

The carlOS build extension for [`light build`](https://github.com/alantriesagain/light): it turns
an app's build into the bundle its record names, with the `files.json` the catalogue reads, and
builds the copies the shell's page carries. `light build` in an app folder does the whole of it; the
shell's page adds `--apps` (see [The shell's copies](#the-shells-copies)).

The extension acts only when `app.json` is a kind it builds: `light`, `lockscreen` or `home`. Any
other folder is left to Light's own build. It also adds three commands: `light carlos:check`
checks one app folder, `light carlos:catalogue` regenerates carlOS's catalogue from the repository
root, and `light carlos:deps` points an app's dependencies at a release or at local checkouts.

## Using it

An app names the package in its own `package.json`:

```json
{
  "devDependencies": {
    "@carlos/build": "link:../../packages/carlos-build"
  },
  "light": {
    "packages": ["@carlos/build"]
  }
}
```

Then `pnpm exec light build` writes the app's bundle. `--base <path>` builds a second copy for the
shell's page in a tab (see [The route script](#the-route-script)); `--out` and `--flat` keep the
meaning Light gives them.

### Checking an app and the catalogue

```sh
pnpm exec light carlos:check [folder] [--sleep] [--sizes]
```

`light carlos:check` checks one app folder and writes nothing, reporting one OK or problem line
each: the record, its `api` level against carlOS's floor and served level, its `uses` and `needs`,
a bundle's `files.json` and its total JavaScript against the 600 KB budget, and a Light app's `en`
and `pt` locale folders. With `--sleep` it opens the bundle in headless Chromium and checks it
comes back as it was; with `--sizes` it opens it at 360, 800 and 1280 px and fails when the page
scrolls sideways. A failure exits non-zero; a missing locale only warns.

```sh
light carlos:catalogue
```

Run from the carlOS repository's root, `light carlos:catalogue` validates every
`apps/<id>/app.json`, writes `apps/catalogue.json`, the table in `apps/README.md`, the shell's demo
copy and every bundle's `files.json`. Outside the carlOS repository it says it is for the carlOS
catalogue and exits non-zero.

Both commands read the app record tables from `docs/api/current.json` in a carlOS checkout, or
from the copy packed beside the package outside it: the levels, capabilities, uses, privileged
capabilities, system apps, folders and needs.

### Changing an app's dependencies

```sh
pnpm exec light carlos:deps release [version] [--manifest <url-or-path>] [folder]
pnpm exec light carlos:deps local [--carlos <dir>] [--light <dir>] [folder]
```

`light carlos:deps release` rewrites every `@carlos/*` and `@lightstart/*` entry in the app's
`dependencies` and `devDependencies` to the URL the release manifest lists for it, leaving other
dependencies and the key order alone. The manifest is `--manifest` when given (an http(s) URL or a
local path), else `https://github.com/trycarlos/carlos/releases/download/vVERSION/release.json`
for a `version`, else the newest release's
`https://github.com/trycarlos/carlos/releases/latest/download/release.json`. A dependency the
manifest does not list (a private Light package, or a package not in the release) fails naming it
and writes nothing. The folder's `pnpm-workspace.yaml` is created from the template's content when
missing, or has only the missing `blockExoticSubdeps: false` and `allowBuilds: esbuild: true`
added; a conflicting value fails. It prints what changed and `run pnpm install`.

`light carlos:deps local` rewrites the same entries to `link:` paths relative to the app folder:
`@carlos/<name>` to the carlOS checkout's `packages/` folder whose `package.json` has that name,
and `@lightstart/<name>` to the Light checkout's. The carlOS checkout defaults to the nearest parent
with `LIGHT` and `packages/carlos-host`; Light defaults to `LIGHT_DIR` or `<carlOS>/../light`.
Outside a carlOS checkout pass `--carlos` and `--light`. It makes the same `pnpm-workspace.yaml`
changes and prints what changed and `run pnpm install`.

### The shell's copies

The shell's page has no `app.json`: it is a Light app that carries copies of other apps in
`public/apps/<id>/` (its system apps and the catalogue's `light` apps), `public/locks/<id>/`,
`public/homes/<id>/` and `public/keyboards/<id>/`, each the bundle beside its `app.json`. `--apps <dir>` refreshes them from the app folders in `<dir>`
(resolved against the root; the shell uses `../../apps`) before the page is built, for every id a
public folder already names:

- `public/apps/<id>` runs `pnpm exec light build --out <that folder> --flat --base /apps/<id>` in
  `<dir>/<id>`, then copies the app's `app.json` in beside the bundle. An app's output is the
  build's output when it fails.
- `public/locks/<id>`, `public/homes/<id>` and `public/keyboards/<id>` are components, whose bundles
  already use relative paths: the folder is replaced with a copy of `<dir>/<id>/<entry>` (the
  record's `entry`) and its `app.json`, with no rebuild.
- An id with no folder in `<dir>` fails the build naming it.

The page's own `light build` without `--apps` uses the committed copies as they are, so a plain
build (the phone's, `system/shell/build.sh`) does not need the app folders beside it.

## What it does

| Step | What |
|---|---|
| `relative` | A look's `index.html`: every root-relative `href="/` and `src="/` becomes `./`, so the bundle works at its own origin and under a folder of the shell's page. |
| `preview` | A look's picture for Settings: serves the build with the shell's fonts, wallpapers and icons, opens it at 390 × 844 with its dev stand-in, waits until it is drawn, and writes the 195 × 422 PNG the record names. |
| `route` | A `light` app built under a base: a small script at the start of `<head>` that turns a tab's `?__route=` back into a path. |
| `files` | Last: `files.json`, every output but itself with its path, size and SHA-256, sorted, as `light carlos:catalogue` writes it, after refusing a bundle the catalogue's limits or paths would refuse. |

### The output folder

With no `--out`, the build goes straight into the folder `app.json`'s `entry` names (`bundle/`),
replacing it (Light's `flat`). With `--out`, that folder is used and `--flat` is taken as passed.

### No files for a static host

Light's build also writes `404.html`, `robots.txt` and `_headers` for an app published on a static
host. The backend serves an app's bundle itself, so the extension sets `api.options.hosting = false`
and they are not written. The shell's own page, which is published, keeps them.

### The preview

`lockscreen` and `home` records name their picture in `lock.preview` / `home.preview`. The step
waits for the network to be idle, `document.fonts.ready`, a rendered root with text and two frames.
A look whose stand-in needs a different address sets `lock.previewQuery` / `home.previewQuery`
(home-mustache's `music=0` leaves the moving music line out of its picture).

### The route script

The shell opens a deep route in a tab as `<base>?__route=<route>`, because a path under the folder
would reach the page's own server. A `light` app built with `--base /apps/<id>` gets a script that,
when `__route` is there, removes it and replaces the address with the base, the route, the rest of
the query and the hash. Light's base already rewrites the asset paths and the router; nothing else
changes.

## Tests

`pnpm test` runs the tests under `test/`: `files.json` and its limits, the path rewrites, the route
script, reading the record, the carried apps' actions and build arguments, the record and bundle
rules the catalogue and check use, the check's output, and the dependency rewrites and
`pnpm-workspace.yaml` updates of `light carlos:deps`.
