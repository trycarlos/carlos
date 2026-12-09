# carlOS's apps out of the shell: what the shell is, what an app is

**Status: proposal, for review (2026-12-08).** Nothing here is built. It is the plan for taking
carlOS's own apps out of the shell's page and running each as an app of its own, through the same
API every other app uses; [`docs/components.md`](components.md) is its sibling for the parts a
person replaces (the lock, the home, the keyboard).

## Contents

- [What exists](#what-exists)
- [What it costs and what it gains](#what-it-costs-and-what-it-gains)
- [Four layers](#four-layers)
- [Each app's verdict](#each-apps-verdict)
- [The carlOS API](#the-carlos-api)
- [Trust: system apps](#trust-system-apps)
- [Memory: apps that sleep](#memory-apps-that-sleep)
- [Versions and updates](#versions-and-updates)
- [The app check](#the-app-check)
- [What apps add to the shell](#what-apps-add-to-the-shell)
- [The order of the work](#the-order-of-the-work)
- [Still to measure](#still-to-measure)
- [Open questions](#open-questions)

## What exists

carlOS runs two kinds of app in two different ways.

- **carlOS's own eleven** (Browser, Camera, Files, Messages, Music, Phone, Photos, Settings, Store,
  Tasks, Terminal) are `kind: "shell"`: views of the shell's page, each registered by
  `src/extensions/<id>.js` and drawn as `carlos-app-<id>` (`views/carlos-windows.js`). They are
  21,466 of the page's 44,339 lines (views, controllers, libraries, styles and strings), against
  16,318 for the shell itself and 6,555 shared. Every one is imported statically
  (`.light/app.js`), so all of them are in the page's one 1.03 MB script, loaded at boot and kept
  until the session ends. They reach the backend directly (`lib/backend`, `act(...)`, live rows of
  `@carlos/models`), with no permission between them and the system.
- **Every other app** (Notes, the sites, the lock screens, the home, the keyboard packages) is a
  bundle or a site on an origin of its own, in a controlled frame with a partition of its own,
  speaking the carlOS API (`@carlos/host` over `@lightstart/rpc`) with the permission broker
  deciding each call. A bundle carries its version in `files.json`, is checked against the signed
  catalogue, and keeps its previous version.

So carlOS's own apps use none of what it asks of everyone else, a fault in one of them is a fault
in the shell, they update only with the whole `carlos` package, and the carlOS API is exercised only
by the apps carlOS did not write.

## What it costs and what it gains

From Chromium's documentation and the phone (`measurements.md`, "An app in the page against a frame
of its own": the Redmi Note 9 Pro Max, a Light bundle standing in for a framed app):

| | An app in the page (today) | An app in its own frame |
|---|---|---|
| Memory while open | a share of the page: seven apps opened took its renderer from 87 to 96 MiB and its heap from 10.2 to 11.4 MB | about 26 MiB of PSS, 54 MiB of the memory available, for the lightest bundle; more for what its screens hold |
| Memory once closed | none given back: its code, controllers and signals live on | all of it: the renderer was gone within 1.5 s of its frame's removal |
| Opening | 131 to 232 ms the first time, 78 to 130 ms again | 421 to 497 ms to the bundle's load, every time it starts |
| A touch | the page's own (24 ms from the lift to the text, the keyboard's figure) | about 36 ms more on the phone (the keyboard package's measurement); felt in typing, not in an app's taps |
| On disk | in the page's script | its bundle, about 180 to 193 KB each with Light inside (Notes 193 KB, each look 182 to 184 KB) |
| A fault | can break the shell | stays in its frame |
| A version | the `carlos` package's | its own, updated by the Store and rolled back to the kept one |

The price is a third of a second on an app's start and a few tens of MiB while it is open, on a
phone with 4.3 GB available after boot.

Three findings shape the rest:

- **Controlled frames are the shell's alone.** Only an Isolated Web App may create a
  `<controlledframe>`, and an app on `<id>.apps.localhost` is not one; an IWA cannot embed
  another IWA either (the WICG explainer). A Browser in a frame could not hold its tabs.
- **A controlled frame has no freeze or discard of its own**: no `terminate()`, no lifecycle call.
  A hidden frame is only throttled (no animation frames, timers slowed); on the phone, hiding four
  gave back 15 MiB, removing five gave back all of theirs. The policy below rests on that.
- **No framework is shared between apps.** Each partition has its own HTTP cache and code cache, so
  one copy of Light served to all of them saves nothing; each bundle carries its own.

## Four layers

1. **The system's services** (`shell/src/`): the devices and the person's data. The `device` store
   already holds tasks, contacts, calls, messages, the photos' and the music's index; it stays the
   one owner of them, so the lock, the home, search and any app read the same rows.
2. **The shell** (the page): what must always be there and always be right. The lock and the PIN,
   the status bar and the navigation bar, quick settings, the notifications, the keyboard's host,
   windows and the switcher, the prompts (permission, password, PIN), the call screen, the power
   card and the volume HUD, onboarding, search, boot and safe mode; the frame host and the host
   API's broker; the player (the one `<audio>`, `attach/audio.js`, which plays on with Music
   closed); and the Browser, the only app whose work is holding frames.
3. **Components** ([`docs/components.md`](components.md)): parts of the shell a person replaces
   with a package, drawn in a frame or in the page as that document decides.
4. **Apps**: everything a person opens from Start, each its own bundle, frame, partition and
   version, reaching the system only through the carlOS API.

## Each app's verdict

From the inventory of each app's files, imports and backend calls; "split" means the app moves and
a named part stays.

| App | Lines | Verdict | What stays in the shell | What it needs of the API |
|---|---:|---|---|---|
| Terminal | 673 | **move first** | nothing (it imports only the backend) | `terminal.*` (privileged) |
| Camera | 548 | **move** | nothing | `camera.*`, `apps.open("photos", …)` |
| Photos | 1,151 | **move** | the `photo` rows Start and onboarding read | `photos.*` and its rows, `apps.share` |
| Files | 1,953 | **move** | the desktop's icons, which read its controller today | `files.*` (all of the home: privileged) |
| Messages | 1,064 | **move**, after Phone stops importing it | the notification of a new message | `messages.*`, contact rows |
| Music | 1,321 | **split** | the player, its queue and what the lock, the home and the tiles show (`lock.music`, `home.music`) | `media.*` (the player), track and album rows |
| Tasks | 1,985 | **split** | the lines and glance of the lock, the home and the Today tile | task, project and duty rows, `tasks.toggle` |
| Phone | 1,828 | **split** | the call screen and its helpers (`views/carlos-call.js`, `lib/phone.js`'s display) | `calls.*` (privileged), contact rows |
| Store | 2,140 | **split, late** | installing, removing and the grants (a shell prompt, as the permission prompt is); the installed list search and the broker read | `store.*` (privileged) |
| Settings | 5,382 | **stays** | all of it | — |
| Browser | 3,421 | **stays** | all of it: it is the frame engine | — |

Settings stays because it is the control surface over nearly every shell service (device, network,
display, look, security, updates, passwords, permissions); moving it would mean an API over the
whole shell before anything else moves. The Browser stays because of the frames. Both decided
with the person on 2026-12-08.

What leaves the page if every "move" and "split" lands: roughly 11,000 lines, a quarter of the
page, with their share of the 1.03 MB script and the 5 MB heap.

## The carlOS API

The carlOS API grows from what the looks and Notes use into the API carlOS's own apps are written
against, nothing private beside it.

- **One version for the whole API.** `app.json` names the range it speaks (`"api": "^2"`), as a
  keyboard package names its contract's version today; carlOS refuses an app outside the range and
  keeps its previous version. Today's methods are version 1; the namespaces below are version 2.
  A method is added in a minor version and never changed in place.
- **Namespaces following the services**, each method behind a capability of the broker's table:
  `apps.*` (open an app, with what to open: `apps.open("photos", { photo })`; share to one),
  `files.*`, `photos.*`, `camera.*`, `media.*` (the player: play a queue, pause, seek, follow what
  plays), `contacts.*`, `messages.*`, `calls.*`, `tasks.*`, `terminal.*`, `store.*`; the existing
  `system.*`, `notify`, `lock.*`, `home.*`, `keyboard.*` as they are.
- **The person's data as live rows.** Light's stores already reach a page over any rpc `Port`
  (`WorkerStores` takes a `Port`; `@lightstart/rpc` is transport-agnostic), and the shell already
  holds one per frame. An app is given rows of the models its capabilities name
  (`contacts:read`, `tasks:write`), served by the shell from the backend's stores and filtered
  there; the app keeps its views on them as it does in the page today. Nothing does this across a
  frame yet; it is the machinery's largest piece.
- **Its own data in its own partition**, as Notes does: what only the app needs never touches the
  system's stores.
- **The same API in a tab**, through `@carlos/host/dev`'s stand-in, so an app is built and tested
  in a browser as Notes and the looks are.

## Trust: system apps

Some of what carlOS's apps do no other app should: a shell on the machine (Terminal), every file
in the home (Files), calls and texts (Phone, Messages), installing apps (Store).

- These are **privileged capabilities**, granted only to a bundle the catalogue marks `system` and
  whose catalogue entry verifies against carlOS's package key (`shell/src/signature.ts`); a
  developer's bundle, an install from an address, and any third-party app never get one, and
  asking is refused with a plain reason.
- Everything else (contacts, photos, location, notifications) goes through the broker as for any
  app, so a person can install another Photos or Music and give it the same access.

## Memory: apps that sleep

A frame cannot be frozen or discarded; the shell can only keep it or remove it. So the rule is on
the app: **an app removed and started again shows exactly what it showed**, and then the shell may
put any app behind the one in front to sleep whenever it needs the memory, with no count of apps
to keep and nothing a person notices but a moment's start.

**Every piece of an app's state has a home, and Light has each one already:**

| The state | Its home in Light | Survives sleep |
|---|---|---|
| Where the person is (the screen, the item open, a tab of the app) | the route: the router's path and query | yes: the shell keeps each window's address and starts the frame at it |
| The data (a task, a contact, a note) | models: the system's rows over the carlOS API, or the app's own stores in its partition | yes |
| What is under way and not saved (a draft, a selection, an open sheet, the scroll, a search typed) | a controller prop with a `sync` binding to `resume` (below) | yes |
| What follows from the rest (a filtered list, a count) | `computed` | rebuilt |
| What the controller holds for itself (a timer, a resource, a socket) | a member, made in `connected()` and given back with `$own` | rebuilt |

- **`resume`, one new sync adapter.** Light's `"session"` adapter will not do: sessionStorage
  belongs to the frame, and a new frame starts with an empty one. `resume` keeps a prop in the
  app's own storage under the window's key (the carlOS API gives it with `app.info`), written as it
  changes, so even a frame the kernel kills without warning comes back as it was; a window the
  person closes takes its keys with it. It is Light's, so any Light app sleeps the same way.
- **A rule that holds it**: a prop with no `sync` and no `computed` is state lost in sleep. A Light
  lint rule names each one, to be bound or marked passing on purpose (a hover, a press).
- **A test that proves it**: Settings › Developer options gets "Put apps to sleep at once"
  (Android's "Don't keep activities"): every app the person leaves is removed at once. Each app's
  end-to-end test leaves it mid-task (a draft typed, a sheet open, a list scrolled), comes back,
  and expects the same screen.

**When the shell puts apps to sleep: on pressure, not on a count.**

- While memory is plentiful, every opened app is kept, hidden and so throttled (no animation
  frames, slowed timers).
- The backend watches the kernel's memory pressure (`/proc/pressure/memory` and `MemAvailable`)
  and tells the shell when it passes a threshold. The shell then removes the least recently used
  hidden app, one at a time, until the pressure falls. The process goes with the frame.
- The threshold is set well before the kernel's out-of-memory killer, which would pick a process
  itself: perhaps an app in front, perhaps the shell's own page.
- On this phone it will seldom come: with 4.3 GB available after boot and about 54 MiB taken by a
  light app, some seventy fit. Sleeping well matters as much for the rest: a heavy site, a phone
  with 3 GB, an app whose renderer crashed, and an app the Store updates, which restarts on its new
  version where the person left it.
- **What outlives an app is the system's**: music plays on in the shell's player, a call goes on
  in the call screen, a download goes on in the backend.

## Versions and updates

- **Built in, and in the catalogue.** carlOS's apps are bundles in `apps/<id>/`, built into the
  release as the looks are (`--system-apps`), and listed in the catalogue with `system: true`.
- **Updated on their own.** The Store's Update per app (ARCHITECTURE.md "Next", item 3) covers
  them: a newer version in the signed catalogue, inside the API range the installed carlOS serves,
  replaces the built-in one; the previous version is kept for a rollback, as for Notes.
- **The release carries a floor**: the version built into the `carlos` package is the one a fresh
  machine and a reset get, and the one an update that fails its check falls back to.
- **Data moves with the system**: the shared rows' shapes are `@carlos/models`'s, versioned with
  the backend; an app reads them through the API's version, so a model change is an API change.

## The app check

Google Play holds its apps to rules a machine checks: a target API level no older than a year, a
pre-launch report that starts each app on real devices and crawls it, vitals for starts, crashes
and memory, a declaration of the data it uses. carlOS's apps get the same, its own apps first,
with one check run in three places: by the developer (`apps/check <folder>`), by the catalogue's
build (`apps/catalogue.py` refuses an app that fails), and shown in the Store on the app's page.

- **API level.** An app names the lowest level of the carlOS API it needs (`"api": 1`); carlOS
  refuses one that needs a newer level than it serves, and the app may call only the methods of
  the levels it names (a method from a newer level is refused with the level to name), so the
  declaration stays true. The catalogue refuses a level below its floor, raised a release's
  notice after a level is replaced: Play's target-level rule.
- **What it uses.** Every capability is declared in `uses`, from the known list, and a privileged
  one only by a system app; the check lists the hosts it reaches, which a component must declare
  (`confineToOrigin`).
- **The bundle**: `files.json` true to its bytes, a version newer than the published one, its size
  under a budget (Light is about 160 KB of it).
- **Sleep, the pre-launch report**: the app opened in headless Chromium through the carlOS API's
  stand-in, each route visited, left mid-task, removed, started again at its address, and its
  screen compared; errors in the console fail it.
- **Vitals**: its start and its memory against budgets from the phone's numbers above, measured
  on the phone for carlOS's own apps.
- **The rest of the bar**: both layouts it claims drawn without overflow, its strings in English
  and Portuguese, its icon in the mark rule.

## What apps add to the shell

Inside the page, an extension adds to a slot with live objects (`defineExtension`, `slots.js`):
that stays how the shell is organised inside, and cannot cross a frame. An app in a frame adds to
the shell by declaring it in `app.json`, the shell drawing it:

- what it opens (file types, addresses: `tel:`, `sms:`), so `apps.open` and the Files' "open with"
  find it;
- what it shares to and accepts;
- lines for the lock and the home (a task due, a message waiting), as `lock.lines` already gathers
  them;
- later, a quick settings tile, a search provider, a page of its own in Settings (Settings › Apps ›
  its options).

## The order of the work

Each step ends with no change a person sees, tested, measured on the phone, and committed alone.

1. **This document, agreed** (the first numbers are in; [Still to measure](#still-to-measure) has
   the rest).
2. **The machinery, once**: the API's version and an app's range; privileged capabilities and the
   `system` mark; `apps.open` with what to open; sleep (Light's `resume` adapter and lint rule, the
   address kept per window, the pressure watch, "Put apps to sleep at once"), with Notes made to
   sleep first; live rows over a frame's port. Each with its test, as
   `shell/test/light-app.e2e.test.ts` runs Notes today.
3. **Terminal**, the pilot: no other part of the shell touches it, and it tries the privileged tier.
   *Done, 2026-12-08: the in-page Terminal is gone; the system Light app `apps/terminal/` opens in
   its own window, granted `terminal`.*
4. **Camera and Photos** together: the first two apps that open each other (`apps.open`).
   *Done, 2026-12-08: the in-page Camera and Photos are gone; the system Light apps
   `apps/camera/` and `apps/photos/` open in their own windows, Photos on the system's `photo`
   rows, and everything that opened them goes through `apps.open`.*
5. **Files**: privileged access to the home, "open with".
   *Done, 2026-12-08: the in-page Files is gone; the system Light app `apps/files/` reaches the
   home through `files.*` behind the privileged `files:all`, each folder a route, and the desktop's
   icons, the Browser's downloads and Start open it through `apps.open`.*
6. **Music**: `media.*` over the shell's player; the library and Now playing move.
   *Done, 2026-12-09: the in-page Music is gone; the system Light app `apps/music/` is its library
   and Now playing, the player stays the shell's, and everything that opened Music goes through
   `apps.open`, at `/now` where it opened Now playing.*
7. **Tasks, then Messages and Phone**: the rows the lock and the home share; the call screen stays.
8. **The Store**, its install and grants a shell prompt.

Settings and the Browser stay the shell's.

## Still to measure

Measured on 2026-12-08 (the table above): an app's opening in the page and a bundle's in a frame,
the memory of one to five framed bundles, what hiding and removing them gives back. Still to
measure, on the phone:

- each real app once it moves, against its in-page numbers above (its open, its memory with its
  screens full);
- how many apps open before the memory runs short, where the pressure stands then, and where the
  kernel's out-of-memory killer would act: the threshold for sleep;
- the time from a sleeping app's tap to its screen as it was;
- the page's heap and script with the app views in it, to compare after each move.

## Open questions

- **Settings pages from apps**: Settings stays the shell's; does an app add a page of its own
  options there (Settings › Apps), or keep them inside itself?
- **The threshold** for sleep, and whether the desktop, with more memory, ever needs it.
- **One partition for all of carlOS's apps** would let them share a cached copy of Light; it would
  also let them read each other's storage. Proposed: no.
