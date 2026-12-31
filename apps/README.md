# Apps

carlOS's apps, and how to make one. Every app, whatever its kind, is one record (`app.json`
here, `App` in [`system/backend/contract.ts`](../system/backend/contract.ts)); this folder is the catalogue the
Store installs from. [`ARCHITECTURE.md`](../docs/ARCHITECTURE.md) has the design behind it. The guide
for making, testing and publishing an app is in [`docs/apps/`](../docs/apps/).

## Contents

- [The catalogue](#the-catalogue)
- [Kinds of app](#kinds-of-app)
- [Add a site to the catalogue](#add-a-site-to-the-catalogue)
- [The record](#the-record)
- [Check an app](#check-an-app)
- [Adapters](#adapters)
- [What happens at install](#what-happens-at-install)
- [On Phosh](#on-phosh)

## The catalogue

<!-- CATALOGUE:START -->
| App | What it is | Kind | Layouts | Last tested on |
|---|---|---|---|---|
| [Chats](chats/) | Your WhatsApp chats in a simple app of their own. Not made by WhatsApp. | light | phone, desktop | not tested yet |
| [Element](element/) | Element: Matrix chat for secure conversations and rooms. | site | phone, desktop | not tested yet |
| [Excalidraw](excalidraw/) | Excalidraw: a virtual whiteboard for diagrams that look drawn by hand. | pwa | phone, desktop | not tested yet |
| [Fitness](fitness/) | Runs, walks and rides, strength routines, the day's steps and the exercises you count. | light | phone, desktop | not tested yet |
| [GitHub](github/) | GitHub: browse and manage the repositories you work on, in the browser. | site | phone, desktop | not tested yet |
| [Hacker News](hacker-news/) | Hacker News: what the technology world is talking about, ranked by the community. | site | phone, desktop | not tested yet |
| [Mustache](home-mustache/) | The lock opened: what waits in a few lines, and the apps as words in blocks you swipe, on the lock's cobalt and cream. | home | phone | not tested yet |
| [Instagram](instagram/) | Instagram: photos, stories and reels from the people you follow. | site | phone, desktop | not tested yet |
| [Português (ABNT2)](keyboard-abnt2/) | The Brazilian layout: ç on the home row and Portuguese's accents on a long press, drawn by carlOS's keyboard. | keyboard | phone | not tested yet |
| [Lobsters](lobsters/) | Lobsters: a small, focused community's links on computing and technology. | site | phone, desktop | not tested yet |
| [Glance](lock-glance/) | Start, locked: the person, the time, today, what waits and the projects, as tiles over the wallpaper. | lockscreen | phone | not tested yet |
| [Mustache](lock-mustache/) | The time stacked large on the boot splash's cobalt, what waits in a few lines, and a mustache to slide into the lock. | lockscreen | phone, desktop | not tested yet |
| [Minesweeper](minesweeper/) | Clear every safe square, flag the mines and keep the clock down. | light | phone, desktop | not tested yet |
| [Notes](notes/) | Keep short notes: write, edit and delete them on your phone or desktop. | light | phone, desktop | not tested yet |
| [Proton Mail](proton-mail/) | Proton Mail: encrypted email that keeps your messages private. | site | phone, desktop | not tested yet |
| [Solitaire](solitaire/) | Klondike solitaire: draw one or three and bring every card home. | light | phone, desktop | not tested yet |
| [Streaming](streaming/) | Plays films from open providers, starting with the Internet Archive's public-domain films. | light | phone, desktop | not tested yet |
| [Telegram](telegram/) | Telegram: fast messaging, groups and channels on the web. | site | phone, desktop | not tested yet |
| [WhatsApp](whatsapp/) | WhatsApp Web with a phone layout: tabs for people and groups, one pane at a time, a back button, a bottom bar. | site | phone, desktop | Xiaomi Redmi Note 9 Pro Max (excalibur), postmarketOS v26.06, Phosh (2026-11-21) |
<!-- CATALOGUE:END -->

`light carlos:catalogue` writes the table above and [`catalogue.json`](catalogue.json) from
every `apps/<id>/app.json`. The Store fetches `catalogue.json` from this repository's `main`
branch and keeps it for an hour. carlOS's own apps (`"system": true`, the ids in
[`docs/api/current.json`](../docs/api/current.json)'s `systemApps`) are not
apps to install: they ship with the system in the page (`system/shell/public/apps/<id>/`) and the
phone image's system packages. The page also carries the catalogue's other `light` apps there, so
the demo in a browser tab opens them; a phone still installs them from the Store. The catalogue lists the Light ones apart, in `system`, so the Store
updates them between carlOS releases: raise the version, rebuild, run `light carlos:catalogue`, sign
the catalogue and push, and phones are offered it within the hour. Their `api` must name the level
they need, since a phone may run an older carlOS than `main`. An app being worked on says `"listed": false`: it is
checked like the others but stays out of the catalogue, and installs from its own address
(Developer options).

## Kinds of app

| Kind | What it is | Where it comes from | Status |
|---|---|---|---|
| `shell` | A view of carlOS's own page: Files, Music, Settings | [`system/shell/`](../system/shell/), versioned with carlOS | Built |
| `site` | A website as an app, with an adapter when it needs a phone layout | This catalogue, or Add a site | Record, install and adapter in the backend; the Store's screens and the app's own window are next |
| `pwa` | A site with a web manifest: its own name, icon and colour | This catalogue, or Add a site | As `site` |
| `light` | A Light app as a bundle of files, in a frame of its own | This catalogue, or made by the Workshop | Built: a bundle in the catalogue, installed by the backend, served at its own origin |
| `lockscreen` | A lock screen look: a Light bundle that draws the face, with its colour presets | This catalogue; the system's own are shipped with carlOS | Record, install and serving in the backend |

## Make a Light app

A `light` record points at a folder beside it with the built app in it. [Notes](notes/) is the
first: a Light web app made with `light new web notes`, then turned into a notes list and editor.

- `apps/notes/src/` is the app: a `note` model (its text, and when it was made and changed), a
  `notes` controller over IndexedDB, and views for the list and the editor under an amber top bar.
  Its look is carlOS's: the theme from `@carlos/ui`'s theme module (Night with Notes' amber), the
  list as `lc-list-row`, the text as `lc-textarea`, Delete's question in a `carlos-sheet`.
- `apps/notes/app.json` is the record: kind `light`, a `version`, and `entry: "bundle/"`.
- `pnpm exec light build` in the app folder builds everything, through
  [`@carlos/build`](../packages/carlos-build/README.md): it writes straight into `bundle/`,
  replacing it, and writes `files.json`.
- `bundle/files.json` is written last:
  `{ "version", "files": [{ "path", "size", "sha256" }] }`, every file
  in the folder except `files.json`, paths relative and `/`-separated, sorted by path. The app is
  served at the root of its own origin, so the build's base is `/`, and a path with no extension
  answers `index.html`.

The limits are 500 files, 5 MB each and 30 MB in total. `light carlos:catalogue` checks the
version, the folder, `files.json` and every size, and refuses the record naming the problem. Raise
`version` in `app.json` on every change and rebuild, so an install can tell the new bundle from the
old one.

## Check an app

`light carlos:check apps/notes` checks one app folder and writes nothing. It reports one OK or problem
line each: the record against the catalogue's own validation, its `api` level against carlOS's
floor and served level, each `uses` entry (a privileged one only for a system app), a bundle's
`files.json` and its total JavaScript against the 600 KB budget (a companion page's script apart,
against 1 MB), and a Light app's `en` and `pt`
locale folders when it has `src/locales`. A failure exits non-zero; a missing locale only warns.

## Add a site to the catalogue

1. Make `apps/<id>/` with an `app.json` (below) and a `README.md`: what the app is, how it works,
   its limits and risks, the service's terms.
2. If the site needs a phone layout, write an [adapter](#adapters) beside it.
3. Run `light carlos:catalogue`. It refuses a record it cannot use and names the field.
4. Check the site on a phone and add a `tested` entry: the date, the device and the system.
5. Open a pull request with the folder and the regenerated `catalogue.json` and `README.md`.
6. Once merged, the catalogue is signed again with carlOS's package key (phones refuse a catalogue
   whose `catalogue.json.sig` does not match it, and keep the last one that did): where the key
   is, `distribution/scripts/sign-catalogue apps/catalogue.json > apps/catalogue.json.sig`, committed with it
   ([docs/releasing.md](../docs/releasing.md)). `scripts/check` fails while the two disagree.

## The record

```json
{
  "id": "whatsapp",
  "kind": "site",
  "name": "WhatsApp",
  "description": "One line on what it is.",
  "icon": { "name": "", "url": "", "file": "", "text": "W", "ink": false },
  "color": "#128c4a",
  "categories": ["Network", "InstantMessaging"],
  "layouts": ["phone", "desktop"],
  "entry": "https://web.whatsapp.com/",
  "window": null,
  "adapter": { "css": "extension/adapter.css", "js": "extension/adapter.js", "runAt": "document-idle" },
  "uses": ["notifications"],
  "version": "2026.11.21",
  "tested": [{ "date": "2026-11-21", "device": "…", "os": "…" }],
  "notes": "Anything a user should know first."
}
```

- `id`: `[a-z0-9-]{1,40}`, also the folder's name.
- `kind`: `shell`, `site`, `pwa`, `light` or `lockscreen`.
- `name`: 1 to 60 characters.
- `description`: one line, at most 300 characters.
- `icon`: `name` (an icon of the shell's own set), `url` (https), `file` (beside this record, e.g. `icon.png`), `text` (a letter or two drawn on the colour) and `ink` (draw the letter dark); each empty when unused.
- `color`: `#rrggbb`, the tile's and the bars' colour; `""` when the app has none.
- `categories`: at most 10 short strings.
- `layouts`: the screens it suits, `phone` and/or `desktop`.
- `entry`: the site's https URL for `site` and `pwa`; the bundle's folder for `light` and `lockscreen`, relative to the app's folder and ending in `/` (e.g. `bundle/`); `""` for `shell`.
- `window`: a desktop's `{ "width", "height", "bare" }`, or `null` for the default.
- `adapter`: a site's phone layout, with `css` and `js` paths beside this record and `runAt` (`document-idle` or `document-start`), or `null`.
- `uses`: the permissions it may ask carlOS for, ids of the one table in
  [`system/shell/src/lib/permissions.js`](../system/shell/src/lib/permissions.js) (`notifications`, `camera`,
  `microphone`, `location`, `clipboard-read`, `system:battery`, ...); `light carlos:catalogue` refuses any other.
  An app can never use what it does not declare. The install sheet turns on the low-risk ones
  (notifications, battery, network); the rest (camera, microphone, location, ...) are asked for the
  first time the app needs one ([`docs/permissions.md`](../docs/permissions.md)).
- `actions`: the WebMCP tools the app's page registers, when it has some: a list of at most 20 `{ "name", "description" }` entries. `name` is 1 to 128 characters of `A-Z a-z 0-9 _ - .`, unique in the block; `description` is a non-empty string of at most 200 characters. The block only declares what the app offers — Carlos reads it in `list_apps` and opens the app for its live tools — since each tool's risk comes from its live WebMCP annotations. `light carlos:catalogue` refuses a malformed block naming `actions`; the backend drops one.
- `page`: a `light` app's companion page, when it has one: `{ "entry", "script", "hosts", "opens" }`. `entry` is an https URL of at most 300 characters; `script` is a file in the bundle (relative, no `..`, no leading `/`, no backslash, ending in `.js`, at most 200 characters); `hosts` is 1 to 20 lowercase host names the page may reach, each `example.com` or `*.example.com` (letters, digits, dots and hyphens, at most 253 characters), and the entry's own host must be matched by one of them; `opens` (optional) is a path in the app where a notification's `tag` opens, of 1 to 200 characters, starting with `/` and not `//`, containing `{tag}` once and otherwise only `A-Z a-z 0-9 / _ . ~ -` and no `..` (e.g. `"/chat/{tag}"`). `light carlos:catalogue` refuses a malformed block naming `page`, a `page` on any other kind, or a script that is not in the bundle's `files.json`; the backend drops one.
- `version`: its version, `""` when it has none. Change it whenever the adapter changes: an installed app's adapter is the one fetched at its install; a `light` or `lockscreen` bundle has a version, and it must match its `files.json`.
- `api`: the lowest level of the carlOS API the app needs, an integer, for `light`, `lockscreen`, `home` and `keyboard`; absent means 1. Sites, PWAs and shell apps have none. carlOS refuses to open or install an app that needs a level it does not serve, and the catalogue refuses one above the served level or below its floor ([`docs/api/levels.md`](../docs/api/levels.md)).
- `system`: `true` only for carlOS's own apps. The catalogue sets it when the id is on its `systemApps` list in [`docs/api/current.json`](../docs/api/current.json), and only a `catalogue` or `shell` record may carry it; a developer's, made or site record is forced false. Only a system app may use a privileged capability; anyone else asking is refused without a prompt.
- `lock`: a `lockscreen`'s look, and `null` for every other kind: `{ "theme", "options", "mark", "preview" }`. `theme` is the id of the system theme it suggests, or `""`. `options` are its own settings, at most 8, shown in Settings › Lock screen under its name, as a `home`'s are in Settings › Look: each is `{ "id", "name", "choices", "default" }`, the id `[a-z0-9-]{1,40}`, the name 1 to 40 characters, 2 to 8 `choices` of `{ "id", "name" }`, and the `default` one of them; choices `off` and `on` draw a switch. `lock.info` answers them as chosen, in `options`. `mark` (the shell draws it over the PIN keypad) and `preview` (Settings' picture) are files in the bundle, relative to its folder; either may be `""`.
- `tested`: at most 10 entries of `date`, `device` and `os`, newest first.
- `notes`: an extra field for the folder's README; the generator leaves it out of the catalogue.
- `source`: set to `catalogue` by the generator, so it is not written here.

The backend reads the same record and checks it the same way
([`system/backend/src/store.ts`](../system/backend/src/store.ts)): a bad `id`, `kind`, `name` or `entry` refuses
the app, and anything else that does not fit falls back to its empty value.

## Adapters

An adapter is CSS and JavaScript that lay a desktop site out for a phone screen. The method is in
[dev/](dev/): run the site on the phone with DevTools, map its layout with the structure probe (it
never reads content), and change CSS live while you look at the phone. The rules:

- Select by ids, roles and `data-testid` attributes, never by generated class names.
- If an anchor is missing, switch the whole adapter off: the stock site is better than a broken one.
- Only change layout. Never read, store or send the person's content. Where layout alone can't do it
  (WhatsApp's People and Groups tabs), call the site's own function, keep it to that, and say so in
  the app's README.
- Check the service's terms, and say plainly in the app's README what they are.

With the carlOS skill installed, ask your assistant to "build a phone app for <site>" and it
follows this method with you.

## What happens at install

- The Store installs the record with what the person chose: what it may use of `uses`, a tile on
  Start, notifications.
- An adapter is fetched from this catalogue at install, `<base><id>/<path>`, and kept with the
  installed app, so the app keeps working offline and changes only when it is installed again.
- Uninstalling removes the record, the adapter and the site's stored data.

## Make a lock screen

A lock screen is a package of kind `lockscreen`, made like a Light app (`apps/lock-mustache/` and
`apps/lock-glance/` are the two carlOS ships). It draws the face and its gesture; carlOS owns
locking. It asks through the carlOS API, `@lightstart/rpc` frames on `window.carlos.port`
(reached with [`@carlos/host`](../packages/carlos-host/README.md): wait for the client, follow a
value carlOS mirrors into a signal, apply the theme as a Light theme object), and only for the
lock's methods: `lock.info` (its theme
and font, what the person lets the lock show), `lock.lines` or `lock.glance` (what waits, already
filtered), `lock.music` (the song, playing or paused, with its position and when it was read)
and its controls `lock.music.toggle`, `.next` and `.previous`, `lock.shown` once its first frame is drawn, `lock.unlock` (carlOS answers `"open"`, or
`"pin"` and takes the PIN with its own keypad, the package's `mark` at the top), and `lock.opened`
once its leaving animation is done. `lock.lines`, `lock.glance`, `lock.music` and `lock.theme` are
values carlOS owns and mirrors; `lock.pin`, `lock.wake` and `lock.sleep` (the screen on and off) are occurrences it relays. If it never says
`lock.shown` within 3 s, carlOS shows its own fallback lock.

- `app.json` has `lock`: the `theme` it suggests, its own settings (`options`), `mark` (an SVG in
  its bundle) and `preview` (a 195 × 422 picture for Settings).
- The screen comes on to the face itself. A lock that moves as it appears makes that a setting, off
  by default, and gets ready on `lock.sleep`, before anyone sees it.
- carlOS loads the next lock as the phone unlocks, long before anyone sees it, and each load opens
  once: loading is not being looked at, so nothing is announced or played then.
- One screen, no router, and relative asset paths, so the bundle works at the root of its origin
  on carlOS and under `/locks/<id>/` in the shell's page in a tab;
  [`@carlos/build`](../packages/carlos-build/README.md) makes the paths relative and draws the
  preview.
- `src/app.js` installs a stand-in carlOS for working on it alone (`@carlos/host/dev`'s
  `installDevCarlos` with the look's answers), used only when no carlOS is there: open the built
  bundle from any static server.
- Its stylesheet reads the theme under Light's names (`--canvas-background`, `--text-color`,
  `--text-secondary`, `--color-primary`) and scopes every rule through its view's tag, as the
  shell's does (`system/shell/CONVENTIONS.md`).
- Try it in the shell in a tab: `npx light serve` in `system/shell`, then
  `?backend=demo&setup=skip&boot=fast&lock=<id>&lockColor=1f5c45&lockFont=sora`.

## On Phosh

Before carlOS had its own interface, these folders made phone apps for postmarketOS's Phosh: the
site in a Chromium app window with the adapter loaded as an extension. That installer still works,
on a phone with Phosh and Chromium, from a clone of this repository:

```sh
sh apps/install whatsapp --copy-profile --hide-web-app
```

`--copy-profile` copies your Chromium profile so you stay logged in to the site (close Chromium
first); without it, you log in once in the new app. `--hide-web-app` hides an older web-app icon
for the same site. `sh apps/install whatsapp --uninstall` removes it. The installer's header
explains what it creates and why. It needs the adapter's folder to hold a Manifest V3
`manifest.json`, which is why WhatsApp's adapter lives in `extension/`; carlOS itself injects
`adapter.css` and `adapter.js` and ignores the manifest.
