# Making an app

Start with [`apps/template/`](../../apps/template/): a Light app with a record, one screen, a test
and the host client wired. Copy it, name it, and change what it does. This page is the whole of the
record and the pieces around it.

## Contents

- [The record](#the-record)
- [What the app may use](#what-the-app-may-use)
- [The bundle](#the-bundle)
- [The host client](#the-host-client)
- [A lock screen, a home or a keyboard](#a-lock-screen-a-home-or-a-keyboard)

## The record

Every app is one `app.json` in `apps/<id>/`. The catalogue reads it, the Store installs it, and
carlOS opens the app from it. The required fields are `id`, `kind`, `name`, `entry` and, for a
`light`, `lockscreen`, `home` or `keyboard` bundle, `version`.

```json
{
  "id": "hello",
  "kind": "light",
  "name": "Hello",
  "description": "One line on what the app is.",
  "icon": { "name": "", "url": "", "file": "", "text": "H", "ink": false },
  "color": "#f0a30a",
  "categories": ["Make"],
  "layouts": ["phone", "desktop"],
  "entry": "bundle/",
  "window": null,
  "adapter": null,
  "uses": ["notifications"],
  "needs": [],
  "version": "0.1.0",
  "tested": []
}
```

- `id`: `[a-z0-9-]{1,40}`, and the folder's name.
- `kind`: `site`, `pwa`, `light`, `lockscreen`, `home` or `keyboard`.
- `name`: 1 to 60 characters.
- `description`: one line, at most 300 characters. Say what it is, not why it is good.
- `icon`: `name` (an icon of the shell's set), `url` (https), `file` (beside the record, such as
  `icon.png`), `text` (a letter or two drawn on the colour) and `ink` (draw the letter dark). Leave
  each one empty when it is not used.
- `color`: `#rrggbb`, the tile's and the bars' colour; `""` when there is none.
- `categories`: at most 10 short strings.
- `layouts`: `phone` and/or `desktop`. On a desktop an app that lacks `desktop` opens in a
  phone-shaped window (412 × 860) that does not resize and has no maximise.
- `entry`: for a `site` or a `pwa`, its https address; for a `light`, `lockscreen`, `home` or
  `keyboard`, the bundle's folder relative to the record, ending in `/` (`"bundle/"`).
- `window`: a desktop window's `{ "width", "height", "bare" }`, or `null`. It may also name
  `minWidth` and `minHeight` (whole numbers of pixels; the shell's minimum by default) and
  `resizable` (`true` by default; `false` hides the resize handles and the maximise button). Each
  new field is written only when it is named.
- `adapter`: a site's phone layout, `{ "css", "js", "runAt" }`, or `null` (see
  [publishing.md](publishing.md)).
- `uses`: the permissions the app may ask for. The next section.
- `needs`: optional hardware without which the app is not offered: `camera`, `modem`, `touch` or
  `keyboard`. Written only when it is named.
- `version`: the app's version. A bundle's version must match its `files.json`. Raise it on every
  change.
- `tested`: at most 10 entries of `date`, `device` and `os`, newest first.
- `notes`: anything a person should know first; the catalogue leaves it out.

A `lockscreen` adds `lock` (`theme`, `mark`, `preview`), a `home` adds `home` (`theme`, `options`,
`preview`), and a `keyboard` adds `keyboard` (`api`, `mode`, `layout`, `preview`). The fields are in
[apps/README.md](../../apps/README.md) and [ARCHITECTURE.md](../../ARCHITECTURE.md#components).

`python3 apps/catalogue.py` checks the record and refuses one it cannot use, naming the field.

## What the app may use

`uses` lists permissions from the one table in
[`shell/app/src/lib/permissions.js`](../../shell/app/src/lib/permissions.js). They are declared up
front, in the record; the broker decides each request later
([docs/permissions.md](../permissions.md)):

- **Install permissions** (`notifications`, `system:battery`, `system:network`) are low risk. The
  install sheet shows them as switches, on by default, and the person can turn them off.
- **Asked permissions** (`camera`, `microphone`, `location`, `clipboard-read`, the files and the
  contacts) are never granted at install. The install sheet lists them as things the app may ask
  for, and carlOS prompts the first time the app needs one.
- **Undeclared is always refused.** An app asking for a permission its record does not list is
  refused, with the reason logged. A site opened in the Browser declares nothing and may ask for
  any asked permission.
- **A component declares nothing.** A lock screen, a home or a keyboard may use no permission.

Keep `uses` to what the app actually does. A reviewer will ask what each one is for.

## The bundle

A `light` app, and every component, is a folder of built files with a `files.json` beside it:

```json
{ "version": "0.1.0", "files": [{ "path": "index.html", "size": 1234 }] }
```

- `files.json` lists every file except itself, with its size, sorted by path. The version matches
  `app.json`.
- The limits are 500 files, 5 MB each and 30 MB in total.
- The bundle is served at the root of its own origin, so its paths start at `/`.
- A component uses relative asset paths and no router, so the same bundle works at its own origin
  on carlOS and under the shell's page in a tab.

`build.sh` builds with `light build`, replaces `bundle/` and writes `files.json`. Copy
[`apps/notes/build.sh`](../../apps/notes/build.sh) and keep the version in `app.json` current.

## The host client

`@carlos/host` is what an app imports to talk to carlOS:

```js
import { whenCarlos } from "@carlos/host";

const carlos = await whenCarlos();
if (carlos !== null) {
  const info = await carlos.ready;
  if (carlos.can("notifications")) {
    await carlos.request("notify", [{ title: "Hello", body: "From your app." }]);
  }
  carlos.on("lock.wake", () => {});
}
```

- `present`: whether carlOS's client is on the page.
- `ready`: `app.info`, a promise of `{ id, name, version, capabilities }`.
- `can(name)`: whether the app was granted a capability, such as `notifications`.
- `request(method, args)`: sends a request and answers its result, or fails with a plain reason.
- `on(name, fn)`: hears an occurrence carlOS relays, such as `lock.wake` or `lock.pin`.

For the values carlOS mirrors, `follow(name, signal, check?)` keeps a signal on one (`lock.lines`,
`home.apps`, `system.battery`). Outside the shell, `@carlos/host/dev`'s
`installDevCarlos({ id, name, answers })` is the stand-in that answers as carlOS would.

Every method, its permission, its arguments, its answers and its errors are in
[the carlOS API's reference](../api/reference.md). Its levels are in
[levels.md](../api/levels.md): a record's `api` is the lowest level the app needs.

## A lock screen, a home or a keyboard

These are packages of the system, not apps in the Store: they fill the lock, the home or the
keyboard, one at a time. They are made like a Light app, with three differences:

- The record's `kind` is the component's name, and the record carries its field (`lock`, `home` or
  `keyboard`).
- The package may call only its own namespace (`lock.*`, `home.*`, `keyboard.*`) and `app.info`.
- A keyboard is either a layout drawn by carlOS's keyboard (`"mode": "layout"`, a `layout.json` in
  the bundle) or a page of its own (`"mode": "frame"`). A layout is the usual choice; a frame costs
  a key some time and is for a keyboard that needs code of its own.

Start from a real package: [`apps/lock-glance/`](../../apps/lock-glance/),
[`apps/home-mustache/`](../../apps/home-mustache/) or
[`apps/keyboard-abnt2/`](../../apps/keyboard-abnt2/). The model, the contracts and the fallbacks
are in [ARCHITECTURE.md](../../ARCHITECTURE.md#components).
