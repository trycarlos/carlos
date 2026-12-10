# carlOS: the architecture

How carlOS is put together: the system it runs on, the backend, the page, and the apps. It
describes what is there now; [Next](#next) is what is planned and not built. `ROADMAP.md` has the
features to come, `DEVELOPMENT.md` the commands, `apps/README.md` the app record. A change to how
these pieces fit together updates this file in the same commit (`AGENTS.md`).

## Contents

- [In one picture](#in-one-picture)
- [The system](#the-system)
- [The backend](#the-backend)
- [The page](#the-page)
- [Apps](#apps)
- [Next](#next)
- [Decisions](#decisions)

## In one picture

```
 the catalogue (apps/, on GitHub)                       packages.trycarlos.dev (signed apk)
        │ App records, defaults, adapters                         │ carlos, carlos-release, ...
        ▼                                                         ▼
┌─ the page (shell/app: one Light app, installed in Chromium as an Isolated Web App) ──────────┐
│  slots: apps · settings-pages        controllers: apps · windows · start · store · ...       │
│  ┌ shell app ┐ ┌ shell app ┐ ┌ installed site / PWA ─────────────┐ ┌ the Browser ──────────┐ │
│  │ Light view│ │ Light view│ │ window app:<id>                    │ │ tabs: controlled      │ │
│  │ (Files…)  │ │ (Store…)  │ │ <controlledframe persist:app-<id>> │ │ frames, persist:web   │ │
│  └───────────┘ └───────────┘ │ its adapter injected               │ │ blocking, downloads   │ │
│                              └────────────────────────────────────┘ └───────────────────────┘ │
└───────── one rpc channel (models, device, calls, events) over Chromium's DevTools pipe ───────┘
                                                │
┌─ the backend (shell/: TypeScript, one static binary from scriptc) ───────────────────────────┐
│  host: ServiceHost (methods with checked arguments, declared events), run, readJson/writeJson,│
│        platform facts, the loopback server (the page, keyed streams)                          │
│  services: files · photos · music · camera · me · auth · messages · contacts · calls · modem ·│
│            tasks · devices · network · session · power · settings · security · store ·        │
│            terminal · memory · passwords · shell                                               │
└──────────────────────────────────────────────────────────────────────────────────────────────┘
                                                │
          Alpine Linux 3.24 (OpenRC) or postmarketOS v26.06 (systemd), from apk packages
```

## The system

carlOS is a Linux distribution built from Alpine: Alpine Linux and postmarketOS with carlOS's own
packages on top. Its own sealed NixOS images were dropped on 2026-12-02; they are kept under the
tag `nixos-final`.

- **Packages** (`packaging/apk/`), on OpenRC only (carlOS has no systemd path): `carlos` (the
  backend, the page, `chromium-launch`, the session script and its desktop entry, with elogind,
  polkit, D-Bus, greetd and udev), `carlos-autologin` (no login screen), `carlos-phone-screen`,
  `carlos-release` (names the system carlOS in `os-release`), `carlos-bootsplash`,
  `carlos-base` (the OpenRC services and files a phone's base needs, in place of postmarketOS's
  base layers, with BusyBox syslogd's rotated log instead of logbookd and carlOS's own firewall),
  `carlos-sample-music` (three free albums in `/usr/share/carlos/music`, to try Music), the device package
  `carlos-xiaomi-excalibur`, `postmarketos-ui-carlos`, and `tqftpserv` (a newer one for Qualcomm
  modems). They are built and signed in an Alpine VM on the Mac (`scripts/pmb-vm`,
  `scripts/build-packages`) and published by `scripts/publish-packages` to packages.trycarlos.dev,
  one repository per Alpine release.
- **Images**: a phone's image (`scripts/phone-image`, pmbootstrap in the Alpine VM) and VM images
  for a PC (`scripts/vm-image`), both from the same published packages.
- **Start-up**: greetd starts `carlos-session` (autologin, or carlOS chosen on the login screen),
  which runs `phone/session.sh`: sway on the seat, then the backend with the person's paths, which
  starts Chromium through `chromium-launch` (no capabilities, the DevTools pipe on its stdio).
  Chromium installs the page as an Isolated Web App and opens it full screen.
- **Init**: OpenRC on Alpine, systemd on postmarketOS. The session finds which (systemd's user
  services and journal, or a D-Bus session of its own, PipeWire, elogind's inhibit and syslog).
- **State**: everything carlOS keeps is under the person's home, `~/.local/share/carlos`: the
  browser profile, settings, messages, contacts, calls, tasks, the installed apps and their
  adapters. The session's journal (`~/.local/state/carlos/journal.log`, the backend's and the
  page's log lines, capped at two files of 2 MB, `shell/src/journal.ts`) and its crash record
  (`starts`, `crashes.log`) are beside it; carlOS's saved logins are in `passwords.json` there
  (mode 0600, `shell/src/passwords.ts`); Settings › About's "Save a report" writes the versions,
  the journal's end and the crash record into Downloads (`shell/src/report.ts`), nothing personal.
  Settings › Reset puts the `setting` row back to its defaults (the name in `me.json` and whether
  setup is done stay), and Erase writes `~/.local/state/carlos/erase`, which `phone/session.sh`
  removes at its next start (`shell/src/reset.ts`). Export and import write and read the models'
  `db/*.jsonl` as a tar in Downloads, encrypted with a passphrase when one is given
  (`shell/src/export.ts`).
- **Safe mode**: `phone/session.sh` counts its starts; the third within two minutes starts the
  backend with `CARLOS_SAFE=1`, and the page uses carlOS's own lock, home and keyboard for that
  session and says why (the `safe-mode` controller).
- **Root**: the person's account is never root: phone images have no sudo, no doas rule and root
  locked (`scripts/phone-image`; a development image may ask for sudo with the PIN). What carlOS
  needs root for goes through `carlos-root` ([`docs/updates.md`](docs/updates.md)), an OpenRC
  service in the `carlos` package that watches `/run/carlos-root/requests/` (writable by the
  `carlos-root` group) with busybox `inotifyd` and runs only fixed verbs named by the request's
  file name, never its contents: `check`, `install`, `rollback`, `channel-stable`,
  `channel-testing`; it answers in `/run/carlos-root/state.json`.

## The backend

`shell/` is TypeScript compiled by scriptc into one static binary. It starts Chromium, drives it
over the DevTools protocol, serves the page, and answers the page on one rpc channel
(`@lightstart/rpc`, carried by Light's desktop bridge as `$port` frames): carlOS's models, the
device's readings and actions, the contract's methods and its events all travel on it. Web content
never reaches it: only the page's own context at the page's origin may post on it.

- **Services on one host.** Each module in `shell/src/` exports a service (`defineService`): the
  methods the page may call, each with the kinds of its arguments, and the events it may push.
  `shell/services.ts` lists them, and `ServiceHost` (`shell/host/host.ts`) registers them on the
  app, checks every call's arguments before the module runs, refuses a method name declared twice,
  and drops an event a service did not declare. The app serves them on the page's channel
  (`app.callTable()`, in the same serve table as the models' and the actions'), and its events go
  out as relayed frames on it.
- **What services share**, in `shell/host/`: `run` and `runSync` for a command (a timeout that
  kills, a secret on stdin, never a rejection), the validation helpers, `readJson` and `writeJson`
  for state files, and `platform.ts`: what the system is (init, logind, network, audio, modem, root
  runner), read once at start and written to the journal.
- **The contract** is `shell/contract.ts`, the types the page and the backend both read. A parity
  test (`shell/test/parity.test.ts`) holds the services, the contract and the page's demo backend
  to the same methods and events.
- **The system's tools**: NetworkManager (`nmcli`) for Wi-Fi and data, ModemManager (`mmcli`,
  `gdbus`) for the modem, SMS and calls, PipeWire or PulseAudio for sound, logind or elogind for
  power and brightness, sway's IPC for the screen, GStreamer and libcamera for the camera and
  thumbnails, sysfs for the battery. A missing tool makes its feature answer `present: false`.
- **Mobile data's access point** (`shell/src/apn.ts`, `shell/src/network.ts`): NetworkManager's own
  lookup goes by the network the phone is on and fails when the carrier is missing, so the backend
  resolves the APN itself from the SIM's home carrier (ModemManager's SIM operator code, and its
  GID1 where the provider database lists one) in mobile-broadband-provider-info, and writes it into
  the gsm connection; several carriers on one code, or none, ask the person instead of guessing.
  Settings › Network shows why data is down and the access point in use, and takes one from the
  carrier's list or typed (the password goes to nmcli on stdin). The connection retries twice, as
  each failure lengthens the modem's back-off.
- **The loopback server** (`shell/src/iwa.ts`, port 8471) serves the page for the IWA install on
  Host `127.0.0.1`, the camera's and music's streams behind a per-run key, and each installed Light
  app's current bundle on Host `<id>.apps.localhost` (a route without an extension is
  `index.html`; every path is held inside the bundle's folder). Every app origin also gets the
  shell's fonts, icons and wallpapers under `/.carlos/`, same-origin.
- **System packages**: bundles shipped with carlOS in `--system-apps` (beside the page's folder),
  in the installed layout, served like installed ones and never uninstalled; the built-in lock
  screens and homes are these (`phone/build.sh` lays out the page's `locks/` and `homes/` as
  `share/carlos-shell/apps/`). `lockLooks()` and `homeLooks()` list the lockscreen and home packages.
- **Music** reads `~/Music` and a read-only system folder (`--music-system`, default
  `/usr/share/carlos/music`, where `carlos-sample-music` installs), one album per folder with
  its cover beside; the person's albums come first, and every stream is held inside the folder its
  track was found in.
- **Privilege**: the backend runs as the person. Power and brightness go through logind. Updates
  go through `carlos-root` (Settings › Updates: the channel, Check, what would change, Install,
  and Go back to the carlos version kept before the last install); the disk's encryption expected
  a runner that only the NixOS images had, so the Security page has nothing behind it yet.

## The page

`shell/app/` is one Light app on Light's conventions (`shell/app/CONVENTIONS.md` has the rules, and
`light check` holds them with the project's own rules in `shell/app/check/rules/`): models for the
data, controllers for state and behaviour that never touch the page, views for drawing, `src/attach/`
for the DOM helpers views own, `src/lib/` for pure logic. The same build runs on carlOS, in a
browser tab on the demo backend (`?backend=demo`, what os.trycarlos.dev serves) and in the tests.

- **Data.** Every collection carlOS keeps is a model of `@carlos/models` (`packages/carlos-models`):
  the person's `setting` row (owned by the `preferences` controller) in `main`, and in `device` the
  tasks, projects and duties, contacts, the call log, conversations and messages, photos, the music
  library and the installed apps. The page is a Light worker app (`worker: true`): on carlOS the
  backend opens the stores (JSON Lines files in its state folder) and serves them on the page's rpc
  channel over the CDP bridge (`src/connect.js` picks it); in a tab and in the tests the demo's
  worker (`src/worker.js`) keeps them, seeded from the demo's data. A plain add, edit or remove is
  the model's own call, its rules in the model's hooks, and every `liveRows` follows the store's
  changes; what is more than a row's write (toggling a task, reading a phrase into one, sending a
  message, installing an app, …) is one of carlOS's actions (`@carlos/models/actions.ts`, asked with
  `act(name, payload)`), which the backend and the demo's worker both answer. The choices the page
  kept in its own IndexedDB before are carried into the backend's row once
  (`src/lib/carry-over.js`). The device's state (the battery,
  the modem, the network, the radios, the volume, the brightness, the privacy choices and the
  machine's form) is readings the backend owns (`src/device.ts`: read at the start, the battery, the
  modem, the network and the form again every 30 seconds, the rest when asked and after a change)
  and mirrors to the page's `device`
  controller over the same channel (`@carlos/models/device.ts`); a change is one of the device's
  actions. What else the system reports (the displays, updates, the Wi-Fi networks, …) is a
  `resource()` on the `settings` controller, read again on an event, a timer or a write's answer.
- **The page and the controllers.** `carlos-root` is the one view that binds the document: the size
  class and the zoom, the theme (`applyTheme`), the appearance, the body's classes, the long-press
  menu, and the document's events (activity, the power key, visibility, the fields' focus for the
  keyboard, the Browser's shortcuts); it also owns Music's audio element (`src/attach/audio.js`) and
  the automation hooks (`src/attach/automation.js`).

- **Slots and extensions.** The page leaves places open with Light's slots (`src/slots.js`): `apps`,
  the shell's own apps as `App` records, and `settings-pages`, Settings' pages with the view that
  draws each. Each shell app is an extension (`src/extensions/<id>.js`) that fills them; adding one
  is that file, its views, its controller and its icon. A **shortcut** (`src/lib/shortcuts.js`) is a
  launcher entry that fills `apps` but opens another app at a place of its own: Games is the first,
  opening the Store at `/games` in a window with Games' name, mark and red.
- **One list of apps.** The `apps` controller holds the installed apps (from the backend, kept fresh
  by its `installed` event) and `list`, every app the person has: the shell's and the installed
  ones. Start, All apps, Search, the taskbar, the switcher, the desktop Start and the Browser's new
  tab read it; no list of apps or sites is written in a view.
- **Windows.** A shell app's window is its id, drawing `carlos-app-<id>`; an installed app's is
  `app:<id>`, drawing `carlos-app-site`. On a desktop every window belongs to one of four
  workspaces (`controllers/windows.js`; only the one in front is drawn, the rest keep their frames
  hidden), and a workspace may keep tiling itself with an arrangement from `lib/arrange.js`
  (grid, columns, main and stack), applied when the windows or the area change. An installed app's
  window may also sleep
  (`controllers/sleep.js`): it stays in the list and the switcher, but its view draws no frame until
  it is in front again, when the frame starts at the route kept from its top-level loads
  (`attach/app-route.js`). The backend's `memory` event puts the least recently used to sleep on
  "low", one at a time, and every one that may sleep on "critical", never the front; Settings ›
  Developer's "Put apps to sleep at once" does it as each leaves the front. The switcher asks the
  backend's `memoryApps` for each open app's share (a short memory-infra trace maps Chromium's
  processes to their sites, and /proc gives their PSS). On a phone every window
  is the whole screen and the bars
  follow what the app declares, never what is on the screen (`src/lib/bars.js`): a shell app runs
  edge to edge, its lists ending with the navigation bar's room (`--layout-navbar-clear`) and its
  command bars above it, the buttons on a scrim of its ground (`--carlos-app-end`), the status bar
  its top (`--carlos-app-top`), both by default its root's background; a site ends above the bar on a black band,
  its status bar in its colour. Settings › Display's Text size sets the phone's zoom
  (`src/lib/size.js`); every frame is held at zoom 1. On a phone a long press opens no desktop menu
  outside text fields, in the page and in every controlled frame, unless Settings › About's
  developer switch keeps it, with Inspect.
- **The look: a theme and a layout** (`controllers/look.js`, design/GUIDELINES.md "Colour" and
  "Layouts"). The theme is one system-wide choice: `design/system/tokens.mjs` derives every role
  from a preset's seed and writes them as data (`packages/carlos-ui/theme/themes.js`, imported by
  `src/lib/themes.js`); `@carlos/ui/theme/theme.js` (re-exported by `src/lib/theme.js`)
  `lightThemeOf` makes a Light theme object of it, which `carlos-root` applies with `applyTheme`
  (`src/theme.js` is the first paint), so every stylesheet and Light's components read it under
  Light's names (`--canvas-background`, `--text-color`, `--color-primary`, the palette and each app's
  tile as `--color-*`), and the bars, every app's page, the boot layer, the keypad, the tiles and
  the lock and home packages all take it; the type, the layout's sizes, the spacing and the motion
  are `src/styles/tokens.css` (`--font-*`, `--layout-*`, `--spacing-*`, `--motion-*`). Every
  stylesheet scopes its rules through the views that draw them (`:where(<tag>) …`); `@carlos/ui/theme/theme.js` derives a seed tried
  from the address bar (`theme`, `themeColor`, `themeInk`, `accent`). The layout (`src/lib/layouts.js`)
  names a lock screen and a home: Mustache (its lock and home), Metro (Glance and the tiles),
  Android to come; a lock or a home picked apart from it is the `setting` row's `lockLook` /
  `homeLook`. On the demo backend in a tab, the page also follows the website that frames it: a
  `{ carlos: "look", theme, layout }` message from trycarlos.dev or a local server switches them
  as it runs, unsaved.
- **One mark rule** (`src/lib/mark.js`, `carlos-app-mark`): an app is drawn by its picture, else its
  glyph from the shell's icon set, else its letter, on its colour in the theme's app palette; a
  colour too close to the ground to be told apart (ΔE under 30, `markOn`) draws as its glyph in the
  ink.
- **The lock** (`carlos-lock`, `#lock.lockscreen`) covers the screen while locked and hosts the
  chosen lockscreen package: in a controlled frame on carlOS (`src/lib/light-frame.js`, shared with
  Light apps), in a same-origin iframe from `/locks/<id>/` in a browser tab, where the page injects
  the client and answers on the iframe's window through the same broker. The shell's fallback
  (`carlos-lock-fallback`: the time, the date, Unlock) shows when there is no look or the package
  has not called `lock.shown` within 3 s, and the shell's keypad (`carlos-lock-pin`, the package's
  mark at its top) takes the PIN over either. Settings › Look (`carlos-settings-look`) chooses the
  layout, the theme, the layout's own settings and a lock or a home apart from the layout;
  Settings › Lock screen (`carlos-settings-lock`) the typeface looks draw with and what the lock
  may show.
- **The boot** hands over without a seam: Plymouth's splash (`carlos-bootsplash`), sway's
  background and the page's first paint are the same mustache on cobalt, and `carlos-boot` keeps
  it (on the theme's ground) until the lock look has drawn its first frame or the fallback shows.
  The shell answers a look's `lock.shown` once that layer is gone, so Mustache, which starts on the
  splash's picture, glides the mustache to its foot only when it can be seen.
- **The home.** On a phone, Start shows the chosen home package (in the home component's frame,
  `carlos-component-frame`: a controlled frame on carlOS, an iframe from `/homes/<id>/` in a tab,
  like the lock's), under the status and navigation bars, which stay the shell's; a home that has
  not called `home.shown` within 4 s of the screen being on gives way to the shell's own home, the
  tiles. The lock and the home are the first two components (`src/lib/components.js`,
  docs/components.md), sharing that frame and its health check. Which home is the layout's (Mustache's by default);
  its own settings, which the package declares, are in Settings › Look, and so is the tiles' style
  (Solid, Glass, Tinted, Dark glass, Themed: the theme's ink on its ground).
- **The tiles** are data (`src/lib/home.js`): tiles by kind and size, with places the apps pinned to
  Start fill in order.
- **Controlled frames** (`src/lib/frame.js`, shared by the Browser and installed apps): web
  permissions through the broker (below), new windows opened in the Browser, trackers blocked in
  installed sites as in Browser tabs (`src/attach/frame-blocking.js`, the same list and switch);
  uninstalling an app clears its own partition (`persist:app-<id>`, through a frame briefly made in
  it, `clearPartition` in `src/app.ts`). The backend pauses
  every controlled frame as it starts and gives it Chrome's identity (user agent and client hints)
  before its first request. The frame's field script reports each focused field's login role and,
  when a form sends a password, the sent login with the frame's real origin; those lines are handed
  to the passwords controller and never logged.
- **Language**: every word the shell draws goes through Light's i18n (`t("<area>.<key>")`), with a
  dictionary per area in English and Portuguese (Brazil) (`src/locales/`, `docs/translation.md`);
  the `setting` row's `language` chooses (Settings › Display), and dates, times and numbers follow
  it through `Intl` (`src/lib/locale.js`). `test/locales.test.js` keeps both languages' keys and
  holes the same, and the check `carlos-os/view-control-names` that every control has a name.
- **The permission broker** (`src/lib/permissions.js`, the `permissions` controller;
  [`docs/permissions.md`](docs/permissions.md)) answers every request an app makes, the carlOS API's
  capabilities and a frame's web permissions alike, by one rule: a permission carlOS does not offer,
  a component asking, another origin inside an app's frame, or an app not declaring it in `uses`
  is refused; what the person allowed or refused is kept on the installed app (`granted`,
  `refused`) or, for a Browser site, on the `setting` row (`sitePermissions`); anything else is
  asked in a prompt over the app (While using the app, Only this time, Don't allow), never for an
  app not in front or behind the lock. Camera, microphone, location and the rest of the asked
  kind are never granted at install. A frame's request reaches it through the backend's access
  shim (`shell/src/access.ts`, in every frame's main world: it asks before `getUserMedia`,
  geolocation and clipboard reads) and the frame's content script, which relays the ask with the
  frame's real origin (`src/attach/frame-access.js`); Chromium still enforces: the shell holds the
  camera and microphone and allows a frame's media request only right after an allowed ask, and
  the backend's `framePermission` turns an origin's location or clipboard on only while allowed.
  The status bar shows a dot while the camera, microphone or location is in use; Settings ›
  Privacy › Permissions and the Store's installed app menu change or take back what was kept.
- **Passwords** (`src/lib/passwords.js`, the `passwords` controller, `src/attach/fill.js`;
  [`docs/passwords.md`](docs/passwords.md)): the backend keeps the person's logins for sites in
  `passwords.json` in the state folder (mode `0600`, on the phone only), and answers every
  password's value, so no secret reaches the keyboard. The strip of a login field is offered the
  site's saved usernames (most recently used first) and, for a new password or a site with none, a
  strong one made without a bias or a confusable character; a tap fills the username and password
  through the frame, only where `location.origin` is the login's, with the native value setter and
  input and change events. A sent login carlOS does not know asks *Save* / *Not now* / *Never for
  this site* in a prompt, keeping the password in memory only until the answer or two minutes.
  Settings › Passwords lists the logins by site, shows or copies a password after the PIN
  (`unlock`), removes one, and lists the never-save origins.

## Apps

Every app is one record, `App` in `shell/contract.ts` and `app.json` in `apps/` (`apps/README.md`
has its fields): its kind, name, icon, colour, layouts, entry, adapter, what it uses, its version,
and for a bundle the lowest carlOS API level it needs (`api`). `system` marks carlOS's own apps: the
shell refuses to open or install an app that needs a newer level than it serves, and only a system
app may use a privileged capability. `Installed` adds what the person chose: what it was allowed and refused of `uses`, a tile on Start, notifications.

| Kind | What it is | Where it lives |
|---|---|---|
| `shell` | A view of the page | `src/extensions/<id>.js`; versioned with carlOS |
| `site` | A website as an app, with an adapter when it needs a phone layout | the catalogue, or Add a site |
| `pwa` | A site with a web manifest | the catalogue, or Add a site |
| `light` | A Light app as a bundle of files, on an origin of its own | the catalogue (Notes, `apps/notes/`); built into carlOS (`--system-apps`): Terminal (`apps/terminal/`), Camera (`apps/camera/`), Photos (`apps/photos/`), Files (`apps/files/`) and Music (`apps/music/`) |
| `lockscreen` | A lock screen's look, a bundle like a Light app, drawing in the system theme (`lock` in its record: the theme it suggests, its mark, its preview) | built into carlOS (`--system-apps`): Mustache (`apps/lock-mustache`) and Glance (`apps/lock-glance`) |
| `home` | A home, a bundle like a Light app, drawing in the system theme, with its own settings (`home` in its record: the theme it suggests, options with their choices, such as a layout) | built into carlOS (`--system-apps`): Mustache (`apps/home-mustache`) |

A game is an app whose categories include `Play` or whose record names a `game` block (its
`players`, `controls`, `offline` and the replays its `/preview` plays); Games reads it, and the
Store's other places ignore it.

- **The catalogue** is `apps/<id>/app.json`, gathered by `apps/catalogue.py` into
  `apps/catalogue.json`. The backend fetches it from GitHub's `main` and keeps it for an hour;
  `apps/defaults.json` names the apps a fresh machine starts with, installed once the catalogue
  lists them.
- **Installing** (the Store's backend, `shell/src/store.ts`) writes the record to the installed list
  and fetches the app's adapter from the catalogue into the state folder; uninstalling removes both
  and erases the app's own partition and the site's data by origin. **Updating** (`apps.upgrade`)
  installs the catalogue's newer version the same way: a bundle is fetched and checked into
  `apps/<id>/<version>/` before `current` moves to it, the previous version is kept, and the
  person's grants, tile and notifications stay; a use the new version adds stays asked. A site or
  PWA has no bundle, so its adapter is fetched again. A system app updates with carlOS, never from
  the catalogue, and a developer's app updates from its own address.
- **carlOS's own Light apps** (Terminal, Camera, Photos, Files, Music) are system packages like the looks: at
  open the backend lists each as an installed row (`source: "shell"`, `system: true`), grants every
  use it declares since it is the system's, and puts it on Start; it refreshes the row when the
  package's version changes, keeping the person's tile and notifications, and refuses to uninstall
  it. The catalogue never installs over it. Photos draws the system's `photo` rows over its frame
  (`@carlos/host/stores`), so Start's and onboarding's pictures stay the same rows. Music's player
  stays the shell's (`shell/app/src/controllers/player.js`): the app reaches it through `media.*`,
  and the library's covers and a scan through `music.*`.
- **An installed site** opens in its own window, in a controlled frame with a partition of its own
  (`persist:app-<id>`): its own storage and sign-in, apart from the Browser's and every other
  app's. Its adapter is injected as content scripts on its origin.
- **A Light app** is a bundle: a folder in the catalogue with the built app and `files.json`
  (every file and its size, the version). Installing fetches every file into
  `apps/<id>/<version>/` in the state folder and points `apps/<id>/current` at it, keeping the
  previous version; the backend serves it at `http://<id>.apps.localhost:8471/`, and the page opens
  it in its own window and partition like a site. `apps/README.md` has how to make one.
- **The carlOS API.** In the code it is the host API; its home is [`docs/api/`](docs/api/), with the
  reference, the levels and the frozen snapshots. A Light app or a look speaks `@lightstart/rpc` with carlOS on
  `window.carlos.port`, and `window.carlos` keeps `present`, `ready` (its name, version and granted
  capabilities), `can`, `request(method, args)` and `on(name, fn)` over it (`@carlos/host` is the
  client the apps import). The page (`src/lib/host-api.js`, the `host-api` controller) gives each
  frame a session: a `Port` over the frame's carrier (a controlled frame's console line, checked
  against a per-frame token the app cannot read, and `executeScript` back; a tab's iframe's
  events), with one serve table of the API's methods, each behind the arguments' checks and its
  capability, which the permission broker decides (it may ask the person). The values a frame follows are mirrors the
  shell owns (`system.theme`, the resolved theme it sends again when the theme, accent or layers
  change, which `@carlos/ui`'s `followSystemTheme` applies to an app; `system.battery`; the lock's and
  the home's values below), the occurrences relayed events. Every frame view (an app's window, a Browser tab, a component's frame) attaches a frame the same way (`attachFrame`). The methods:
  `app.info` (always; its `window` says which window the frame is in and its `resumed` whether the
  frame started by waking a sleeping one), `system.battery` (`system:battery`; `{ present, level, charging }`, also
  mirrored), `system.network` (`system:network`; `{ online, wifi, cell }`), `notify`
  (`notifications`; a title and a body shown as the app's notification), and `stores.request`, which
  carries Light's store protocol so a framed app's `liveRows` and model writes are the system's rows:
  the shell forwards only the models the app's `uses` and grants name (`photo`, through `photos:read`
  and `photos:write`), answers writes only with the write capability, and relays `stores.event` for
  the models it may read (`src/lib/host-rows.js`). Anything else is refused
  with a plain reason. `shell/test/light-app.e2e.test.ts` runs the whole chain in Chromium.
- **The lock API.** A `lockscreen` package may call only `app.info` and `lock.*`, and no other kind
  may call `lock.*`: `lock.info` (the system theme, its few colours and app palette, with the
  looks' typeface; the privacy choices; whether a PIN is wanted; the mode, phone or desktop, so a
  package draws the face for it, and a package whose `layouts` lacks `desktop` gives way to the
  shell's own lock on a desktop), `lock.lines` and `lock.glance` (what waits, filtered by Settings' privacy choices in
  `src/lib/lock-lines.js` and `lock-glance.js`, pushed again when they change), `lock.music`
  (the song while one is loaded, with its position and the moment it was read, so a lock counts
  the time left by its own clock; sent again only on another song, play or pause, or a seek;
  nothing when Settings keeps music off the lock) with `lock.music.toggle`, `.next` and
  `.previous`, which act without unlocking, `lock.unlock`
  (the shell decides: `"open"`, or `"pin"` and its own keypad), `lock.opened` and `lock.shown`.
  `lock.lines`, `lock.glance`, `lock.music` and `lock.theme` are mirrored, `lock.wake` and
  `lock.pin` relayed. The shell owns locking: a package never sees a
  digit, and `lock.opened` finishes only an opening the shell granted. A lock picked apart from the
  layout, the typeface and privacy are the `setting` row's `lock*` fields (the `lock-look`
  controller); the address bar's `lock` and `lockFont` try them without saving.
- **The home API.** A `home` package may call only `app.info` and `home.*`, and no other kind may
  call `home.*`: `home.info` (the system theme with the looks' typeface, its settings as chosen, the heights
  the bars take, the person's name; pushed again when any changes), `home.lines` (the lock's lines,
  unfiltered: a home is behind the lock), `home.apps` (its first block: the shell's set order, then
  the apps on Start; every other app by name; the dock's four; each with its mark as a URL and what
  it has to say, and whether the mark rule draws it in the ink, `src/lib/home-apps.js`),
  `home.music` with its controls, `home.open(id)`, `home.search` and `home.shown`. A home picked
  apart from the layout and its settings are the `setting` row's `home*` fields (the `home-look`
  controller); `home` and `homeOptions` (`layout:words,marks:glyph`) in the address bar try them
  without saving.
- **A lock screen or home package** is built like Notes, with no router (one screen) and relative
  asset paths, so its bundle works at the root of its own origin on carlOS and under `/locks/<id>/`
  or `/homes/<id>/` in a tab; its build also copies it there into the page. It waits for `window.carlos` (a tab injects it
  on load) and, opened on its own, answers itself through `@carlos/host/dev`'s stand-in (its `src/app.js`).
- **What is installed is checked**: the catalogue is signed with carlOS's package key (the
  backend refuses one whose `catalogue.json.sig` does not verify against
  `/etc/apk/keys/carlos-packages.rsa.pub`, `shell/src/signature.ts`, and keeps the last good one);
  it carries each Light bundle's `files.json` hash, and `files.json` each file's sha256, so a
  bundle is kept only when every byte matches. A developer's own bundle (Settings › About ›
  Developer options, an install from an address) skips the signature and is marked Developer; its
  `uses` still go through the broker.
- **The Store** (`carlos-app-store` and its parts, the `store` controller) follows its boards:
  discover, categories, installed, an app's page, the install sheet. Search finds catalogue apps.
  **Games** (`carlos-app-games` and its parts, the `games` controller) is the same catalogue in its
  own window: Play lists the installed games as tiles, Discover is a feed of one game a card with
  the card in view playing its recorded replay in a preview session, and Search finds games only.
  A game's page in the Store offers Open in Games.

## Next

Planned, in this order; each ends tested, measured where it claims to save something, and checked
on the phone. The replaceable parts (the lock, the home, the keyboard and those to come) follow one
model, proposed in [`docs/components.md`](docs/components.md), with its own order of work.

1. **Lock screens and homes, by finger on the phone**: Mustache's slide, the PIN, the music block
   and the home's blocks checked on the device; the unlock as one movement when the lock and the
   home are both Mustache (design/mobile HomeMustacheOpen); the tiles as a home package too; the
   Store leaves lock screens and homes out (they are chosen in Settings).
2. **More of the carlOS API.** Files in an app's own folder (`files:own`), contacts, the person's
   pictures, location, each a permission of the broker's table; a source of position for the
   frames (the GPS through ModemManager or GeoClue).
3. **Versions and updates.** The catalogue's first signature committed (`apps/catalogue.json.sig`,
   made on the Mac by `scripts/sign-catalogue`; until it is, a phone keeps the last catalogue it
   could check); Update per app in the Store when the catalogue has a newer version (done: the
   installed list's Update and Update all and the app's page update an app, keeping the person's
   choices); a rollback to an app's previous version, which is already kept, still to do.
4. **The system's gaps.** The testing channel's first publish (`scripts/publish-packages
   --channel testing`); the Security page out until Alpine has an
   encryption story; Chromium's
   managed policies in the package; downloads checked in an app's own
   partition on the phone.
5. **Later.** What the NixOS track had that Alpine could grow (`ROADMAP.md`, "Later, on Alpine").

## Decisions

- **An installed site is an app, not a tab**: its own window and partition, so uninstalling removes
  exactly its data, at the cost of signing in once more.
- **A runtime app runs in a frame, not as code inside the page**: isolation, its own storage and a
  clean uninstall come free, the page's strict CSP stays, and Light's static generation stays as it
  is.
- **Backend method names are flat and checked**: `call.musicLibrary()`, with the host refusing a
  name twice and the parity test holding the three lists equal, rather than names spaced by
  service.
- **The catalogue is a folder of `app.json` files in this repository**, published as one JSON.
- **Alpine only** (2026-12-02): one system to build, package and test; the sealed system's ideas wait
  in the roadmap.
