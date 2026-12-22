# Making an app

Start with [`apps/template/`](../../apps/template/): a Light app with a record, one screen, a test
and the host client wired. Copy it, name it, and change what it does. This page is the whole of the
record and the pieces around it.

## Contents

- [Starting outside this repository](#starting-outside-this-repository)
- [The record](#the-record)
- [What the app may use](#what-the-app-may-use)
- [The bundle](#the-bundle)
- [The host client](#the-host-client)
- [Asking the owner to confirm](#asking-the-owner-to-confirm)
- [A lock screen, a home or a keyboard](#a-lock-screen-a-home-or-a-keyboard)

## Starting outside this repository

Download `carlos-app-template-<VERSION>.tar.gz` from the latest release on
[GitHub](https://github.com/trycarlos/carlos/releases/latest) (the release `v<VERSION>`), unpack it,
rename `app.json.example` to `app.json` and run `pnpm install` in the folder. Its `package.json`
depends on `@carlos/host`, `@carlos/ui`, `@carlos/build` and `@lightstart/*` by release URL, such as
`"@carlos/host": "https://github.com/trycarlos/carlos/releases/download/v0.6.12/carlos-host-0.6.12.tgz"`,
so no npm publish or checkout is needed. The rest of this page is the same either way.

To upgrade, run `pnpm exec light carlos:deps release` in the app folder, which reads the latest
[carlOS release](https://github.com/trycarlos/carlos/releases/latest)'s `release.json` and rewrites
the app's `@carlos/*` and `@lightstart/*` dependencies to its tarball URLs (or pass a version, or
`--manifest <url-or-path>`). Then run `pnpm install` again. The app's `api` in `app.json` names the
lowest carlOS API level it needs.

When working against checkouts inside the carlOS repository, `pnpm exec light carlos:deps local`
rewrites the same dependencies to `link:` paths into the carlOS and Light checkouts; pass `--carlos`
and `--light` outside a carlOS checkout.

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
[apps/README.md](../../apps/README.md) and [ARCHITECTURE.md](../ARCHITECTURE.md#components).

`light carlos:catalogue` checks the record and refuses one it cannot use, naming the field.

## What the app may use

`uses` lists permissions from the one table in
[`system/shell/src/lib/permissions.js`](../../system/shell/src/lib/permissions.js). They are declared up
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
{ "version": "0.1.0", "files": [{ "path": "index.html", "size": 1234, "sha256": "…" }] }
```

- `files.json` lists every file except itself, with its size and SHA-256, sorted by path. The version
  matches `app.json`.
- The limits are 500 files, 5 MB each and 30 MB in total.
- The bundle is served at the root of its own origin, so its paths start at `/`.
- A component uses relative asset paths and no router, so the same bundle works at its own origin
  on carlOS and under the shell's page in a tab.

`pnpm exec light build` builds everything through
[`@carlos/build`](../../packages/carlos-build/README.md):
with no `--out` it writes straight into the folder `app.json`'s `entry` names (replacing it) and
writes `files.json`. Give the app the package in its `package.json` (see
[`apps/template/package.json`](../../apps/template/package.json)) and keep the version in
`app.json` current. `light carlos:catalogue` only verifies a built bundle; a folder with no
build (the keyboard) gets its `files.json` written there.

The shell's copy of a `light` app in a tab is built with `light build --base /apps/<id>`: Light puts
the base before the asset paths and gives the router its root, and `@carlos/build` adds the small
script that turns the tab's `?__route=` back into a path. The shell's `pnpm run build:apps`
(`light build --apps ../../apps`) builds it, and copies each look's and the keyboard's committed
bundle beside its record. A look uses relative paths instead (its build makes them).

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
  carlos.on("app.resumed", () => {});
}
```

- `present`: whether carlOS's client is on the page.
- `ready`: `app.info`, a promise of `{ id, name, version, capabilities }`.
- `can(name)`: whether the app was granted a capability, such as `notifications`.
- `request(method, args, options?)` sends a request. Set `options.timeoutMs` to change how long the client waits.
- `on(name, fn)` registers a handler for an event such as `app.resumed`.

Use `follow(name, signal, check?)` to keep a signal in sync with a value such as `system.battery`.
Outside the shell, `installDevCarlos({ id, name, answers })` from `@carlos/host/dev` simulates the host.

Every method, its permission, its arguments, its answers and its errors are in
[the carlOS API's reference](../api/reference.md). Its levels are in
[levels.md](../api/levels.md): a record's `api` is the lowest level the app needs.

## Asking the owner to confirm

Use `owner.confirm` when one action requires the owner's PIN or password. Each call asks again.
The system shows the installed app's name and the action. The app never receives the PIN or password.

Set `"api": 9` in `app.json`. No entry in `uses` is required. The app must be in front on an
unlocked device with a PIN or password. Lock screens, homes, keyboards and previews cannot ask.

This example discards a draft in the app's local storage. Call `discardTripDraft` when the owner
selects **Discard**. The client normally waits 5 seconds. Set a longer timeout so the owner has
the full 60 seconds to respond.

```js
import { whenCarlos } from "@carlos/host";

export async function discardTripDraft() {
  const carlos = await whenCarlos();
  if (carlos === null) return false;

  const { confirmed } = await carlos.request(
    "owner.confirm",
    ['Discard the draft "Trip"'],
    { timeoutMs: 70_000 },
  );
  if (confirmed) localStorage.removeItem("draft:trip");
  return confirmed;
}
```

| Result of `owner.confirm` | What to do |
|---|---|
| `{ confirmed: true }` | Perform only the action the owner approved. |
| `{ confirmed: false }` | Stop. The owner declined, the request expired or the session locked. |
| Rejected promise | Leave the draft intact. Handle the error in the caller. |

The host rejects a call if a prerequisite is missing or the action text is invalid.
Only one request can wait at a time. A pending app or root request makes the next call fail with `busy`.
Closing the window or navigating the frame cancels the request. A new page cannot receive the result.
Confirmation grants no file access, credentials or root privileges.

Write the action on one line. Use 1 to 160 UTF-8 bytes. Separate words with one ordinary space.
Omit leading and trailing spaces, control characters, format characters and line or paragraph separators.
See the [text rules](../../system/services/identity/docs/interface.md#request) for exact limits.

The development host (`@carlos/host/dev`) returns `{ confirmed: true }` by default without a prompt.
Test the prompt and refusals in an installed app.

## A lock screen, a home or a keyboard

The [native lock](../../system/services/identity/docs/architecture.md#lock-replacement) draws the lock screen.
A `lockscreen` package cannot replace it. The host rejects `lock.unlock`, `lock.opened` and `lock.shown`
with `<method> is unavailable with the native lock`.

Build a system package like a Light app. The following rules apply.

- The record's `kind` is the component's name, and the record carries its field (`lock`, `home` or
  `keyboard`).
- The package may call only its own namespace (`lock.*`, `home.*`, `keyboard.*`) and `app.info`.
- A keyboard is either a layout drawn by carlOS's keyboard (`"mode": "layout"`, a `layout.json` in
  the bundle) or a page of its own (`"mode": "frame"`). A layout is the usual choice; a frame costs
  a key some time and is for a keyboard that needs code of its own.

Start from a real package: [`apps/lock-glance/`](../../apps/lock-glance/),
[`apps/home-mustache/`](../../apps/home-mustache/) or
[`apps/keyboard-abnt2/`](../../apps/keyboard-abnt2/). The model, the contracts and the fallbacks
are in [ARCHITECTURE.md](../ARCHITECTURE.md#components).
