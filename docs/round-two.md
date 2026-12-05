# Round two: the plan

This plan turns [the audit](audit/README.md) into work: one approach from the backend to the apps, on Light's own pieces. It runs in five streams:
- **L, Light:** what Light needs first;
- **A, the data foundation;**
- **B, the data:** collection by collection, then the device;
- **C, the UI:** `@carlos/ui`;
- **D, the apps and the host.**

E closes the round.

## Status (2026-12-05)

- **Done:** L1 to L3; A1 to A5; B1 to B9; C1 to C5; D1 to D4; E's rules and docs. Light grew through #369 to #374 on the way (the IndexedDB `appStore`, component variables, `ariaLabel` on the fields, `withPointerDrag`'s several pointers, `withSwipeThreshold`'s `ignore` and `withKeyTap`, a mirror's follower listening before its hello).
- **Open:**
  - L4: the internal error ("union … fewer than 2 arms") is fixed in scriptc 0.5.0, so it was not reported; the -O2 crash in a model write, which keeps the phone's backend at -O0, is vercel-labs/scriptc#4887;
  - A6's baseline and the hand installs after A, B7, B8 and C3 were put off at Alan's word until the round is done; E's install and memory comparison take their place;
  - C6: the boards are static pages built by `kit.mjs`, which also draws the shell's frame (windows, taskbar, bars), so rendering `@carlos/ui` there is a change to how the boards are built, not a swap.
- **Kept on purpose:** `ServiceHost` (with `host/service.ts`) stays as the backend's validation and composition of the services behind the one serve table (B8 removed its transport, not its checks), and `host/json-file.ts` reads and writes the backend's own files that are no collection (security, devices, the session) and the old files the first start imports.

## Principles

- **Light's piece wins.** When Light lacks something for carlOS, Light is extended through an issue and a PR, and the pin moves with `scripts/pin-light`.
- **Every step deletes what it replaces,** in the same commit set: the contract methods, the adapter sources, the demo handlers, the global CSS. A step that only adds is not done.
- **Every step keeps the OS working.** The old and new paths live side by side until a collection or a view has moved. `main` always builds, passes its gates, and installs on the phone.
- **The checks hold each result.** Each stream ends by turning its check rule into an error.

## Order

```
L (Light) ─────► A (foundation) ─────► B (data, device)
C1 (theme module, @carlos/ui) ──► C2…C6 (UI)        D (apps, host) after A2 and C1
                                                    E (close) after all
```

L and C1 start at once. C runs beside A and B, because the UI doesn't wait on the data. D waits for the rpc port (A2) and the theme module (C1).

---

## L. Light first

| Step | What | Done when |
|---|---|---|
| L1 | Split `@lightstart/app/web/worker-entry.ts` into a runtime-neutral core and the web wrapper. The core serves stores and models with only the adapter types it is given, with no IndexedDB import. Exported as `@lightstart/app/serve` (`serveModels({ app, models, port, worker, adapters })`). | A node test and a scriptc build (`examples/` or a test fixture) serve a model over a port |
| L2 | Make `@lightstart/rpc` scriptc-clean: no `Object.entries` in the hot path, `Emitter` types that scriptc accepts, and no index-signature spread. | `scriptc build` of a file using `serve`, `client`, `relay` and `mirror` passes and runs |
| L3 | Let a `worker: true` app supply its own connection: `defineApp({ worker: { connect: "./src/connect.js" } })`, a module whose default export answers a `Port`. Widen `WorkerStores` to `() => Worker \| MessagePort \| Port`. | An app test opens its stores over a hand-made port |
| L4 | Report scriptc's internal error ("union … fewer than 2 arms") with its two-line repro. | A report filed, on Alan's word (it is public) |

One issue and one PR for L1 to L3 on `alantriesagain/lightstart`. Then the Light gates, a rebase-merge, and `scripts/pin-light` in carlOS.

## A. The data foundation

| Step | What | Files | Done when |
|---|---|---|---|
| A1 | **`packages/carlos-models`:** the 12 models in TypeScript, schemas typed `ModelSchema`. The page imports them from here, and `shell/app/src/models/` goes. | `packages/carlos-models/*.ts`, the page's imports | The page's gates pass; nothing else changes |
| A2 | **The port over the CDP bridge.** On the backend, `ChromiumApp` gains a `port()` whose messages ride the existing `__desktopSend` binding (a `$port` frame), keeping the check that only the shell page's context is trusted. On the page, `lib/backend/port.js` answers a `Port` over `__desktopSend` and an incoming `__desktopPort`. The old calls keep working beside it. | `shell/src/app.ts`, `shell/app/src/lib/backend/port.js` | An `app.test.ts` case passes rpc requests both ways through a real Chromium |
| A3 | **The backend as model worker.** `serveModels` (L1) on that port, with the `jsonl` store in `~/.local/share/carlos/db/` and the models from A1. A `worker.ts` holds the `serve`, `relay` and `mirror` tables, empty at first. | `shell/backend.ts`, `shell/src/worker.ts` | The backend builds with scriptc on the Mac, and the phone runs it |
| A4 | **The page as a worker app** (L3). `connect.js` answers the backend's port when native. In the tab and the tests it answers a web worker running the demo: memory stores, demo seeds and fake device handlers (`shell/app/src/demo/worker.js`). | `shell/app/src/app.js`, `src/connect.js`, `src/demo/` | `pnpm verify` passes on the demo worker; the phone boots on the real one |
| A5 | **The person's data moves once.** On first start, the backend imports `tasks.json`, `contacts.json`, `calls.json`, `installed.json`, `messages.jsonl`, `me.json` and the page's IndexedDB `setting` row into the store, and keeps the old files as `*.bak`. | `shell/src/migrate.ts` | A test migrates a fixture home; a hand install keeps Alan's tasks, contacts and apps |
| A6 | **The phone's baselines:** RSS of the backend and Chromium, and boot time, before B. | `measurements.md` | Numbers written |

## B. The data, then the device

Each collection step does the same five things:
1. the model holds the rows in the backend's store;
2. the backend's logic becomes the model's writes, plus `serve` handlers for what is not a write (sending an SMS, dialling, installing);
3. the page's controller reads it with `liveRows` and writes through the model api;
4. the contract methods, the adapter's source and the demo handlers for it are deleted;
5. its tests move with it.

| Step | Collection | What else |
|---|---|---|
| B1 | tasks, projects, duties | `today` becomes a computed over them on the page. `addTaskFromText` and the reminder timer stay in the backend (a handler and a relayed `reminder`) |
| B2 | contacts, the call log | Calls are written by the modem watcher; `dial`, `answer`, `hangup`, `sendTones` and `setCallAudio` are handlers; the live call is a mirrored signal |
| B3 | conversations, messages | The modem import writes rows; `sendMessage` is a handler that writes the sent row |
| B4 | installed apps | The Store's catalogue, install, update and uninstall are handlers writing the model; lock and home looks become queries over it |
| B5 | photos, albums, tracks | The backend's folder scanners write rows; thumbnails, covers and streams stay handlers |
| B6 | the person's settings | One `setting` row in the backend: today's page fields plus `settings.json`'s (screen off, lock on, blocking). The backend follows its own row with `onChange` |
| B7 | **The device's state.** Battery, network, modem, Wi-Fi, mobile data, airplane, volume, brightness and screen become signals the backend owns and the page mirrors. Watchers and polls move into the backend, and the page's `device.js` resources and their timers go. | `device.js`, `settings.js`, `quick.js` |
| B8 | **The device's actions.** What is left of the contract becomes one `serve` table, typed by `DeviceApi` in `contract.ts`. The 12 occurrences become relayed emitters. `ServiceHost`, `host/service.ts` and `json-file.ts` go. | `shell/src/*`, `shell/host/*`, `contract.ts` |
| B9 | **Cleanup.** `lib/backend/adapter.js`, the old call path and the demo's collection handlers are deleted. A rule forbids a collection method on the `serve` table. | |

Settings' busy and error pairs become each action's promise, wrapped by one small helper where the screen shows the wait.

## C. The UI: `@carlos/ui`

| Step | What | Done when |
|---|---|---|
| C1 | **The theme module.** `packages/carlos-ui` (as in the spike) with `theme/`: the colour maths, `derive`, the presets and `lightThemeOf` from `shell/app/src/lib/theme.js`. `design/system/tokens.mjs` and `@carlos/host` import it instead of their copies. | `lib/theme.js` is a re-export; `tokens.mjs` has no colour maths; theme tests move with it |
| C2 | **The primitives**, one tag at a time, each with its stylesheet and phone size inside. Each one replaces its usages and deletes their global rules. | The parity run shows no difference; the replaced classes appear nowhere |
| C3 | **The system surfaces,** each its own view and stylesheet: navigation bar, status bar, keyboard, quick settings, power sheet, notification, volume HUD, switcher, lock, Start. Gestures use Light's mixins (`withPointerDrag`, `withSwipeThreshold`), and Escape goes through `navigation.layer`. | No `pointerdown` or `keydown` listener left in those views |
| C4 | **The app views, biggest first:** Browser, Phone, Tasks, Photos, Files, Music, Messages, Store, Settings, Camera, Terminal. Each is split into parts with props and `$emit` (no view over 250 lines), and its CSS moves into its own stylesheet. `carlos-preview` and `carlos-settings-preview` become one view. | The view's rules are out of the global sheets; parity holds |
| C5 | **The CSS closes.** `flat.css`, every `*-compact.css` and `icons-bridge.css` are deleted, with the dead selectors. Colour literals become theme names, and `px` becomes layout tokens and component variables. The rules (no colour literal, no `data-size` outside a tag's sheet, no `!important`, no view over 250 lines) become errors. | `styles/` holds only fonts, tokens, xterm and the per-view sheets |
| C6 | **The design boards use the same tags.** They render `@carlos/ui`, and `kit.mjs` goes. | The boards build and look as before |

C2's tags, in this order (with the views that use each, from the audit):
- `carlos-empty` (12 views);
- `carlos-list-row` (27);
- `carlos-pivots` (7);
- `carlos-command-bar`;
- the sheets, as `lc-bottom-sheet` dressed by the theme, or `carlos-sheet` if it can't match;
- fields, as `lc-input` and `lc-textarea` dressed, or `carlos-field`;
- `carlos-app-mark`;
- `carlos-tile`.

## D. The apps and the host

| Step | What | Done when |
|---|---|---|
| D1 | **The host over rpc.** One `serve` table for apps, with the capability check (`refusal`) in front. A `Port` adapter covers each transport: the controlled frame's token console line and `executeScript`, and the tab iframe's `postMessage`. The three frame views share one attach helper. | `host-api.browser.test.js` covers both transports |
| D2 | **`@carlos/host` becomes an rpc client.** `follow` becomes a mirrored signal, and `dev.js` serves the same table as the dev stand-in. | The look packages run in the shell and alone with `light serve` |
| D3 | **The apps' shared pieces** go into `@carlos/ui/look`: date words, the font face, `songAt`/`timeLeft`, the music glyphs as `lc-icon` names. | No duplicate left in `apps/*/src` (the audit's list) |
| D4 | **The look packages and Notes move onto `@carlos/ui`** and the theme module, with their bundles rebuilt into `apps/*/bundle` and `shell/app/public/locks|homes`. | Each app's `pnpm verify`; parity of lock and home |

## E. Close

- **Rules:** every new rule is an error; `light check` passes in the shell, the packages and each app.
- **Docs:** `ARCHITECTURE.md`, `shell/app/CONVENTIONS.md`, `apps/README.md` and `design/GUIDELINES.md` say how the OS is built now.
- **Phone:** a hand install, the smoke test, the memory compared with A6, then a release on Alan's word.

## How each step runs

- **The work:**
  - **I do** the design, Light's changes, reviews and commits.
  - **Subagents do** mechanical moves: replacing usages, moving CSS, deleting handlers. They work on disjoint files, with briefs that carry the conventions and the gates, and never commit.
- **Gates for every commit set:**
  - `shell/app`: `pnpm verify`;
  - `shell`: `pnpm test` and `pnpm typecheck`;
  - the packages' and each app's `pnpm verify`;
  - `scripts/parity.mjs` against the baseline, for UI steps;
  - `tools/keyboard-probe.ts` for steps touching frames.
- **The phone:** a hand install at the end of A, of B7 and B8, and of C3.
- **Commits:** small, named by area. Nothing is pushed, released or installed without Alan's word.

## Risks and what answers them

- **scriptc has more gaps than the spike found.** A3 builds the real backend early, and every gap goes to Light (or to scriptc) as it appears. SQLite waits until `light build` can build the backend.
- **The person's data.** A5 keeps the old files as backups and is tested on a copy of the phone's home first.
- **Memory on the phone.** A6 and each hand install measure it, and a step that costs memory says so in `measurements.md`.
- **Parity can't see what the shots don't show.** C2 adds shots for states the steps touch: empty states, sheets open, errors.
- **Other sessions on the same tree.** Commit by path, and check `git log -3` before each commit set, as `CLAUDE.local.md` says.
