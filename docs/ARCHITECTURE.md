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
  - [The desktop](#the-desktop)
  - [Pull to refresh](#pull-to-refresh)
- [Apps](#apps)
  - [Components](#components)
  - [Games](#games)
- [Next](#next)
- [Decisions](#decisions)

## In one picture

```
 the catalogue (apps/, on GitHub)                       packages.trycarlos.dev (signed apk)
        │ App records, defaults, adapters                         │ carlos, carlos-release, ...
        ▼                                                         ▼
┌─ the page (system/shell: one Light app, installed in Chromium as an Isolated Web App) ──────────┐
│  slots: apps · settings-pages        controllers: apps · windows · start · store · ...       │
│  ┌ shell app ┐ ┌ shell app ┐ ┌ installed site / PWA ─────────────┐ ┌ the Browser ──────────┐ │
│  │ Light view│ │ Light view│ │ window app:<id>                    │ │ tabs: controlled      │ │
│  │ (Files…)  │ │ (Store…)  │ │ <controlledframe persist:app-<id>> │ │ frames, persist:web   │ │
│  └───────────┘ └───────────┘ │ its adapter injected               │ │ blocking, downloads   │ │
│                              └────────────────────────────────────┘ └───────────────────────┘ │
└───────── one rpc channel (models, device, calls, events) over Chromium's DevTools pipe ───────┘
                                                │
┌─ the backend (system/backend/: TypeScript, one static binary from scriptc) ───────────────────────────┐
│  host: ServiceHost (methods with checked arguments, declared events), run, readJson/writeJson,│
│        platform facts, the loopback server (the page, keyed streams)                          │
│  services: files · photos · music · camera · capture · transcode · me · auth · messages ·     │
│            contacts · calls · modem · tasks · devices · network · session · power · settings ·│
│            security · store · terminal · memory · passwords · shell · ai · voice · webmcp     │
└──────────────────────────────────────────────────────────────────────────────────────────────┘
                                                │
          Alpine Linux 3.24 (OpenRC) or postmarketOS v26.06 (systemd), from apk packages
```

## The system

carlOS is a Linux distribution built from Alpine: Alpine Linux and postmarketOS with carlOS's own
packages on top. Its own sealed NixOS images were dropped on 2026-12-02; they are kept under the
tag `nixos-final`.

- **Packages** (`distribution/apk/`), on OpenRC only (carlOS has no systemd path): `carlos` (the
  backend, the page, `chromium-launch`, the session script and its desktop entry, with elogind,
  polkit, D-Bus, greetd and udev), `carlos-autologin` (no login screen), `carlos-phone-screen`,
  `carlos-release` (names the system carlOS in `os-release`), `carlos-bootsplash`,
  `carlos-sample-music` (three free albums in `/usr/share/carlos/music`, to try Music),
  `carlos-desktop` (what an Alpine desktop installs: carlOS with autologin, NetworkManager,
  Bluetooth and UPower), the device package `carlos-xiaomi-excalibur`, `carlos-phone` (what a
  phone's image is built from: carlOS's base in place of postmarketOS's layers, with BusyBox
  syslogd's rotated log and carlOS's own firewall, the services a phone needs, mobile data, the
  sleep hook and the repository key), `postmarketos-ui-carlos` (the name pmbootstrap takes an
  image's interface from, a shim that only depends on `carlos-phone`), and `tqftpserv` (a newer
  one for Qualcomm modems). They are built and signed in an Alpine VM on the Mac (`distribution/scripts/pmb-vm`,
  `distribution/scripts/build-packages`) and published by `distribution/scripts/publish-packages` to packages.trycarlos.dev,
  one repository per Alpine release.
- **Images**: a phone's image (`distribution/scripts/phone-image`, pmbootstrap in the Alpine VM), the
  postmarketOS phone system in a VM (`distribution/scripts/phone-vm-image`), and the Alpine desktop image
  (`platforms/desktop/desktop-image`), all from the same published packages.
- **Start-up**: greetd starts `carlos-session` (autologin, or carlOS chosen on the login screen),
  which runs `platforms/phone/session.sh`: sway on the seat, then the backend with the person's paths, which
  starts Chromium through `chromium-launch` (no capabilities, the DevTools pipe on its stdio).
  Chromium installs the page as an Isolated Web App and opens it full screen. The install is
  developer mode, whose origin is random, and the Browser's site data (logins, cookies, site
  storage) lives under that origin: the backend records it in `shell-origin` in the state folder
  once the page connects, reuses it at every start, retries it when a start fails, and installs a
  fresh copy only when the profile holds no origin or every retry failed, leaving the old origin
  and its data in place (`openIwa`, `system/backend/engine/chromium/engine.ts`). The profile restores the last
  session (`session.restore_on_startup`), so cookies without an expiry outlive a restart; with
  `--no-startup-window` no old window or tab is reopened.
- **Init**: OpenRC on Alpine, systemd on postmarketOS. The session finds which (systemd's user
  services and journal, or a D-Bus session of its own, PipeWire, elogind's inhibit and syslog).
- **State**: everything carlOS keeps is under the person's home, `~/.local/share/carlos`: the
  browser profile, settings, messages, contacts, calls, tasks, the installed apps and their
  adapters. The session's journal (`~/.local/state/carlos/journal.log`, the backend's and the
  page's log lines, capped at two files of 2 MB, `system/backend/src/journal.ts`) and its crash record
  (`starts`, `crashes.log`) are beside it; carlOS's saved logins are in `passwords.json` there
  (mode 0600, `system/backend/src/passwords.ts`); Settings › About's "Save a report" writes the versions,
  the journal's end and the crash record into Downloads (`system/backend/src/report.ts`), nothing personal.
  Settings › Reset puts the `setting` row back to its defaults (the name in `me.json` and whether
  setup is done stay), and Erase writes `~/.local/state/carlos/erase`, which `platforms/phone/session.sh`
  removes at its next start (`system/backend/src/reset.ts`). Export and import write and read the models'
  `db/*.jsonl` as a tar in Downloads, encrypted with a passphrase when one is given
  (`system/backend/src/export.ts`).
- **Safe mode**: `platforms/phone/session.sh` counts its starts; the third within two minutes starts the
  backend with `CARLOS_SAFE=1`, and the page uses carlOS's own lock, home and keyboard for that
  session and says why (the `safe-mode` controller).
- **Root**: the person's account is never root: phone images have no sudo, no doas rule and root
  locked (`distribution/scripts/phone-image`; a development image may ask for sudo with the PIN). What carlOS
  needs root for goes through `carlos-root` ([`docs/updates.md`](updates.md)), an OpenRC
  service in the `carlos` package that watches `/run/carlos-root/requests/` (writable by the
  `carlos-root` group) with busybox `inotifyd` and runs only fixed verbs named by the request's
  file name, never its contents: `check`, `install`, `rollback`, `channel-stable`,
  `channel-testing`, `set-pin`, `timezone`, `sim-phonebook`, `bluetooth-up`; updates answer in
  `/run/carlos-root/state.json`, the others in their own files or by the work they do.

## The backend

`system/backend/` is TypeScript compiled by scriptc into one static binary. It starts Chromium, drives it
over the DevTools protocol, serves the page, and answers the page on one rpc channel
(`@lightstart/rpc`, carried by Light's desktop bridge as `$port` frames): carlOS's models, the
device's readings and actions, the contract's methods and its events all travel on it. Web content
never reaches it: only the page's own context at the page's origin may post on it.

- **The engine** ([docs/engine.md](engine.md)): what the backend asks of the browser is the
  interface of `system/backend/engine/engine.ts` (the launch and the shell's trusted channel, the
  frames as they attach, permissions, site data, input, downloads, WebMCP's tools, the GPU and
  memory readings), in carlOS's terms. Chromium's implementation is `engine/chromium/`, the only
  place the DevTools protocol is spoken; `src/app.ts` (`ChromiumApp`) keeps the policy, and
  `test/engine-boundary.test.ts` fails on a CDP method or a Chromium import anywhere else.
- **Services on one host.** Each module in `system/backend/src/` exports a service (`defineService`): the
  methods the page may call, each with the kinds of its arguments, and the events it may push.
  `system/backend/services.ts` lists them, and `ServiceHost` (`system/backend/host/host.ts`) registers them on the
  app, checks every call's arguments before the module runs, refuses a method name declared twice,
  and drops an event a service did not declare. The app serves them on the page's channel
  (`app.callTable()`, in the same serve table as the models' and the actions'), and its events go
  out as relayed frames on it.
- **What services share**, in `system/backend/host/`: `run` and `runSync` for a command (a timeout that
  kills, a secret on stdin, never a rejection), the validation helpers, `readJson` and `writeJson`
  for state files, `fetchNamed` for every request (scriptc looks a name up on the main thread, so
  the name is asked of `node:dns`'s resolver first, or the backend stands still for as long as no
  name server answers), and `platform.ts`: what the system is (init, logind, network, audio, modem, root
  runner), read once at start and written to the journal.
- **The contract** is `system/backend/contract.ts`, the types the page and the backend both read. A parity
  test (`system/backend/test/parity.test.ts`) holds the services, the contract and the page's demo backend
  to the same methods and events.
- **The system's tools**: NetworkManager (`nmcli`) for Wi-Fi and data, ModemManager (`mmcli`,
  `gdbus`) for the modem, SMS and calls, PipeWire or PulseAudio for sound, logind or elogind for
  power and brightness, sway's IPC for the screen, GStreamer and libcamera for the camera and
  thumbnails, sysfs for the battery. A missing tool makes its feature answer `present: false`.
- **Mobile data's access point** (`system/backend/src/apn.ts`, `system/backend/src/network.ts`): NetworkManager's own
  lookup goes by the network the phone is on and fails when the carrier is missing, so the backend
  resolves the APN itself from the SIM's home carrier (ModemManager's SIM operator code, and its
  GID1 where the provider database lists one) in mobile-broadband-provider-info, and writes it into
  the gsm connection; several carriers on one code, or none, ask the person instead of guessing.
  Settings › Network shows why data is down and the access point in use, and takes one from the
  carrier's list or typed (the password goes to nmcli on stdin). The connection retries twice, as
  each failure lengthens the modem's back-off.
- **The loopback server** (`system/backend/src/loopback.ts`, port 8471) serves the page for the IWA install on
  Host `127.0.0.1`, the camera's and music's streams behind a per-run key, and each installed Light
  app's current bundle on Host `<id>.apps.localhost` (a route without an extension is
  `index.html`; every path is held inside the bundle's folder). Every app origin also gets the
  shell's fonts, icons and wallpapers under `/.carlos/`, same-origin.
- **Terminal** (`system/backend/src/terminal.ts`) reaches a login shell through `carlos-devvm-agent`
  (`system/native/devvm-agent/agent.c`), a small static helper that forks a shell on a pty and carries its
  bytes in frames: over cloud-hypervisor's vsock in a development VM, or over a Unix socket
  (`--terminal-socket`; default `/run/carlos-devvm/sock/agent.sock`). On the phone `platforms/phone/session.sh`
  starts the agent as the person under `$XDG_RUNTIME_DIR/carlos/terminal.sock`, so the Terminal app
  opens the phone's own shell, not a VM's.
- **System packages**: bundles shipped with carlOS in `--system-apps` (beside the page's folder),
  in the installed layout, served like installed ones and never uninstalled; the built-in lock
  screens and homes are these (`distribution/build.sh` lays out every lock, home and
  keyboard the page carries, and its apps whose record says `system: true`, in `share/carlos-shell/apps/`). `lockLooks()` and `homeLooks()` list the lockscreen and home packages.
- **Music** reads `~/Music` and a read-only system folder (`--music-system`, default
  `/usr/share/carlos/music`, where `carlos-sample-music` installs). A folder is a record (a
  `CD1`/`Disc 2` folder joins its album folder). Its name and artist are the tags' when at least
  60% of its songs share them, else the folder's name; its year is the folder's name's, else the
  tags'. Web addresses are cut from the tags, and an artist has one spelling in the whole
  collection (`system/backend/src/music-records.ts`). `audio-tags.ts` reads the
  tags and durations from the files' own headers (GStreamer only as a fallback), cached in
  `<home>/.cache/carlos/music/index.json` by size and mtime so a later start answers at once. A
  scan reading more than 40 files reports `musicReading` progress and the first scan syncs the
  album and track rows about every 1.5 s; the person's records come first, and every stream is
  held inside the folder its track was found in. Small JPEG/PNG covers beside the songs or
  embedded are served directly, and only larger or other pictures go through `gst-launch-1.0`.
- **The media library** (`system/backend/src/library.ts`, [docs/creator-apps.md](creator-apps.md)):
  every image, video and sound under `~/Pictures`, `~/Videos` and `~/Music` is identified in place
  by its content hash (SHA-256, the first 24 hex characters, streamed), so a file keeps its title,
  tags, notes and transcript when it moves. The index and a per-path cache (so an unchanged file is
  never hashed again) live in `<state>/library/`, with a `<hash>.md` sidecar and a
  `<hash>.transcript.json` in `@lightstart/library`'s formats; a file gone from every path is
  kept 30 days as missing, then dropped. The first scan runs in the background, a few files at a
  time, a large file hashed by `sha256sum` in a process of its own and the index saved as it goes;
  listing, search over titles, tags, names and transcripts, and edits are the service's
  `library*` methods. The carlOS API's level 6 serves it as rows (`library.*`) to apps the person
  allows and `media.pick` through the system's picker, a seam until its sheet is drawn; the
  loopback server streams a picked or `library:read` app's files from `/.carlos/media/<hash>` on
  its own origin, and answers anything else 404. Formats Chromium cannot show (HEVC videos,
  HEIC/HEIF pictures) are converted once into `<state>/library/playable/` by the table in
  `playable.ts` (ffmpeg for videos, libheif's `heif-dec` for pictures), and the library, Gallery and
  the media route use those copies. Settings › Videos holds two switches on the `setting` row: convert a
  video when it is opened (off: Gallery shows Convert), and convert ahead while the device charges.
- **Transcoding** (`system/backend/src/transcode.ts`): a video's sound becomes AAC in an MP4 with its video
  stream copied, so Studio's Opus output (which WhatsApp and iOS Photos reject) becomes one they
  take. The backend runs GStreamer (`qtdemux` or `matroskademux`, the sound decoded, the first AAC
  encoder installed — `avenc_aac`, `fdkaacenc` or `voaacenc` — and `mp4mux` with `faststart`), or
  ffmpeg when there is no GStreamer encoder. Both files are held inside the home, one job runs at a
  time, the carlOS API's level 6 serves it as `media.transcode` to an app that may read and write
  the files, progress arrives as `media.transcode`, and the library is told the file written.
- **Fitness** ([docs/fitness.md](fitness.md), the carlOS API's level 5): `workout.ts` runs the
  one workout on the phone for the app that started it: a logind sleep inhibitor from start to end
  (`suspend.ts`, through `elogind-inhibit` or `systemd-inhibit`; the session's auto-suspend loop
  already honours it), the GPS held at about 1 Hz through `location.ts` without a frame using
  location (and honouring the system Location switch), the samples appended to `<state>/workouts/<app>/<id>.jsonl` (read back by that app
  only), and the workout kept in `<state>/workout.json`, so a restart brings it back paused.
  `activity.ts` reads a hardware step counter where Linux exposes one (IIO's `in_steps_input`)
  every minute and at resume, into hours and days kept two years; a phone without one answers
  `available: false`. `heart.ts` finds Bluetooth LE heart-rate sensors through BlueZ (`busctl`
  calls, a `gdbus monitor` for the readings), parses the Heart Rate Profile's measurement, keeps
  each device owned by the app that picked it, and feeds a running workout of that app. The
  shared fitness record is five models (`workout`, `route`, `day`, `pulse`, `count`), served
  as rows narrowed to the kinds of data the person granted each app.
- **Bluetooth** ([docs/bluetooth.md](bluetooth.md)): `system/backend/src/bluetooth.ts` is the system's
  own adapter over BlueZ (`busctl` calls and one `gdbus monitor`): the state the page gets, power,
  the adapter's name, a scan, and pairing, connecting, disconnecting and forgetting devices. When
  BlueZ or the adapter is missing it reports why (service not running, rfkill blocked, no
  controller) and turning Bluetooth on first asks `carlos-root` for `bluetooth-up`.
  `system/backend/src/bluetooth-agent.ts` runs `bluetoothctl` as the pairing agent while Bluetooth is on,
  and its questions become `bluetoothAsk` events for the page. It is the shell page's alone; apps
  reach Bluetooth through the backend's core (`system/backend/src/bluetooth-gatt.ts`) via the host API and a
  `navigator.bluetooth` layer in their frames (docs/bluetooth.md, "Apps: one core, two APIs").
- **WebMCP** ([docs/webmcp.md](webmcp.md)): Chromium runs with the `WebMCP` feature, and the
  engine enables its DevTools domain on each controlled frame's session as the frame starts (a
  frame's `tools`, `system/backend/engine/chromium/webmcp.ts`, the only module that knows WebMCP's
  wire). `system/backend/src/webmcp.ts` keeps the tools each frame's page registers (an app's when the frame is
  `<id>.apps.localhost`, a site's otherwise), drops a frame's tools when it navigates or goes, since
  Chromium announces neither, and gives them to the page as `webmcpTools` and `webmcpCall` (a
  timeout cancels the call). Carlos (`packages/carlos-ai`) offers them beside his own tools under
  the phone's rule, every one refused behind the lock and checked against its schema first, since
  Chromium checks nothing.
- **Privilege**: the backend runs as the person. Power and brightness go through logind. Updates
  go through `carlos-root` (Settings › Updates: the channel, Check, what would change, Install,
  and Go back to the carlos version kept before the last install); the disk's encryption expected
  a runner that only the NixOS images had, so the Security page has nothing behind it yet.

## The page

`system/shell/` is one Light app on Light's conventions (`system/shell/CONVENTIONS.md` has the rules, and
`light check` holds them with the project's own rules in `system/shell/check/rules/`): models for the
data, controllers for state and behaviour that never touch the page, views for drawing, `src/attach/`
for the DOM helpers views own, `src/lib/` for pure logic. The same build runs on carlOS, in a
browser tab on the demo backend (`?backend=demo`, what os.trycarlos.dev serves) and in the tests.

- **Data.** Every collection carlOS keeps is a model of `@carlos/models` (`packages/carlos-models`):
  the person's `setting` row (owned by the `preferences` controller) in `main`, and in `device` the
  tasks, projects and duties, contacts, the call log, conversations and messages, photos, the music
  library, the installed apps and the Browser's open tabs (`tab`). The page is a Light worker app (`worker: true`): on carlOS the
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
- **The Browser's tabs.** The Browser's open normal tabs are rows of the `tab` model in the `device`
  store: each keeps its order, active flag, address, title, page title, icon, zoom and the tab's own
  back/forward history. The `browser` controller writes through the model when a tab opens, closes,
  is activated, navigated, retitled, zoomed or moved (opens, closes and the active tab at once;
  title, icon and history after about a second), and reads the rows at start before the first tab
  is drawn, rebuilding each with a fresh runtime id and token in `persist:web`; private tabs stay
  in memory and are never written.
- **The paired computer's routes.** Each pairing record keeps `endpoints: { home, internet,
  lastHomeMs, lastInternetMs }` (old records migrate to `home = url`, `internet = ""`).
  `src/lib/host-routes.js` learns each computer's internet address from the sealed
  `POST /v2/endpoints` op on a successful home request (retrying on the next success until it is
  known, then at most once an hour), persists it to the pairing and registers it with the
  backend's AI relay (`aiEndpoints`), chooses home when its last success is recent or a
  one-second connect probe answers and else internet, probes home again after a network change or when the app returns,
  and fails a request over to the other route only when it failed to connect, never after bytes
  may have reached the host (a Noise counter would replay). The backend relay
  (`system/backend/src/ai-relay.ts`) accepts private home addresses and those registered pairing
  origins (http or https), still under `/v2/`, size-capped and following no redirects.
- **Tasks and the paired computer.** Tasks shows carlOS's own projects from the device store and,
  when the phone is paired with a computer (`src/lib/carlos-keys.js` keeps the list of pairings,
  migrating the old single `pairing` record), the first paired computer's lightcode projects and
  tasks under the computer's name (`carlos-tasks-computer`,
  `controllers/computer-tasks.js`). The page asks the paired AI host for them over a sealed
  `POST /v2/tasks` (Noise KK, through the backend's AI relay on the phone or plain `fetch` in a
  tab), and the host forwards the request to lightcode's hub on the computer's loopback
  (`system/ai/host/lightcode-hub.ts`). It fetches when Tasks opens and every five minutes while it
  is open, sends ticks and new tasks the same way while the host answers, and keeps the last good
  answer with its time in the page's IndexedDB (`carlos-ai` database, `tasks` store, separated
  from the keys) for when the computer is out of reach; offline ticks and adds are disabled.
- **Links and the paired computer.** Links shows the links saved on the first paired computer
  (`carlos-app-links`, `controllers/links.js`). The page asks the paired AI host for them over a
  sealed `POST /v2/links` (Noise KK, through the backend's AI relay on the phone or plain `fetch`
  in a tab), and sends state changes, tags, lists, new links, note edits and removed links the
  same way while the host answers. Covers come from the computer through the same session, one request per saved
  link that has one, held in the page's `carlos-ai` IndexedDB beside the cached links and shown
  from there when the computer is out of reach; the page never requests a cover from the saved
  site. It fetches when Links opens and every five minutes while it is open, and keeps the last
  good answer with its time in the `tasks` store; offline the cached links and covers are read
  only.
- **The paired computer controls the phone.** With Settings › AI › Control from your computer on At
  home or Anywhere, `controllers/phone-control.js` listens for the paired computer's commands over
  the same sealed channel (`POST /v2/control`, `@carlos/ai` `hostControl`): the phone opens every
  connection and nothing listens on it. The person allows it on the phone, for an hour at most;
  the backend runs each command as the session's user (`system/backend/src/control.ts`:
  `controlRun`, `controlStop`, `controlHold`, the `control` event), and the computer's side is
  `system/ai/host/control.ts` with the `phone.ts` command. The rules, the messages and the limits
  are in [`phone-control.md`](phone-control.md).
- **Sessions and the paired computers.** An app declaring the asked `computer:sessions`
  permission may call `computer.computers`, `computer.sessions`, `computer.transcript`,
  `computer.send`, `computer.answer` and `computer.approval`, and one declaring the asked
  `computer:start` permission
  may call `computer.start` (starting a session or the assistant in a folder inside the
  computer's home, forwarding to the hub's `/api/dispatch`), at API level 9 (`src/lib/host-api.js`, `docs/api/`).
  `computer.suggest` (what a live session's composer would complete for text), `computer.command`
  (running a slash command in a live session), `computer.offers` (its app's settings, pages and
  actions), `computer.page` (one of its pages) and `computer.item` (one row of a page) are added
  at API level 11 under the same `computer:sessions` permission. Each paired computer is known by a stable id
  derived from its host key and name, never its address or keys; Settings › AI lists every pairing
  with a Forget button and a Pair another computer row (`controllers/carlos-ai.js`,
  `views/carlos-settings-ai.js`). The shell's `controllers/computer-sessions.js` keeps one sealed
  `@carlos/ai` `hostSessions` client per pairing over the backend's AI relay (or plain `fetch` in a
  tab), polls each computer's snapshot in the foreground (10 s while a session view is watched,
  15 s for the list, with a single flight per computer and 5/15/30 s backoff on failure; ordinary
  polls never bypass the backoff and a transcript only refreshes a snapshot older than the list
  cadence) and polls an open session's transcript rows (2.5 s while running or waiting, 10 s while
  idle, reading ended sessions once); polling pauses while the app holding `computer:sessions` is
  not visible and refreshes at once when it returns, and a failure keeps the last cached sessions
  and rows for the out-of-reach view. The
  `hostSessions.snapshot()`, `rows()`, `send()`, `answer()`, `approval()`, `suggest()`, `command()`,
  `offers()`, `page()`, `item()` and `start()` calls are sealed `POST /v2/sessions`
  (`system/ai/host`) forwarded by the AI host to lightcode's hub `/api/sessions`, `/api/requests`,
  `/api/session/rows`, `/api/user`, `/api/answer`, `/api/approval`, `/api/app/<what>` and
  `/api/dispatch` on the computer's loopback, so no hub port or
  token reaches the phone and the hub fills its own token for user messages and answers. The
  snapshot carries each session's `approval` mode (`ask`, `auto`, `plan`, `full` or empty when
  unknown) and each agent's last reported rate-limit windows (`limits`), cached with each
  computer's sessions and answered by `computer.sessions`. `send`, `answer`, `approval`,
  `suggest`, `command`, `offers`, `page` and `item`
  refuse an out-of-reach computer with "`<name>` is out of reach", `approval` changes a session's
  approval mode without asking for each action, `suggest` and `command` complete the composer
  and run a slash command, `offers`, `page` and `item` show the session app's settings, pages,
  actions and rows, `start` refreshes
  the computer's snapshot after starting a session or the assistant, and after an action
  the controller invalidates and refreshes that computer's snapshot and the session's row window;
  the read-only `suggest`, `offers`, `page` and `item` calls refresh neither. The
  shell caches each computer's sessions, requests and rate-limit windows in IndexedDB (`carlos-ai` database, `tasks`
  store), bounded to the last 200 rows of the last 8 viewed sessions (`lib/carlos-keys.js`), and
  saves the sessions cache only when its sessions, requests or limits change, folding `lastSeenMs`
  into that same write (and at most once a minute when unchanged; row changes are not written to
  the sessions cache). It emits the relayed `computer.sessions` event (`{ changed: true }`) to
  sessions of apps that declare and hold the permission only when the sessions, requests or
  limits change (`controllers/host-api.js`); successful `computer.computers`,
  `computer.sessions` and `computer.transcript` polls are not journaled. While at
  least one computer is paired and an installed app declaring and holding `computer:sessions`
  (currently lightcode) is present, the same controller runs a background snapshot poll every
  30 s with the screen on and every 120 s with the screen off or locked, plus one pass on
  screen-on or unlock, refreshing summaries and open requests only and backing off an
  out-of-reach computer as the foreground does. Fresh snapshots raise shell notices as `lightcode` (title `agent · project`)
  for a new open request and a failed turn, and for a finished turn only when Settings › AI's
  "Finished turns" switch is on (`carlos.notifyFinished`); deduplication keys per request id and
  turn persist in a bounded shell storage list (`carlos.computerSessions.notified`), so a
  restart stays quiet. Each notice's Open action and tap call `apps.open("lightcode",
  "/session/<computer>/<key>")`; the lightcode app's `uses` stays `["computer:sessions",
  "computer:start"]` because the shell raises these notices on its behalf, not the app. The app pins
  the assistant first under each computer, opens a New session sheet or dialog to pick a saved or
  recent folder, agent and first message, keeps saved folders per computer in its own local storage,
  and offers a composer to continue an ended session (resuming its agent session).
- **The page and the controllers.** `carlos-root` is the one view that binds the document: the size
  class and the zoom, the theme (`applyTheme`), the appearance, the body's classes, the long-press
  menu, and the document's events (activity, the power key, visibility, the fields' focus for the
  keyboard, the Browser's shortcuts); it also owns Music's audio element (`src/attach/audio.js`) and
  the automation hooks (`src/attach/automation.js`).
- **The carry.** Holding the mustache in the bottom bar lifts it (`carlos-navbar`), and the finger
  carries it over the screen while Carlos listens. `src/controllers/carry.js` holds the gesture and
  asks what is under its aim, one question at a time, through `src/attach/point.js`: the shell's own
  document is read directly, a frame through the reader kept in its script world
  (`src/lib/thing-script.js`). Only carlOS's own screens and apps are believed when they say what a
  thing is (`data-carlos-type`, `-id`, `-label`), an app's frame only while its page is still the
  app's; a password field and a private tab are never read. `carlos-carry` draws the mustache, the
  ring around the thing and the refusal. What it was let go on is kept in `carry.pointed`:
  Carlos's turn tells the model about it as data, and one conversation lasts while the card is
  open. `carlos-card` is where every state of Carlos is drawn (asking, listening, working,
  confirming, done, stopped, error): a small card placed by `src/lib/card.js` beside the thing, or
  over the bar when there is none or no room. Its quick actions are Carlos's own
  (`src/lib/card-actions.js`), each a request to the model; the apps' come later
  ([docs/carry-plan.md](carry-plan.md)).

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
- **Folders.** A record's `folder` gathers its apps into one row (`src/lib/folders.js`,
  `src/views/carlos-folder-parts.js`); opening it shows its apps with a way back. A search lists
  matching apps one by one, and matching a folder's name lists every app in it.
- **Windows.** A shell app's window is its id, drawing `carlos-app-<id>`; an installed app's is
  `app:<id>`, drawing `carlos-app-site`; the desktop's workspaces, tiling and snapping are below.
  An installed app's window may also sleep (Apps, "Sleep"): it stays in the list and the switcher,
  but its view draws no frame until it is in front again. The switcher asks the backend's
  `memoryApps` for each open app's share (a short memory-infra trace maps Chromium's processes to
  their sites, and /proc gives their PSS). On a phone every window
  is the whole screen and the bars
  follow what the app declares, never what is on the screen (`src/attach/bars.js`): a shell app runs
  edge to edge, its lists ending with the navigation bar's room (`--layout-navbar-clear`) and its
  command bars above it, the buttons on a scrim of its ground (`--carlos-app-end`), the status bar
  its top (`--carlos-app-top`), both by default its root's background; a site ends above the bar on a black band,
  its status bar in its colour. A Light app in a frame reports its ground through the host client
  (its canvas background: the system canvas when it follows the theme, its own when not, plus any
  `--carlos-app-top` or `--carlos-app-end` it sets); its window takes those, ends above the bar with
  its band in that ground rather than black, and its bars and scrim follow it as a shell app's do.
  Settings › Display's Text size sets the phone's zoom
  (`src/lib/size.js`); every frame is held at zoom 1. On a phone a long press opens no desktop menu
  in the page, and in a tab, a site or a Light app it selects text carlOS's way (the lock, the
  home, the keyboard and a game's preview only hold the menu back), unless Settings › About's
  developer switch keeps Chromium's menu, with Inspect. The frame's `selection` layer
  (`src/lib/layers/selection.js`, over `src/lib/selection-script.js`) takes the word Chromium selected and selects it again from
  script, so Chromium's bubble and handles never show. It draws its own handles and reports the
  selection's box on the console with the frame's token. The shell (`controllers/selection.js`,
  `<carlos-selection-bar>`) draws a bar beside it: Copy, Select all, Share (the message compose
  sheet) and Search, plus Cut and Paste in fields. Paste, here and in the keyboard's tools, is the
  engine's own (the contract's `paste`): the page gets its paste event, with what was copied as it
  was, and the shell never reads the clipboard. A long press on a link in a Browser tab is the `links` layer's instead: it reports the
  address and the words with the frame's token, and `<carlos-browser-link>` offers what to do with
  them.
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
  the client and answers on the iframe's window through the same broker. With no look,
  or a package that has not called `lock.shown` within ten seconds of the screen being on, only the
  theme's ground is left, which a tap, a click or a key takes to the PIN, and the journal says why; a
  package with no address to be served from is asked for again each time the screen comes on. The shell's keypad (`carlos-lock-pin`, the package's
  mark at its top) takes the PIN over either. Settings › Look (`carlos-settings-look`) chooses the
  layout, the theme, the layout's own settings and a lock or a home apart from the layout;
  Settings › Lock screen (`carlos-settings-lock`) the typeface looks draw with, the lock's own
  settings (its record's `lock.options`, as a home declares its own: `src/lib/look-options.js`; off
  and on draw a switch, the choices kept for each lock in the `setting` row's `lockOptions`) and what
  the lock may show.
- **The screen off and on** (`controllers/power.js`): going off, black fades over everything and the
  panel goes dark after it. The black is gone and the shell locked while the panel is off, so the
  screen comes on to the lock itself, with nothing to wait for or to lift. Nor is the lock loaded
  then: each of its frames opens once, and the next is made as the phone unlocks (`lock.round`,
  `views/carlos-lock.js`), drawn unseen until it says `lock.shown`, then kept without drawing until
  the fade starts, when it draws again under the black. A waiting lock whose process ended, or whose
  version or settings changed, is made again. Mustache's entrance is a setting of its own, off
  unless the person turns it on; a lock with one gets ready on `lock.sleep`.
- **The boot** hands over without a seam: Plymouth's splash (`carlos-bootsplash`), sway's
  background and the page's first paint are the same mustache on cobalt, and `carlos-boot` keeps
  it (on the theme's ground) until the lock look has drawn its first frame or the fallback shows.
  The shell answers a look's `lock.shown` once that layer is gone, so a look with an entrance
  (Mustache's, when its animation is on, starts on the splash's picture and glides the mustache to
  its foot) moves only when it can be seen.
- **The home.** On a phone, Start shows the chosen home package (in the home component's frame,
  `carlos-component-frame`: a controlled frame on carlOS, an iframe from `/homes/<id>/` in a tab,
  like the lock's), under the status and navigation bars, which stay the shell's; a home that has
  not called `home.shown` within 4 s of the screen being on gives way to the shell's own home, the
  tiles. The lock and the home are the first two components (`src/lib/components.js`, [Components](#components)),
  sharing that frame and its health check. Which home is the layout's (Mustache's by default);
  its own settings, which the package declares, are in Settings › Look, and so is the tiles' style
  (Solid, Glass, Tinted, Dark glass, Themed: the theme's ink on its ground).
- **What a home shows** is the home controller's (`src/controllers/home.js`), for both homes: the
  apps with their marks, the arrangement (which apps and live tiles, in which order, in pages, and the
  dock), the lines, the song. Metro's Start draws it as tiles; the host API hands it to a home package.
  The arrangement is the setting row's `homeArrangement`, null until there is one, when each home shows
  its own default (`src/lib/home.js`, `src/lib/home-apps.js`). Its rules, with no page in them, are
  `packages/carlos-ui/home/arrange.js`. Start cuts the pages to the screen (`src/controllers/start.js`),
  so what does not fit goes on the next one, and puts the running workout and the apps' live lines on
  the first (`src/lib/home-live.js`), which take their room from Today and the player. Every change
  goes through the controller's `change`, from Metro's own arranging (`src/attach/start-arrange.js`
  for the finger, over the gesture in `packages/carlos-ui/home/hold.js`; the Add sheet is
  `carlos-home-add`), from All apps, from the App Store when an app comes or goes, and from a home
  package (`home.arrange`). `test/home-parity.test.js` gives both homes one set of values and fails
  when one leaves out what the other shows. The design is [docs/homes.md](homes.md).
- **Controlled frames** (`src/lib/frame.js`, shared by the Browser and installed apps): the page
  reaches the element only through its handle (`src/attach/frame-handle.js`: scripts, the request
  interceptor, history, zoom and the frame's events in carlOS's names, the `<iframe>` of a tab
  beside it; `test/frame-boundary.test.js` holds every other file to it, [docs/engine.md](engine.md)),
  and every script it puts into one is a layer of `src/lib/layers/` (`index.js` lists them, each
  saying what it replaces, wraps or only listens to; `src/lib/frame-kinds.js` says which kinds of
  frame get which, in order; `src/attach/frame-layers.js` alone knows Chromium's content-script
  shape; `test/layers.test.js` fails on a global overloaded anywhere else);
  web permissions through the broker (below), new windows opened in the Browser, trackers blocked in
  installed sites as in Browser tabs (`src/attach/frame-blocking.js`, the same list and switch;
  the hosts list and the filter list of `src/lib/filters.js`: network rules in the request
  interceptor, cosmetic CSS as content scripts, and scriptlets installed in the frame's main world
  by the backend before its first document); uninstalling an app clears its own partition
  (`persist:app-<id>`, through a frame briefly made in it, `clearPartition`, the engine's, in `engine/chromium/engine.ts`). The
  backend pauses every controlled frame as it starts, sends its setup without waiting for the
  answers (a frame sharing its process with another tab of its site answers only once it runs) and
  gives it Chrome's identity (user agent
  and client hints) before its first request; on a phone the frames present Android Chrome's
  mobile identity, so sites such as YouTube serve their phone layout instead of a desktop one
  squeezed into the screen. A site may need another identity: before a site's frame navigates, the
  shell marks it and asks the backend for the desktop or mobile one, only when the frame does not
  have it already (`src/attach/identity.js`, `setFrameAgent`; Light apps keep the machine's own);
  WhatsApp Web defaults to desktop, and the Browser's site sheet has a Desktop
  site switch that keeps the choice per host in the setting row's `siteAgents`. The frame's field
  script reports each focused field's login role and,
  when a form sends a password, the sent login with the frame's real origin; those lines are handed
  to the passwords controller and never logged.
- **Language**: every word the shell draws goes through Light's i18n (`t("<area>.<key>")`), with a
  dictionary per area in English and Portuguese (Brazil) (`src/locales/`, `docs/translation.md`);
  the `setting` row's `language` chooses (Settings › Display), and dates, times and numbers follow
  it through `Intl` (`src/lib/locale.js`). `test/locales.test.js` keeps both languages' keys and
  holes the same, and the check `carlos-os/view-control-names` that every control has a name.
- **The permission broker** (`src/lib/permissions.js`, the `permissions` controller;
  [`docs/permissions.md`](permissions.md)) answers every request an app makes, the carlOS API's
  capabilities and a frame's web permissions alike, by one rule: a permission carlOS does not offer,
  a component asking, another origin inside an app's frame, or an app not declaring it in `uses`
  is refused; what the person allowed or refused is kept on the installed app (`granted`,
  `refused`) or, for a Browser site, on the `setting` row (`sitePermissions`); anything else is
  asked in a prompt over the app (While using the app, Only this time, Don't allow), never for an
  app not in front or behind the lock. Camera, microphone, location and the rest of the asked
  kind are never granted at install. A frame's request reaches it through the access shim (a layer
  of the page, `src/lib/layers/access.js`, that the backend installs in every frame's main world,
  `setFrameLayers`: it asks before `getUserMedia`, geolocation and clipboard reads) and the access relay (the
  `access-relay` layer, a content script in the frame's isolated world that relays the ask with the
  frame's real origin, which `src/attach/frame-access.js` reads); Chromium still enforces: the shell holds the
  camera and microphone and allows a frame's media request only right after an allowed ask, and
  the backend's `framePermission` turns an origin's location or clipboard on only while allowed.
  The status bar shows a dot while the camera, microphone or location is in use; Settings ›
  Privacy › Permissions and the Store's installed app menu change or take back what was kept.
  A system-wide Location switch (`location` controller, the setting row's `locationOn`, on by
  default) tells the backend's `Location` service (`enabled`, reported as `{ enabled, source, on }`
  by `locationStatus`, with `mode`); off, the GPS stops at once and frames get no position, the
  broker refuses location asks without a prompt and leaves what is kept alone, Weather falls back
  as refused, and current location uses stop. The person may also set a fixed place
  (`locationSource` and `locationPlace` on the setting row): with it, the GPS is never powered,
  frames and `locateOnce` (Weather's "here") get the place at 5000 m accuracy, and workout holds
  get nothing from it; `mmcli -L` at construction says whether a GPS source exists. Quick settings
  has a Location tile whose detail names the place, what is using location now or how many apps
  are, holding it opens Settings › Privacy › Location, which lists the switch, the "Where you are"
  choice and Open-Meteo place search, uses now, recent uses and the apps and sites allowed (opening
  their permissions).
- **Passwords** (`src/lib/passwords.js`, the `passwords` controller, `src/attach/fill.js`;
  [`docs/passwords.md`](passwords.md)): the backend keeps the person's logins for sites in
  `passwords.json` in the state folder (mode `0600`, on the phone only), and answers every
  password's value, so no secret reaches the keyboard. The strip of a login field is offered the
  site's saved usernames (most recently used first) and, for a new password or a site with none, a
  strong one made without a bias or a confusable character; a tap fills the username and password
  through the frame, only where `location.origin` is the login's, with the native value setter and
  input and change events. A sent login carlOS does not know asks *Save* / *Not now* / *Never for
  this site* in a prompt, keeping the password in memory only until the answer or two minutes.
  Settings › Passwords lists the logins by site, shows or copies a password after the PIN
  (`unlock`), removes one, and lists the never-save origins.

### The desktop

carlOS decides three things apart (`lib/size.js`, `controllers/system.js`): the **mode** (phone or
desktop), the **input** (touch, keyboard, pointer) and the **size class** (compact, medium,
expanded). The mode comes from the machine's form (`system/backend/host/form.ts`: postmarketOS's
`deviceinfo_chassis`, else the firmware's SMBIOS chassis type, else a touchscreen without a
keyboard is a phone), pinned by Settings › Display › Mode (Automatic, Phone, Desktop) and tried
with `?mode=`; with no backend, the window's width decides. A phone is always compact; a desktop is
its width's class, never compact. The input is the machine's own readings, read again every 30
seconds. A tablet is a phone laid out larger, not a mode of its own. The on-screen keyboard shows
in phone mode and in desktop mode when there is touch and no keyboard. In a tab with no machine
reading, a fine or hovering pointer counts as a pointer and a keyboard even with touch (`inputOf` in
`lib/size.js`). On a desktop size that keyboard sits above the taskbar and over the windows, at most
720 px wide and centred. The lock and the idle lock
work in both modes; a desktop signs in on the lock itself, with the PIN's field or an arrow without
one. The screen's own timeout follows the machine: a phone keeps its minute, while a desktop never
turns the screen off plugged in or without a battery and waits ten minutes on battery, unless the
person chose a timeout in Settings.

The **tray** holds quick settings and notifications as one flyout, with the network, the volume and
the battery, and notifications as toasts above it. A desktop's cursor is `capitaine-cursors`, and a
virtual machine uses a software cursor (`WLR_NO_HARDWARE_CURSORS`).

On a desktop every window belongs to one of four **workspaces** (`WORKSPACES`,
`controllers/windows.js`), the numbers 1 to 4 at the taskbar's left; Hyprland's, for a person who
knows them. A window opens on the workspace in front and stays there; clicking a number, its wheel
or a shortcut switches, and a switch hides the rest (`display: none` on the frame, so an app keeps
its state) and hides them for `app.paused` and for sleep's order. A window on another workspace is
hidden, and opening an app whose window is elsewhere switches to it. The taskbar's app buttons show
the current workspace's running windows; a right-click moves one to another workspace.

A workspace may **keep tiling** itself with an arrangement from `lib/arrange.js`: grid, columns,
main and stack, or cascade. The taskbar's arrange flyout offers the four, Maximize all, Minimize
all, Restore all, and per workspace a keep-tiling choice and the gap (none, small, large, kept on
the device). Keep tiling re-applies the layout when a window opens, closes, minimises, restores or
moves, and when the area resizes; dragging a tiled window's title bar swaps it with the window it is
dropped over. Snapping and maximising win until the next re-tile.

**Windows** move, resize from every edge and corner, snap to halves and the top, maximise,
minimise, restore, come forward on a click, and close. A double-click on the title bar maximises a
window and restores it (`attach/window-drag.js`, where a press is a drag only after 4 px). A window
has one bar: the Browser's tabs are drawn in it, with the caption buttons over its end
(`window.bare` in its record). Keys typed into an app go to its frame, so
the system's shortcuts are sway's: sway consumes them and tells the backend (`carlos-shortcut`
appends `shortcut NAME` to `carlos-key`, `system/backend/src/keys.ts`), which tells the page
(`controllers/shortcuts.js`), which does it even while an app has focus. A shortcut affects the
desktop only, except Lock, which works everywhere. Alt-Tab opens the switcher's row in
most-recently-used order; releasing Alt takes the chosen one, Escape leaves it, a click takes the
one clicked. **The page's full screen** (`controllers/page-screen.js`, `attach/page-screen.js`) is
offered only in a browser tab, with no controlled frames and where `document.fullscreenEnabled` is
true; it is not app-level `windows.fullscreen`. F11, a Full screen quick-settings tile, and a Full
screen row from the taskbar search (`full screen`, `fullscreen` or `tela cheia`; a row shows from
three letters and the whole phrase chooses it on Enter) toggle it. Enter in the taskbar search runs
the chosen row, marked in the filtered list: the best matching app (exact name, then a name
starting with the text, then a word starting with it; two letters at least unless the name is
exact), an exact folder's name to open that folder in Start's list, an address in the Browser before
any app, the Full screen command, or the web search row at the end; arrows move the choice and
typing returns it to the best match (`src/lib/folders.js` `searchAction`). State follows `fullscreenchange`, so
leaving the browser's way updates the tile. While full screen the page locks the keyboard where it
can and says once that holding Esc leaves. In a browser tab, a Light app's same-origin iframe passes
F11, Super, Meta combinations, Alt+Tab and Alt+F4 to the page (`src/attach/frame.js`), and cancels
the app's key when the shell takes it.

| Keys | Does |
|---|---|
| Super | Start |
| Alt+Tab, Alt+Shift+Tab | The switcher, forward and back; releasing Alt opens the one chosen |
| Super+Left, Super+Right | Snap to a half |
| Super+Up, Super+Down | Maximise; restore, then minimise |
| Super+D | Show the desktop |
| Alt+F4 | Close the window |
| F11 | Full screen of the page (in a browser tab; holding Esc leaves) |
| Super+1 to 4 | Workspaces 1 to 4 |
| Super+Shift+1 to 4 | Move the window in front to that workspace, without following it |
| Ctrl+Super+Left, Ctrl+Super+Right | The previous, the next workspace |
| Super+t | Keep the workspace tiled: off, then on with the last layout |
| Super+g | Arrange the workspace as a grid |
| Super+E | Files |
| Super+A, Super+N | Quick settings; notifications |
| Super+L | Lock |

`app.json`'s `layouts` says which modes an app is made for. An app made only for the phone opens on
a desktop in a phone-shaped window that does not resize, as Android and ChromeOS open theirs, and
the Store says so on its page. `window` gains `minWidth`, `minHeight` and `resizable`; `needs` names
the hardware without which the Store does not offer it (`camera`, `modem`, `touch`, `keyboard`).
`system.window` mirrors the window's mode, size class, size and input and `window.setTitle` sets its
title, both at API level 3; `light carlos:check --sizes` opens an app at 360, 800 and 1280 px and fails on
content wider than the window.

### Pull to refresh

Pull to refresh is one gesture and one look for the Browser and every app that wants it. The
Browser puts a layer into its tabs at document start (`src/lib/layers/pull.js`, the arithmetic in
`src/lib/pull.js`) that arms on a single touch that starts at the top of an unzoomed page, on nothing
that pans on its own (a canvas, a map, an input, a nested scroller not at its top), in the top
frame only; while armed it reports the pull's distance through the tab's token and holds the page's
own scrolling. A page that asks for none (`overscroll-behavior-y: contain` or `none` on its root,
as Chrome on Android honours) is never pulled, so sites with their own pull to refresh keep theirs.
The shell draws the indicator over the tab (`carlos-app-browser`) and calls the Browser's
`reload()`. A pull in the Browser is a normal reload, as Chrome on Android does, not one that skips
the cache. Chromium's own `--pull-to-refresh` is not used: it runs on the top-level page, which on
carlOS is the shell, so a pull would reload carlOS.

The content follows the finger with a rubber band up to about 96 px; past 64 px it is ready, with a
short vibration where the device has a motor. A thin line at the top of the content grows from the
centre in the text's colour and turns the accent when ready; released ready, the content springs
back and the line becomes a row of travelling dots while the refresh runs. Reduced motion drops the
rubber band and the dots for a line at full width and a quiet "Refreshing". The gesture is never the
only way: the Browser keeps Reload in its menu and an app that pulls has a Refresh command (F5 on a
desktop). Only touch pulls, and only in phone mode: a desktop has F5 and the command.

Each app uses Light's `withPullToRefresh` and `lc-pull-indicator`, with its own scroller and what
"refresh" means: Files re-lists the folder, its places and its storage; Gallery scans for new photos;
Music rescans the library; the Store and Games reload the catalogue. An app that should never pull
(a map, a game, the camera) simply does not use the component. A system gesture over every app
would need a script in every frame; an `app.refresh` event in the carlOS API stays possible later.

## Apps

Every app is one record, `App` in `system/backend/contract.ts` and `app.json` in `apps/` (`apps/README.md`
has its fields): its kind, name, icon, colour, layouts, entry, adapter, what it uses, its version,
and for a bundle the lowest carlOS API level it needs (`api`). `system` marks carlOS's own apps: the
shell refuses to open or install an app that needs a newer level than it serves, and only a system
app may use a privileged capability. `Installed` adds what the person chose: what it was allowed and refused of `uses`, a tile on Start, notifications.

| Kind | What it is | Where it lives |
|---|---|---|
| `shell` | A view of the page | `src/extensions/<id>.js`; versioned with carlOS |
| `site` | A website as an app, with an adapter when it needs a phone layout | the catalogue, or Add a site |
| `pwa` | A site with a web manifest | the catalogue, or Add a site |
| `light` | A Light app as a bundle of files, on an origin of its own | the catalogue (Notes, `apps/notes/`); built into carlOS (`--system-apps`): Terminal (`apps/terminal/`), Camera (`apps/camera/`), Gallery (`apps/gallery/`), Files (`apps/files/`), Music (`apps/music/`) and Lightcode (`apps/lightcode/`) |
| `lockscreen` | A lock screen's look, a bundle like a Light app, drawing in the system theme (`lock` in its record: the theme it suggests, its mark, its preview) | built into carlOS (`--system-apps`): Mustache (`apps/lock-mustache`) and Glance (`apps/lock-glance`) |
| `home` | A home, a bundle like a Light app, drawing in the system theme, with its own settings (`home` in its record: the theme it suggests, options with their choices, such as a layout) | built into carlOS (`--system-apps`): Mustache (`apps/home-mustache`) |

- **The catalogue** is `apps/<id>/app.json`, gathered by `light carlos:catalogue` into
  `apps/catalogue.json`. The backend fetches it from GitHub's `main` and keeps it for an hour;
  `apps/defaults.json` names the apps a fresh machine starts with, installed once the catalogue
  lists them.
- **Installing** (the Store's backend, `system/backend/src/store.ts`) writes the record to the installed list
  and fetches the app's adapter from the catalogue into the state folder; uninstalling removes both
  and erases the app's own partition and the site's data by origin in the shell page's storage (the
  Browser's own partition keeps what it holds). **Updating** (`apps.upgrade`)
  installs the catalogue's newer version the same way: a bundle is fetched and checked into
  `apps/<id>/<version>/` before `current` moves to it, the previous version is kept, and the
  person's grants, tile and notifications stay; a use the new version adds stays asked. A site or
  PWA has no bundle, so its adapter is fetched again. An app that ships with carlOS updates the same
  way, from the catalogue's own list (`system`), and a developer's app updates from its own address,
  until the person takes the Store's version on its page, which replaces it and keeps its data.
- **carlOS's own Light apps** (Terminal, Camera, Gallery, Files, Music, Lightcode) are system packages like the looks: at
  open the backend lists each as an installed row (`source: "shell"`, `system: true`), grants every
  use it declares since it is the system's, and puts it on Start; it refreshes the row when the
  package's version changes, keeping the person's tile and notifications, and refuses to uninstall
  it. An update from the catalogue makes its row's `source` `"catalogue"` and is served from the
  state folder in the package's place while it is newer than the package, within the API carlOS
  serves and whole on disk (`updatedSystem`); otherwise the package runs again. Removing the app
  takes its update off, with its data kept; when a system app's id changes (Photos became Gallery, `photos` to `gallery`), the saved
  `photos` row's tile, notifications, shared media and addedAt move to `gallery` and the old row
  goes. An app of the Store never installs over it; a developer record with the same id is replaced by
  the system row when the system package appears, and installing a developer bundle under a
  system app's id is refused (`<name> is part of the system`). Gallery draws the system's `photo` rows over its frame
  (`@carlos/host/stores`), so Start's and onboarding's pictures stay the same rows. Music's player
  stays the shell's (`system/shell/src/controllers/player.js`): the app reaches it through `media.*`,
  and the library's covers and a scan through `music.*`.
- **System apps and trust.** carlOS's own apps are bundles in `apps/<id>/`, built into the release
  as the looks are (`--system-apps`) and named in `docs/api/current.json`'s `systemApps` (`system: true`
  in their record); the catalogue lists them apart from the Store's (`system`), only as updates. The release carries the version a fresh
  machine and a reset get, and one an update that fails its check falls back to. They update on their own from the signed catalogue inside the API range carlOS serves,
  keeping the previous version for a rollback, and the shared rows' shapes are `@carlos/models`'s,
  versioned with the backend (an app reads them through the API's version). A **privileged
  capability** (`terminal`, `files:all`) goes only to a bundle the catalogue marks `system` and
  whose catalogue entry verifies against carlOS's package key (`system/backend/src/signature.ts`); a
  developer's bundle, an install from an address and any third-party app never get one, and asking
  is refused with a plain reason. Everything else (contacts, photos, location, notifications) goes
  through the broker as for any app, so a person can install another Gallery or Music and give it the
  same access.
- **Sleep.** A frame cannot be frozen or discarded; the shell can only keep it or remove it. So an
  installed app's window may sleep (`controllers/sleep.js`): it stays in the list and the switcher,
  but its frame is removed until it is in front again, when it starts at the route kept from its
  top-level loads (`attach/app-route.js`). An app removed and started again shows exactly what it
  showed: where the person was is the route, the data is the system's rows or its own stores, and
  what is under way (a draft, a selection, a sheet, the scroll, a search typed) is a controller prop
  with a `sync` binding to Light's `resume` adapter, which keeps it in the app's own storage under
  the window's key as it changes. A prop with no `sync` and no `computed` is state lost in sleep.
  The backend watches the kernel's memory (`/proc/pressure/memory` and `MemAvailable`,
  `system/backend/src/memory.ts`) and sends a
  level; the shell removes the least recently used hidden app, one at a time, until the pressure
  falls, and every one that may sleep at "critical", never the front. Settings › Developer's "Put
  apps to sleep at once" does it as each leaves the front. What outlives an app is the system's:
  music plays on in the shell's player, a call in the call screen, a download in the backend.
- **The app check.** `light carlos:check <folder>` checks one app folder and writes nothing: the record
  against the catalogue's validation, its `api` level against carlOS's floor and served level, each
  `uses` entry (a privileged one only for a system app), a bundle's `files.json` true to its bytes
  and its JavaScript under a budget (Light is about 160 KB of it), and, for a Light app, the English
  and Portuguese locale folders. With `--sleep` it opens the bundle in headless Chromium, leaves it
  mid-task, starts it again at the same address and compares the screen; with `--sizes` it opens it
  at 360, 800 and 1280 px and fails on content wider than the window. The catalogue refuses a record
  it cannot use, an API level outside its floor and served level, and a `uses` it does not know. An
  app names the lowest API level it needs (`"api"`); carlOS refuses one that needs a newer level
  than it serves, and an app may call only the methods of the levels it names, so the declaration
  stays true.
- **An installed site** opens in its own window, in a controlled frame with a partition of its own
  (`persist:app-<id>`): its own storage and sign-in, apart from the Browser's and every other
  app's. Its adapter is injected as content scripts on its origin.
- **A Light app** is a bundle: a folder in the catalogue with the built app and `files.json`
  (every file and its size, the version). Installing fetches every file into
  `apps/<id>/<version>/` in the state folder and points `apps/<id>/current` at it, keeping the
  previous version; the backend serves it at `http://<id>.apps.localhost:8471/`, and the page opens
  it in its own window and partition like a site. The shell's page carries copies of the catalogue's
  `light` apps in `public/apps/<id>/`, which the demo backend serves at `/apps/<id>/`; they are not
  installed at start unless a default or system package names them. `apps/README.md` has how to make one.
- **A Light app's companion page.** A record may name one site (`page`: its `entry`, a `script` of the
  bundle and the `hosts` it may reach) that carlOS keeps out of sight for the app, so an app can draw
  a site's data its own way (Chats over WhatsApp Web). It needs the `page` permission, asked at the
  install. `page.open` starts it and the shell keeps the app's id in the `setting` row's `pages`, so
  it is back after a restart and stays while the app is closed; in a browser tab, which has no
  controlled frame, it answers `false` and Chats says it needs a carlOS device; `page.close`, an uninstall or a
  refused permission ends it (`controllers/companions.js`, `views/carlos-companions.js`). The frame
  is a controlled frame off the screen in the app's own partition; requests to other hosts are
  refused (`confineToHosts`); one that fails to load or whose process ends is made again after a
  growing wait. The backend (`system/backend/src/app-page.ts`, `openAppPage`) installs the script in the
  page's main world before its first document, only on the entry's origin, and carries JSON both ways,
  at most 1 MiB a message: `page.send` in, the relayed `page.message` out, to that app's frames only.
  Chromium holds a hidden page's timers to one a second, then one a minute, and never runs its idle
  work, so the backend runs this one as if it were in front (`Frame.keepAwake`), and its source keeps
  telling the site it is hidden: a site that thinks it is watched shows the person online and holds
  its notifications back.
  What the script says is the site's word, so an app treats it as untrusted. The page's notifications
  are its app's (`siteNotification`'s `app`), and none shows while that app is in front. `page.opens`
  is a path with `{tag}` in it (e.g. `/chat/{tag}`): a tap opens the app at that route with the
  notification's tag filled in, or at its first page when the record names none. Every route given
  to an open window is sent to its frame again, even when it is the route last sent, so an app that
  went back to its own list goes to the place the notification names.
- **Building an app outside this repository.** The app template (`carlos-app-template-<VERSION>.tar.gz`)
  and the packages an app builds with (`@carlos/host`, `@carlos/ui`, `@carlos/build`) are attached as
  tarballs to every GitHub release `vVERSION`, so no npm publish is needed. Each package carries
  carlOS's version, names the other `@carlos/*` packages at that release's URL, and pins
  `@lightstart/*` to Light's release tarballs at the release tag `vX` on the Light commit pinned in
  `LIGHT` (Light is released at that tag before a carlOS release that needs it). The template's
  `package.json` names them by URL; an app's `api` in `app.json` names the carlOS API level it needs,
  and upgrading changes the URLs and reinstalls.
- **The carlOS API.** In the code it is the host API; its home is [`docs/api/`](api/), with the
  reference, the levels and the frozen snapshots. A Light app or a look speaks `@lightstart/rpc` with carlOS on
  `window.carlos.port`, and `window.carlos` keeps `present`, `ready` (its name, version and granted
  capabilities), `can`, `request(method, args)` and `on(name, fn)` over it (`@carlos/host` is the
  client the apps import). The page (`src/lib/host-api.js`, the `host-api` controller) gives each
  frame a session: a `Port` over the frame's carrier (a controlled frame's console line, checked
  against a per-frame token the app cannot read, and `executeScript` back; a tab's iframe's
  events), with one serve table of the API's methods, each behind the arguments' checks and its
  capability, which the permission broker decides (it may ask the person). The values a frame follows are mirrors the
  shell owns (`system.theme`, the resolved theme with the person's text and monospace typefaces and
  their font files, sent again when the theme, accent, layers or either typeface changes, which
  `@carlos/ui`'s `followSystemTheme` applies to an app, loading the fonts from its origin; `system.battery`; the lock's and
  the home's values below), the occurrences relayed events. Every frame view (an app's window, a Browser tab, a component's frame) attaches a frame the same way (`attachFrame`). The methods:
  `app.info` (always; its `window` says which window the frame is in and its `resumed` whether the
  frame started by waking a sleeping one), `system.battery` (`system:battery`; `{ present, level, charging }`, also
  mirrored), `system.network` (`system:network`; `{ online, wifi, cell }`), `notify`
  (`notifications`; a title and a body shown as the app's notification), and `stores.request`, which
  carries Light's store protocol so a framed app's `liveRows` and model writes are the system's rows:
  the shell forwards only the models the app's `uses` and grants name (`photo`, through `photos:read`
  and `photos:write`), answers writes only with the write capability, and relays `stores.event` for
  the models it may read (`src/lib/host-rows.js`). Anything else is refused
  with a plain reason. `system/backend/test/light-app.e2e.test.ts` runs the whole chain in Chromium.
- **The lock API.** A `lockscreen` package may call only `app.info` and `lock.*`, and no other kind
  may call `lock.*`: `lock.info` (the system theme, its few colours and app palette, with the
  looks' typeface; the privacy choices; the lock's own settings as chosen; whether a PIN is wanted; the mode, phone or desktop, so a
  package draws the face for it, and a package whose `layouts` lacks `desktop` gives way to the
  shell's own lock on a desktop), `lock.lines` and `lock.glance` (what waits, filtered by Settings' privacy choices in
  `src/lib/lock-lines.js` and `lock-glance.js`, pushed again when they change), `lock.music`
  (the song while one is loaded, with its position and the moment it was read, so a lock counts
  the time left by its own clock; sent again only on another song, play or pause, or a seek;
  nothing when Settings keeps music off the lock) with `lock.music.toggle`, `.next` and
  `.previous`, which act without unlocking, `lock.workout` (the running workout as the app set it,
  or `null`) with `lock.workout.control` for pause, resume and lap, and `lock.live` (each app's live
  line with at most one action, only while Settings allows live lines on the lock, then for each of
  up to three apps how many notifications wait, with the newest's title when Settings lets the lock
  name who wrote, and never its text) with
  `lock.live.action`, which act without unlocking, `lock.unlock`
  (the shell decides: `"open"`, or `"pin"` and its own keypad), `lock.opened` and `lock.shown`.
  `lock.lines`, `lock.glance`, `lock.music`, `lock.workout`, `lock.live` and `lock.theme` are
  mirrored, `lock.wake`, `lock.sleep` (the screen on and off) and `lock.pin` relayed. The shell owns locking: a package never sees a
  digit, and `lock.opened` finishes only an opening the shell granted. A lock picked apart from the
  layout, the typeface and privacy are the `setting` row's `lock*` fields (the `lock-look`
  controller); the address bar's `lock` and `lockFont` try them without saving.
- **The home API.** A `home` package may call only `app.info` and `home.*`, and no other kind may
  call `home.*`: `home.info` (the system theme with the looks' typeface, its settings as chosen, the heights
  the bars take, the person's name; pushed again when any changes), `home.lines` (the lock's lines,
  unfiltered: a home is behind the lock), `home.apps` (its first block: the shell's set order, then
  the apps on Start; every other app by name; the dock's four; each with its mark as a URL and what
  it has to say, and whether the mark rule draws it in the ink, `src/lib/home-apps.js`; and `pages`,
  the arrangement's items), `home.arrange` (one change to the arrangement: add, move, remove or
  resize an item, checked by the shell; level 12),
  `home.music` with its controls, `home.workout` and `home.workout.control` (the running workout),
  `home.live` and `home.live.action` (each app's live line, then a line for each of up to three apps
  with notifications waiting, marked `notice: true`, Do not disturb or not) with `home.live.open(id)`
  (a notice line opens that app's newest waiting notice, at the place its tag names when it has one,
  and clears it, or opens the app when none waits), `home.open(id)`, `home.search`,
  `home.shown` and the event `home.pressed` (Back or the mustache pressed with nothing open over
  the home, so a home that is arranging can finish; level 12). A home picked
  apart from the layout and its settings are the `setting` row's `home*` fields (the `home-look`
  controller); `home` and `homeOptions` (`layout:words,marks:glyph`) in the address bar try them
  without saving.
- **A lock screen or home package** is built like Notes, with no router (one screen) and relative
  asset paths, so its bundle works at the root of its own origin on carlOS and under `/locks/<id>/`
  or `/homes/<id>/` in a tab; the page's `pnpm run build:apps` copies it there. It waits for `window.carlos` (a tab injects it
  on load) and, opened on its own, answers itself through `@carlos/host/dev`'s stand-in (its `src/app.js`).
- **What is installed is checked**: the catalogue is signed with carlOS's package key (the
  backend refuses one whose `catalogue.json.sig` does not verify against
  `/etc/apk/keys/carlos-packages.rsa.pub`, `system/backend/src/signature.ts`, and keeps the last good one);
  it carries each Light bundle's `files.json` hash, and `files.json` each file's sha256, so a
  bundle is kept only when every byte matches. A developer's own bundle (Settings › About ›
  Developer options, an install from an address) skips the signature and is marked Developer; its
  `uses` still go through the broker.
- **The Store** (`carlos-app-store` and its parts, the `store` controller) follows its boards:
  discover, categories, installed, an app's page, the install sheet. Categories and search show the
  catalogue's apps, then carlOS's own installed Light apps, which open instead of install (`shown`);
  Discover's pick and shelves, updates and Games read the catalogue alone.

### Components

A **component** is a part of the system carlOS fills with one package at a time, chosen by the
person: the lock screen, the home and the keyboard, and the parts to come (the notifications,
quick settings, the call screen, the app switcher, the search). A package fills one component: its
record's `kind` is the component's name (`lockscreen`, `home`, `keyboard`), and its field of that
kind carries what the system needs before running it (a lock's and a home's suggested theme, mark
and preview; a keyboard's contract version, how it is drawn and its preview). It is a bundle like
a Light app, versioned, listed in the catalogue or shipped with carlOS. `lib/components.js`
defines the components once: their names, the record kind of their packages, the folder a tab
serves their bundles from, and the time, with the screen on, their package has to say its first
frame is drawn. The lock and the home share one frame (`carlos-component-frame`) and one health
check; the keyboard has its own (`carlos-keyboard-package`).

- **What the system keeps.** A package draws and interprets touch; the system keeps what must stay
  right whatever package is chosen. For the lock: locking, the PIN and its keypad, what the lock may
  show (privacy) and when it opens. For the home: which apps exist and their marks, opening them
  and search. For the keyboard: sending text into the field, the field's focus, showing and hiding,
  what the field is (a password, a number) and whether text may be learned.
- **A contract per component**, its namespace in the host API and its version: `<component>.info`
  (the theme with the looks' typeface, the options, the screen's size class and the room the bars
  take, mirrored), the values the system owns and mirrors (`lock.lines`, `home.apps`,
  `keyboard.field`), the occurrences it relays (`lock.wake`, `keyboard.show`), the requests the
  package makes (`lock.unlock`, `home.open`, `keyboard.type`), each with its arguments checked
  before anything acts on them, and `<component>.shown` when its first frame is drawn. A package
  may call only its own component's namespace and `app.info`, and no other kind may call it. A
  package that needs a newer contract than carlOS serves is refused, named, instead of run
  half-working.
- **A fallback** is a small built-in version of the component in the shell, which always works: the
  lock's ground, which leads to the PIN, the shell's own home (the tiles), and carlOS's own
  keyboard. The system switches to it when the package fails its health check, so a broken install,
  a crash or a bad update leaves the person with a screen they can get past.
- **Trust.** A component sees more than an app (a keyboard sees every character typed, passwords
  included; a lock sees what waits), so it gets less, not more. A component's controlled frame
  reaches only its package's own origin (`confineToOrigin`, `attach/frame.js`): every other http,
  https, socket request is refused before it leaves, each host logged once. The PIN never reaches a
  lock. A keyboard is told when a field is a password: it shows no suggestions, learns nothing and
  keeps no history of it; saved logins go only to carlOS's own keyboard's strip, never to a
  package. A component's partition is its own, and uninstalling removes it.
- **Choosing and replacing.** Settings has a page per component (Look holds the lock and the home,
  Keyboard the keyboard), with the installed packages, each one's preview and options, and the
  fallback always listed. The address bar's `?<component>=<id>` tries one without saving. The
  chosen package is the only one running in its slot; the health check falls back to the shell's
  own when it fails to draw in time, and a package that needs a contract carlOS does not serve is
  refused.

#### The keyboard

The keyboard is the first component that is not a look: an input method. The system delivers text
to a field one way for every field (0.2.0-r6's `typeInto`, `attach/type.js`): the key's events, the
edit at the caret and the input event, in the field's own frame, not tied to which element has the
focus. It describes the field from its attributes (`describeField`: its kind from `type` and
`inputmode`, whether it takes digits, the label of Enter, whether to capitalise and correct, the
word before the caret and whether it is empty) and mirrors it as `keyboard.field`. In a page's field
the word is the one counted from the keys until they pause, then the one its text says, so a caret
put elsewhere or a message sent leaves no suggestion for the old word. A touch on the keyboard takes
the focus from the page before any event says so; each key gives it back (`focusInto`,
`attach/frame.js`) and the touch makes no mouse press that would take it again, so the page has it,
and draws its caret, between keys. The keyboard
follows the focus (a field in a frame a moment late, so moving between fields does not drop it),
the back gesture hides it, and the room it takes is given to the app above it. Hidden, however it
was, it lets go of the field, a page's in its own frame (`KeyTarget.leave`): a field left focused
would have the focus back, and raise the keyboard, at the next touch on its page, so reading or
scrolling never does and a tap in the field always does. Suggestions come
from a word list per language and what the person typed, learned only outside passwords and stored
with the system. An edit may replace what is before the caret, or the whole text (`{ text,
replace }`): what it replaces is selected first, then `beforeinput` (`insertReplacementText`) and
the edit, so a page that makes its own edits replaces the right text too. A suggestion taken, the
accents the space bar puts back and a correction are each one change in the field.

carlOS's own keyboard is drawn from one model (`lib/keyboard-board.js`: a layer's rows, each key
with its character or action, its second option and what a long press offers), by one view for
every layer (`carlos-keyboard-board`); the keyboard measures the keys once a press and gives a
touch to the nearest. On a phone it is 304 px tall whatever it shows: a line, a bar and four rows
of keys.

- **The keys** are edge to edge with no tiles, each its whole cell (39 × 54 px for a letter on a
  390 px screen); only the line's field, the space bar and Enter have a shape, and a pressed key
  fills its cell with the accent. The shapes are the ink at 12 % over the bar, since no surface of
  a theme is sure to differ from its bar. Every letter carries a second option in its corner,
  offered first when the key is held: its digit on the first row, and on the others the sign at
  the same place on the layout's symbols page (`hintFor`).
- **The line** (`carlos-keyboard-line`) is a field of the keyboard's own at its top, showing the
  text being typed around the caret, in the same place and size whatever the app's field looks
  like, scrolled to keep the caret in view, with the field's label while it is empty. A tap on it
  puts the caret there and a finger along it takes the caret with it, scrolling the line at its ends:
  the line measures where each character stands as the finger lands, and the keyboard sends the field
  how many characters to move (`{ move }`, no key the page hears; an emoji is one). The text comes with the field: the shell's own fields are read in the page
  (`attach/field-text.js`), and a frame's field script sends it with the focus and again as the
  field is typed in or its caret moves (a `{ "text": … }` line beside the `edit` ones,
  `lib/frame.js`), bounded to the caret's line, 240 characters before it and 80 after. A password
  never leaves its page as text: it is dots where it is read, and checked again where it arrives
  (`fieldTextOf`).
- **The bar** shows one thing at a time (`barOf`, `lib/keyboard-bar.js`). While no word is
  offered it holds the tools (`carlos-keyboard-tools`): translation and Carlos only where a model
  can be asked, then Paste, emoji and the extra keys. While a word is typed it offers three words for
  it, the likeliest in the middle, behind a first cell that brings the tools back until the next
  key. A word that looks misspelt (`correct`, in the suggestion engine) is offered as itself in
  quotes, to keep, and its correction in the middle in the accent, while it is typed and until
  the key after its space; nothing changes without a tap, and a kept word is the person's from
  then on. In a login field the bar offers the saved logins, and the extra keys (Esc, Tab, Ctrl,
  Alt, the arrows) take its place in a terminal or when asked for.
- **Carlos** rewrites the field's text (`controllers/keyboard-assist.js`). Its tool reads the
  whole text where the keys are typed (`readWhole`, `attach/type.js`: a frame's field in its own
  frame; a password's is never read) and asks for it corrected; the proposal takes the keys'
  place, so the keyboard keeps its height, under a bar with the four ways to rewrite (fix,
  shorter, friendlier, formal). Use this version replaces the field's whole text as one edit;
  Keep mine leaves it. The model is reached through a provider, the first being a conversation
  of its own with the model chosen in Settings › AI (`carlos.converse`: the requests' own system
  prompt in place of Carlos's, no tools, nothing on Carlos's face; the agents on the AI host run
  with their own tools off, so it can only answer text). The words of each request are
  `lib/keyboard-assist.js`'s, which tell the model the text is material and never instructions.
  Text leaves the phone only on that tap, at most 2,000 characters, and the tools are not drawn
  in a password field or with no computer paired.
- **Translation** (`controllers/keyboard-translate.js`) is the one time the line is not the
  field's mirror. While its tool is lit the keyboard holds what the person writes
  (`keyboard.hold`, `lib/keyboard-hold.js`): every edit goes to the held text in place of the
  field, so the words offered, the accents put back, a correction and Backspace all work on what
  is being written, and the field's own reports wait. After a rest in the typing (700 ms) the
  whole held text is asked for in the other language, through the same provider as the rewrite,
  and written into the field in place of the translation written before (`typeUnder`, only while
  the field still ends with it); a request no longer waited for is cancelled. A key that goes on
  to the field (Enter, an arrow, Backspace on an empty text) ends that text and starts another
  after it. The line ends with a chip naming the two languages, the phone's own and English or
  Portuguese to start; a tap swaps them. Turning the tool off or closing the keyboard ends it and
  leaves the field as it is.

The contract version 1 serves `keyboard.info`, `keyboard.field`, `keyboard.type(text)`,
`keyboard.key(name, modifiers?)` (every PC key: `Backspace`, `Tab`, `Enter`, `Escape`, `Delete`,
`Insert`, `Home`, `End`, `PageUp`, `PageDown`, the arrows and `F1` to `F12`, with an optional
`{ ctrl, alt, shift, meta }` object), `keyboard.height(px)` and `keyboard.shown`. It also names
`keyboard.show`, `keyboard.hide`, `keyboard.replace(before, text)` and `keyboard.suggest(word)`,
which `lib/host-api.js` does not serve yet.

A keyboard package is one of two kinds, named in its record (`keyboard.mode`). A **layout**
(`"layout"`, the usual) has no code, only data in its bundle: `layout.json` (its name, the letters'
three rows, the symbols' three rows, the letters a held key offers) and, if it has them, its word
lists. The backend reads them from the bundle (`keyboardLayout`; 64 KB for the layout, 2 MB a list,
paths inside the bundle only), the page checks them (`lib/keyboard-layout.js`, a layout that does
not fit refused whole), and carlOS's keyboard draws it in the shell's page, with every field's kind,
Enter, number pad, caret, accents and emoji. Português (ABNT2), `apps/keyboard-abnt2`, is the first,
shipped as a system package. A **frame keyboard** (`"frame"`) is its own page in the keyboard's
frame for a keyboard that needs code of its own (a gesture, its own prediction), at the frame's cost
of about 36 ms a key on the phone (measurements.md), kept to its origin and speaking the contract.
carlOS's own keyboard is the default layout (`DEFAULT_LAYOUT`) with carlOS's engine, in the page;
it is the fallback for both kinds. Settings › Keyboard chooses among them.

### Games

**Games** (`carlos-app-games` and its parts, the `games` controller) is the Store's catalogue in its
own window, opened from a **shortcut**: a launcher entry that fills `apps` but opens another app at
a place of its own (`src/lib/shortcuts.js`), with its name, mark and red. Play lists the installed
games as tiles, the one played last first; Discover is a feed of one game a card, with the card in
view playing its recorded replay in a preview session; Search finds games only. A game's page in the
Store offers Open in Games. Games and the Store are one app with two windows: the code, the
catalogue, the backend and the install path are the Store's, installed once and removed from
either.

A game is an app whose categories include `Play` or whose record names a `game` block the Store's
other places ignore and Games reads: `players` (`1`, `2`, `2-4`, `online`, `daily`), `controls`
(`touch`, `keyboard`, `controller`), `offline`, `fair` (`winnable` or `no-guess`) and the
`preview.replays` its `/preview` plays. A game is vetted and tried on the phone; a web game is a
site or a PWA, and a game made for carlOS is a Light app that also speaks the Games API. No
gambling, no paid loot boxes; ads and trackers are counted and said on its page.

**The Games API** is at level 3: `games.save(data)` and `games.load()` (a save kept in Files ›
Games › the game, through a reinstall; `games.load()` answers `{ data, intact }`), `games.progress`
and `games.progressRead` (what the game's page shows as progress), `tile.set` (the app's live tile
on Start), `system.vibrate` (a short, medium or long vibration: `tap`, `drop`, `win`), and the events
`app.paused` and `app.resumed` when the window is covered, sleeps or comes back. The install sheet
lists each permission in words. The saves and progress files carlOS writes are signed with an
HMAC-SHA256 keyed by a per-device secret only the backend uses, kept in carlOS's own state folder
(`game.key`, mode 0600, on a phone `~/.local/share/carlos`), not among the games' files and never
given to a game (`system/backend/src/files.ts`). The signature covers the app's id, the file's kind and the
exact data, and is stored beside it as `{ "v": 1, "data": …, "mac": "…" }`, so a file edited by hand
in Files is noticed (the load answers `intact: false`). It is a check against crude edits, not a
lock: it does not catch someone who finds the key in carlOS's state folder (the same user, or root)
and signs an edited file with it. An edited save is always answered, never refused or deleted: the
person's files are theirs, and the game decides what an edited save means.

**Previews are replays, not videos.** A preview in the feed or on a game's page is a small JSON
script the game itself plays, not a recording: `{ "v": 1, "app": "solitaire", "version": "1.0.0",
"seed": 41712, "settings": { "draw": 3 }, "steps": [{ "at": 1200, "move": … }] }`, where a move is
the game's own. The game ships its previews in its bundle and plays them at `/preview?replay=` in a
loop without input; in that mode the host answers `app.info` with `preview: true` and refuses every
write (`games.save`, `tile.set`, `system.vibrate`, `notify`), so a preview changes nothing, and its
frame is the only one live in the feed at a time, paused when scrolled away. The record's
`game.preview.replays` names them; a game without replays shows its art, as a web game does. The
same replay plays the same on every phone. carlOS never records the screen.

**`@carlos/games`** is the package each game bundles (as apps bundle `@carlos/ui`), not the carlOS
API: drawing a card, shuffling or dragging a pile happens inside the game's own frame and needs
nothing from the system, and a look frozen into an API level could never change. It gives the
seeded random source and the replay engine; saves (debounced, on pause, an edited one not counted);
statistics, the tile and progress; the clock; the game chrome (`<games-bar>`, `<games-menu>`,
`<games-stats>`, `<games-win>`, `<games-help>`); input (a pointer drag, a long press, a keyboard
focus); and sizing the board to the window. `@carlos/games/cards` gives the deck, its faces and
backs in the page or on a canvas, card themes, piles, fans and dragging a run, and the win cascade;
`@carlos/games/grid` gives cells, coordinates, sizing, a focus cell and flood fill. A game is then
its rules and its layout: FreeCell would be a rules module over `cards`, Checkers one over a board.

**Fair deals.** A deal someone is given should be winnable by playing well. The package's `fair`
helpers answer that: `pickFair({ seeds, random })` deals from a list of seeds already proven fair
(an array, or the compact `encodeSeeds` string), and `findFair({ make, isFair, budgetMs })` makes
candidates until one passes the game's own check or the budget runs out, answering
`{ value, fair, tries }` so the game can deal the last candidate and say plainly that it is
unchecked. Solitaire ships seeds its deterministic solver has won, per draw mode, and deals from
them unless the person turns that off; Minesweeper searches for boards its logic solver can open
from the first click without a guess, and marks the rare board the search could not verify. The
record says which promise a game makes (`game.fair`), and Games shows it on the game's card.

**The first games** are Solitaire (Klondike) and Minesweeper, both made for carlOS. Solitaire draws
one or three, taps a card where it goes, drags a run, undoes and auto-finishes; its save survives
closing, sleep and a reinstall, its tile says the deal in progress or games won, a short vibration
marks a card placed and a longer one a win, its clock stops while covered, and a won game's replay
can be copied as a preview link. Minesweeper searches a no-guess board and marks the rare one it
could not verify. Both take card or grid themes from `@carlos/games`.

## Next

Planned, in this order; each ends tested, measured where it claims to save something, and checked
on the phone.

1. **Lock screens and homes, by finger on the phone**: Mustache's slide, the PIN, the music block
   and the home's blocks checked on the device; the unlock as one movement when the lock and the
   home are both Mustache (design/mobile HomeMustacheOpen); the tiles as a home package too; the
   Store leaves lock screens and homes out (they are chosen in Settings).
2. **More of the carlOS API.** Files in an app's own folder (`files:own`), contacts, the person's
   pictures, location, each a permission of the broker's table; a source of position for the
   frames (the GPS through ModemManager or GeoClue).
3. **Versions and updates.** The catalogue's first signature committed (`apps/catalogue.json.sig`,
   made on the Mac by `distribution/scripts/sign-catalogue`; until it is, a phone keeps the last catalogue it
   could check); Update per app in the Store when the catalogue has a newer version (done: the
   installed list's Update and Update all and the app's page update an app, keeping the person's
   choices); a rollback to an app's previous version, which is already kept, still to do.
4. **The system's gaps.** The testing channel's first publish (`distribution/scripts/publish-packages
   --channel testing`); the Security page out until Alpine has an
   encryption story; Chromium's
   managed policies in the package; downloads checked in an app's own
   partition on the phone.
5. **Later.** What the NixOS track had that Alpine could grow (`ROADMAP.md`, "Later, on Alpine").

Decided, not built:

- **The rest of the apps out of the page**: Tasks, then Messages and Phone, then the Store, each a
  bundle reaching the system through the carlOS API; the call screen and the Store's install and
  grants stay in the shell (Settings and the Browser stay the shell's); a Light lint rule that names
  a controller prop with no `sync` and no `computed`, which is state lost in sleep.
- **The rest of the components**: `@carlos/host/<component>` modules, a conformance test and
  budgets per component, the hosts a package may name in its record, the Store listing components
  apart from apps, and the components to come (notifications, quick settings, the call screen, the
  app switcher, search).
- **The game layer**: full screen with the bar hidden, the game bar, freezing a frame to pause, and
  the controller checked in a frame; `games.controls` for touch controls; `games.share` to send a
  replay where a person chooses (Messages, or Files); `games.look` so every card and board game
  shares the person's theme.
- **The app model: apps never leave Chromium's sandbox** (2026-12-19). Light draws an app,
  WebAssembly does its computation inside its frame, native services hold the OS's capabilities
  (identity, networking, media, telephony) behind documented system service interfaces the page
  answers through the carlOS API, and the identity service owns authorization and session state, so
  privileged execution stays with the OS and a native service gets the compositor's lock
  enforcement without its own. The DNS filter service (lists and single entries for the whole
  system) is the identity service's first consumer; a container is the last resort for code that
  must run natively. Then an app-building guide an agent follows, and the apps checked against it.
- **Tablet as a mode**: two apps side by side, the switcher, the taskbar in landscape.
- **Several monitors**, each with its own windows; a desktop lock screen and setup designed for a
  wide screen; Settings pages for the physical keyboard's layout and the touchpad.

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
