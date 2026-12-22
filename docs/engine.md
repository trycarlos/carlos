# The engine boundary: Chromium behind two adapters and a list of layers

**Status: built 2026-12-21 (proposed the same day), on the branch `engine-boundary`; not yet checked on the phone (`platforms/phone/smoke.sh`, a site's pop-up and a location prompt, a frame's first open measured again).** This is how carlOS's use of Chromium is gathered
behind adapters, so the engine can be replaced later (Servo, WebKitGTK, WPE) without the services,
the views and the apps knowing it changed. Chromium stays the only engine: the work moves code,
it does not change what carlOS does. Built on the review of 2026-12-21 (which engines could
replace Chromium, and what each would cost); the inventories below are of `main` at `49e8f8c3`.

## Contents

- [Summary](#summary)
- [Where Chromium is today](#where-chromium-is-today)
- [The split](#the-split)
- [The backend's engine](#the-backends-engine)
- [The page's frames](#the-pages-frames)
- [The layers](#the-layers)
- [What is folded](#what-is-folded)
- [The checks that keep it](#the-checks-that-keep-it)
- [Steps](#steps)
- [Open questions](#open-questions)

## Summary

- Chromium reaches carlOS at three places: the backend drives it over the DevTools protocol, the
  page embeds every app, site and tab in a `<controlledframe>` of its Isolated Web App, and both
  put scripts into those frames that replace or wrap web APIs (`Notification`,
  `navigator.bluetooth`, `getUserMedia`, …).
- Each becomes one piece: the **engine** (`system/backend/engine/`, the browser's process and its
  control), the **frames** (`system/shell/src/attach/frame*.js`, the embedding element), and the
  **layers** (`system/shell/src/lib/layers/`, every script carlOS puts into a frame, each declaring
  what it overloads). Chromium is the first and only implementation of the first two.
- The debugger is not a piece of its own: the DevTools protocol is how the Chromium engine is
  controlled, and another engine is controlled through its own embedding API. CDP lives inside
  `engine/chromium/`, and nothing outside it sends a CDP method.
- Checks in `scripts/check` hold the boundary: no CDP outside the engine, no ControlledFrame API
  outside the frames, no global overloaded outside the layers.

## Where Chromium is today

**The backend.** `ChromiumApp` (`system/backend/src/app.ts`, 1,460 of its 2,110 lines) launches
Chromium through `chromium-launch`, installs and reopens the shell as an Isolated Web App (the
origin kept in `shell-origin`, the profile's `Preferences` edited), carries the page's rpc channel
(`Runtime.addBinding` `__desktopSend`, `Runtime.evaluate` `__desktopReply`, trusted by execution
context), and configures every controlled frame as it attaches (`configureAttached`): permissions
per browser context, downloads, the notification and access shims and the filter scriptlets in the
main world, the user agent and client hints, WebMCP, then `Runtime.runIfWaitingForDebugger`. About
30 CDP methods. `access.ts` maps carlOS's permission names to Chromium's (`CDP_NAMES`),
`location.ts` feeds positions with `Emulation.setGeolocationOverride` through a callback,
`webmcp.ts` and `process-memory.ts` take a `Cdp` and speak `WebMCP.*` and `Tracing.*`.

**The page.** Four views create a `<controlledframe>` (or an `<iframe>` in a tab, the demo's case):
`carlos-browser-frame.js` (tabs, private tabs), `carlos-app-site.js` (installed sites and Light
apps), `carlos-component-frame.js` (lock, home, keyboard), `carlos-games-preview.js`, and the
backend's own temporary frame in `clearPartition` (`app.ts`). Each builds its own list of content
scripts and calls `addContentScripts`, `executeScript`, `request.createWebRequestInterceptor`,
`setZoom`, the history methods and the frame's events itself; `lib/frame.js` and `attach/frame.js`
hold part of it.

**The overloads.** Fourteen layers reach a frame by two routes (the content scripts from the page,
in the isolated world; the CDP scripts from the backend, in the main world), and nine kinds of
one-off scripts run through `executeScript` ([the list](#the-layers)).

**What does not touch Chromium.** The services in `system/backend/src/` but the nine named above,
the contract and its parity test, the demo backend, the Light apps and the catalogue, the loopback
server's routes (`iwa.ts`, now `loopback.ts`), and the native helpers but `chromium-launch`.

## The split

| Piece | Where | What it owns | Chromium's implementation |
|---|---|---|---|
| Engine | `system/backend/engine/engine.ts` | The browser's process, the shell's window and its trusted channel, the frames as they attach, permissions, site data, input, printing, downloads, the version, the GPU and memory readings | `engine/chromium/`: `launch.ts` (`chromium.ts`, the flags), `profile.ts` (`Preferences`), `shell-origin.ts` and `engine.ts` (the install, the origin and its retries, the shell's channel), `cdp.ts`, `frames.ts` (auto-attach, the paused start), `memory.ts` (`Tracing`), `webmcp.ts` (the wire); `engine/hints.ts` is carlOS's Chrome identity, which any engine would present |
| Frames | `system/shell/src/attach/frame.js` and its `frame-*.js` | Creating a frame of a kind, its layers and its interceptor, navigation, history, zoom, running a script in it, its events | `<controlledframe>`, and the `<iframe>` of a tab |
| Layers | `system/shell/src/lib/layers/` | Every script carlOS puts into a frame's page, what it overloads, which kinds get it, how it answers | Delivered by the frames (the isolated world) and by the engine (the main world) |

Policy stays where it is: `app.ts` keeps the rpc table, the service, and carlOS's decisions (which
permissions are denied by default, which hosts keep notifications, what a frame's identity is, how
a download is named), and calls the engine for the mechanism. The services keep their logic and
take a frame or the engine in place of a `Cdp` and a session id.

## The backend's engine

A sketch, in carlOS's terms; the names settle in step 2.

```ts
export interface Engine {
  /** Launch the browser and open the shell in it; resolves once the page's channel is trusted. */
  start(shell: ShellStart): Promise<ShellPage>;
  stop(): Promise<void>;
  readonly frames: Frames;
  setPermission(origin: string, permission: Permission, state: "granted" | "denied" | "prompt", partition?: string): Promise<void>;
  clearOrigin(origin: string): Promise<void>;
  clearPartition(partition: string): Promise<void>;
  /** Typing and keys from carlOS's own keyboard, into whatever has focus. */
  insertText(text: string): Promise<void>;
  pressKey(key: string): Promise<void>;
  downloads(into: string, on: (event: DownloadEvent) => void): void;
  version(): Promise<{ product: string; userAgent: string }>;
  gpu(): Promise<GpuInfo>;
  memory(): Promise<SiteMemory[]>;
}

export interface ShellPage {
  readonly origin: string;
  send(data: string): void;
  onMessage(listener: (data: string) => void): void;
  onClose(listener: () => void): void;
}

export interface Frames {
  /** A frame is held before its first document runs until every listener has resolved. */
  onAttached(listener: (frame: Frame) => Promise<void>): void;
  onGone(listener: (frame: Frame) => void): void;
  all(): Iterable<Frame>;
}

export interface Frame {
  readonly id: string;
  readonly partition: string | null;
  /** The page's tag for the frame (`dataset.carlosFrame`), read when asked. */
  tag(): Promise<string | null>;
  addPageScript(source: string): Promise<string>;
  removePageScript(id: string): Promise<void>;
  binding(name: string, listener: (payload: string) => void): Promise<void>;
  evaluate(expression: string): Promise<unknown>;
  setIdentity(identity: { userAgent: string; hints?: ClientHints }): Promise<void>;
  setPosition(position: Position | null): Promise<void>;
  print(): Promise<Uint8Array>;
  /** WebMCP, where the engine has it. */
  readonly tools: FrameTools | null;
}
```

What each sentence costs Chromium is already written: `start` is `open`/`openIwa`/`launchIwa`/
`attachShell` with the channel's trust (the shell's main frame, its own origin, the contexts
seen), `onAttached` is `autoAttach` with `waitForDebuggerOnStart` and the
`runIfWaitingForDebugger` in its `finally`, `Permission` is carlOS's names and `CDP_NAMES` moves
into the engine.

**State, and what survives a restart.** The per-launch sets (`trusted`, `webviewSessions`,
`pageScriptIds`, `frameSessions`, `deniedContexts`, the hints) move into the engine and are
dropped when it stops, as `stopChromium` does now. What carlOS decided (`framePermissions`,
`pageScripts`, `notifyHosts`, the location's state) stays in `app.ts` and the services, and is
applied again to every frame that attaches after a restart, as it is now.

**During the move.** Tests and tools read `app.cdp`, `app.child`, `app.sessionId`, `app.origin`,
`app.webviewSessions`, `app.pageScripts`, `app.webmcp`, `app.iwaServer` and `app.deniedContexts`;
these stay as getters over the engine until each caller is moved. `system/backend/tools/` (shots,
probes, memory dumps) and the e2e tests are Chromium's own tools and keep the DevTools protocol,
through `engine/chromium/`.

## The page's frames

One adapter makes a frame of a kind and hands back what the views use; nothing else in the page
touches the element's API.

**The element.** The views draw `<carlos-frame>` (`src/views/carlos-frame.js`) and never choose
the engine's element: it makes a `<controlledframe>` where the page has one, an `<iframe>` in a
tab (the demo, the web demo), and later what another host offers (Electron's `<webview>`, or a
placeholder whose box a native host follows to place its own view, as WebKit, WPE or Servo
would). It has no shadow root (the inner element stays a real child, for sizing, focus and the
page's CSS); it makes the inner element once, with its partition set before its address, and
never moves or remakes it, since either reloads the page inside; it dispatches the frame's
events in carlOS's names, lowercase as a template's attributes are (`start`, `load`, `abort`,
`commit`, `new-window`, `permission`, `console`, `error`), synchronously and with the frame's own
event in `detail.event` (a permission or a new window is answered within the dispatch), so the
templates bind them as `@load=${…}`; and it says what it can do
(`capabilities`: a partition of its own, scripts, the interceptor, history, zoom), so a view
degrades by asking instead of probing the element's methods.

```js
/** @returns {{ frame: FrameHandle, teardown: () => void }} */
attachFrame(host, { kind, partition, src, token, record, extra });

// FrameHandle
handle.navigate(url); handle.reload(); handle.back(); handle.forward();
handle.canGoBack(); handle.canGoForward(); handle.setZoom(factor);
handle.run(code, { allFrames });   // executeScript, or the iframe's own document
handle.on("load" | "commit" | "abort" | "newWindow" | "console" | "permission", listener);
```

The kinds, from what each view does now; `lib/frame-kinds.js` (pure, node-tested) holds this
table and the views stop building lists.

| Kind | Made by | Partition | Layers | Interceptor |
|---|---|---|---|---|
| `tab` | `carlos-browser-frame.js` | `persist:web` | shortcuts, links, fields, access relay, pull, no-menu, cosmetics | the block list (`_intercept`) |
| `private` | `carlos-browser-frame.js` | `private-<n>` | as `tab` | as `tab` |
| `site` | `carlos-app-site.js` | `persist:app-<id>` | adapter, fields, access relay, no-menu, cosmetics | the block list (`attachFrameBlocking`) |
| `app` | `carlos-app-site.js` (`light-frame.js`) | `persist:app-<id>` | host client and its capability layers, fields, access relay, no-menu | none |
| `component` | `carlos-component-frame.js` | `persist:<component>-<id>` | host client, no-menu | its own origin only (`confineToOrigin`) |
| `companion` | `carlos-companions.js` | `persist:app-<id>` | the app's own page script, by the backend (`openAppPage`) | the hosts its record names (`confineToHosts`) |
| `preview` | `carlos-games-preview.js` | `persist:preview-<id>` | host client, no-menu | none |

Every kind also gets the main-world layers the backend delivers (notifications, access, the
scriptlets), each guarding itself by host. The `<iframe>` of a tab gets none of the isolated
layers, the host client written into its document, no interceptor; that stays the demo's case.

## The layers

A layer is a module of `system/shell/src/lib/layers/` (where `web-bluetooth.js` already is) that
exports its source and says what it does:

```js
export const notifications = {
  name: "notifications",
  world: "main",                 // "main" | "isolated" | "css"
  runAt: "document-start",
  allFrames: true,
  kinds: ["tab", "private", "site", "app", "component", "companion", "preview"],
  replaces: ["window.Notification", "ServiceWorkerRegistration.prototype.showNotification"],
  wraps: ["navigator.permissions.query"],
  listens: [],
  answers: "binding __carlosNotify",
  source: ({ hosts }) => "…",
};
```

`replaces` is a global carlOS defines in place of the engine's, `wraps` one it calls through,
`listens` the DOM events it only hears. The registry (`lib/layers/index.js`) lists them all, and
the frames and the engine deliver them by world: in Chromium an isolated layer is a content
script, a main layer for an `app`, `component` or `preview` rides in the host client's script
element (their own origin allows it), and a main layer for a `tab`, `private` or `site` goes to
the backend, as the scriptlets already do (`setPageScripts`), which adds it to every frame by CDP,
guarded by its hosts. An engine with per-view user scripts in either world (WebKit's) delivers
each layer to its kinds only.

**The layers** (fourteen at the start, the selection layer since):

| Layer | Defined | World, route | Kinds | Replaces, wraps or listens | Answers by |
|---|---|---|---|---|---|
| shortcuts | `views/carlos-browser-frame.js:71` | isolated, content script | tab, private | listens `keydown` | console line with the token |
| links | `lib/frame.js:35` | isolated, content script | tab, private | listens `click` (`tel:`, `sms:`, `mailto:`) | console line |
| fields | `lib/frame.js:186` | isolated, content script | tab, private, site, app | listens focus and input; marks `[data-carlos-field]` | console line |
| access relay | `lib/frame.js:296` | isolated, content script | tab, private, site, app | listens `carlos-access` | console line |
| pull | `lib/pull-script.js:20` | isolated, content script | tab, private | listens touch | console line |
| selection | `lib/layers/selection.js` (`lib/selection-script.js`) | isolated, content script | tab, private, site, app, on a phone, in place of no-menu | listens touch, `contextmenu` and `selectionchange`; draws carlOS's handles | console line with the token |
| no-menu | `attach/frame.js:31` | isolated, content script | all | listens `contextmenu` | none |
| cosmetics | `lib/filters.js:282` | css, content script | tab, private, site | hides by selector | none |
| adapter | `lib/frame.js:137` | isolated, content script | site | the adapter's own | the adapter's own |
| host relay | `lib/host-scripts.js:113` | isolated, content script | app, component, preview | listens `carlos-request` | console line |
| host client | `lib/host-scripts.js:15` | main, the relay's script element | app, component, preview | adds `window.carlos` | `carlos-request` event |
| web-bluetooth | `lib/layers/web-bluetooth.js:18` | main, with the host client | app, component, preview that use `bluetooth` | adds `navigator.bluetooth`, `BluetoothUUID` | `window.carlos` |
| notifications | `lib/layers/notifications.js` (was `system/backend/src/notify.ts`) | main, the backend's (`setFrameLayers`) | all, guarded to the pinned hosts | replaces `Notification`, `showNotification`; wraps `navigator.permissions.query` | binding `__carlosNotify` |
| access | `lib/layers/access.js` (was `system/backend/src/access.ts`) | main, the backend's (`setFrameLayers`) | all | wraps `getUserMedia` (and `navigator.getUserMedia`, `webkitGetUserMedia`), `geolocation.*`, `clipboard.read*`, a track's `stop` | `carlos-access` event, to the access relay |
| scriptlets | `lib/scriptlets.js`, `system/backend/src/app.ts:261` | main, CDP (`setPageScripts`) | all, guarded by the filters' hosts | wraps `JSON.parse`, `Response.prototype.json` (`json-prune`) | none |

**Overloads done without a script**, through the engine, listed beside the layers so the registry
says everything a frame's page sees changed: the user agent and client hints
(`Emulation.setUserAgentOverride`; the `ControlledFrame` brand removed), the position
(`Emulation.setGeolocationOverride`), and the keyboard's typing (`Input.insertText`,
`Input.dispatchKeyEvent`).

**One-off scripts** run through `handle.run`, each a pure function of `src/lib/` returning its
code, as now: the access answer (`lib/frame.js:379`), the host API's messages
(`lib/host-api.js:2428`), the frame's tag (`lib/frame-tag.js:37`), the title and icon
(`carlos-browser-frame.js:55`), typing (`attach/type.js:343`), filling a login
(`attach/fill.js:107`), find in page (`lib/browser-find.js`), the reader (`lib/reader.js`), and the
site's storage (`lib/site-sheet.js`).

## What is folded

- The permission lists are kept twice: `ACCESS_WANT` and `ACCESS_STOP` (`lib/frame.js:323`) and
  `WANTED` and `STOPPED` (`system/backend/src/access.ts:30`). The access layer's module holds them.
- The access layer is in two halves in two places (the main-world shim in the backend, the relay in
  the page); one module holds both.
- The same lists of layers are put together in `carlos-browser-frame.js:225`,
  `carlos-app-site.js:144` and `:162`, and `light-frame.js:28`; the kinds table replaces them.
- The host client reaches a frame by two routes (the relay's script element, and
  `attach/frame.js:134` for an `<iframe>`), and the second leaves out the capability layers.
- The frame's tag is written by `attach/identity.js:50` and `attach/frame.js:58`.
- `clearPartition` makes a `<controlledframe>` from the backend to call `clearData`: it becomes the
  engine's, with Chromium's implementation keeping that trick.
- `iwa.ts` is the loopback server; it becomes `loopback.ts`. The install is the engine's; the
  manifest stays one of the server's routes (`/.well-known/manifest.webmanifest`, where
  Chromium's developer-mode installer looks), as plain a file as the page's others.

## The checks that keep it

`scripts/check` runs them, as node tests of the areas:

- **Backend**: no file outside `system/backend/engine/chromium/`, `test/` and `tools/` imports
  from `engine/chromium/` or sends a CDP method (a `"Domain.method"` string).
- **Page** (`system/shell/test/frame-boundary.test.js`): `addContentScripts`, `executeScript`,
  `createWebRequestInterceptor`, `clearData`, `setZoom` and the frame's event names appear only in
  `src/attach/frame*.js`, and `controlledframe` only there and in the templates of the four views
  that draw one; from step 4b, only there and in `src/views/carlos-frame.js`.
- **Layers**: `Object.defineProperty(navigator|window, …)`, an assignment to `window.*`,
  `navigator.*` or a `prototype`, appear in a frame's code only under `src/lib/layers/`; and the
  registry's test lists every layer with its `replaces` and `wraps`, so a new overload is a line in
  a diff.

## Steps

Each a small commit with the tests green; the backend's and the page's can run at once, on
disjoint files.

1. This document.
2. **The backend, moved.** `engine/engine.ts` and `engine/chromium/` with the code moved out of
   `app.ts`, `chromium.ts` and `cdp.ts`, behavior unchanged; the getters for tests and tools.
3. **The services on the engine.** `access`, `notify`, `location`, `webmcp` and `process-memory`
   take a `Frame` or the engine; `iwa.ts` becomes `loopback.ts`. The backend's check.
4. **The page's frames.** The frame's handle in `src/attach/frame*.js`, and every call on the
   element moved onto it; the views still draw the element in their templates. The page's check.
   Then (4b, after step 5's page half) `<carlos-frame>`: the views' `hasControlledFrame()`
   branches and their two templates become one element, its events bound in the templates again.
5. **The layers.** The registry, every layer moved into it, `lib/frame-kinds.js` in place of the
   views' lists, `attachFrame` for a kind, the duplicates folded, the notification and access
   shims delivered as the scriptlets are. The layers' check.
6. **The architecture.** `docs/ARCHITECTURE.md` (the backend, the page, the frames) and
   `blueprints/model/backend.ts`, in the commits that change them.

Each step checks with `cd system/backend && pnpm test && pnpm typecheck`,
`cd system/shell && pnpm test && pnpm typecheck && pnpm check`, then `scripts/check`, and the
phone's `platforms/phone/smoke.sh` once steps 2, 4 and 5 are in. Nothing here claims to save
memory or time; a frame's first open (`docs/measurements.md`, 421 to 497 ms) is read again after
step 4 to see it did not grow.

## Open questions

- **Where the main-world shims' source lives.** Decided (2026-12-21) and built: the page's layers, sent to the backend
  as the scriptlets are, so every overload is in one folder. The other way keeps the notification
  and access shims in the backend and lists them in the registry by name; it saves the backend
  trusting more of the page's scripts (it already trusts the scriptlets).
- **The shell channel's trust.** It depends on what the engine knows (Chromium's execution
  contexts, a WebKit view's script message handler), so the engine holds it, given the origin it
  must be; carlOS's rule (only the page's own context posts) is written in the interface's comment
  and tested against the Chromium engine.
- **WebMCP.** Kept as `Frame.tools`, Chromium's only; another engine could offer it through a
  layer that defines `document.modelContext` over the host API, which is its own piece of work.
