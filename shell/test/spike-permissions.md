# Spike: permissions in a `<controlledframe>`

What a controlled frame can be granted or refused, measured in real Chromium 158 on the carlOS IWA
with `shell/test/spike-permissions.e2e.test.ts`. The test starts the real `ChromiumApp`, creates its
own controlled frames in the page, serves a probe page on `127.0.0.1`, and reads the frame's
`permissionrequest` events and the web APIs' answers. It does not change the product.

## Rerun

```sh
cd /home/alanleal/Projects/lightos/shell/app && npx light build   # if no page build exists
cd /home/alanleal/Projects/lightos/shell && node --test test/spike-permissions.e2e.test.ts
```

It needs `/usr/bin/chromium` (skips cleanly without it), uses
`--use-fake-device-for-media-stream` (not `--use-fake-ui-for-media-stream`), and cleans up its
`/tmp` folders. The full run takes about 70 s here. Findings below are from the run whose log is
quoted; exact numbers (ports, origins, context ids) change per run.

## 1. With carlOS's startup denials in place (normal `ChromiumApp`)

`Browser.setPermission` denial reaches the frame; `permissionrequest` **never fired** for any API
(`events:[]` everywhere).

| API | Answer |
|---|---|
| `getUserMedia({audio:true})` | `NotAllowedError: Permission denied` |
| `getUserMedia({video:true})` | `NotAllowedError: Permission denied` |
| `geolocation.getCurrentPosition` | error `code:1`, `"User denied Geolocation"` |
| `Notification.requestPermission()` | `"denied"`; `new Notification("x")` still constructs (in headless) |
| `clipboard.readText()` | `NotAllowedError: "Failed to execute 'readText' on 'Clipboard': Document is not focused."` (the frame was not focused, so the permission denial is not what is seen) |
| `clipboard.writeText()` | same, `'writeText'` |
| `permissions.query` camera/microphone/geolocation/notifications/clipboard-read | `denied` |

## 2. Without the denials

`Browser.resetPermissions` (no context, and again with the frame's `browserContextId`) turned
camera, microphone, geolocation and clipboard-read to `prompt`. Notifications stayed `denied`;
`Browser.setPermission {permission:{name:"notifications"}, setting:"prompt", origin, browserContextId}`
did turn it to `prompt`.

- With the **normal manifest**, `permissions.query` said `prompt` for camera/microphone but
  `getUserMedia` still failed `NotAllowedError: Permission denied`, and **no `permissionrequest`
  fired**. The IWA `permissions_policy` has to name `camera`/`microphone` before the frame is even
  allowed to ask.
- With a **copy of the page build** whose manifest adds
  `"camera": ["self","*"]`, `"microphone": ["self","*"]`, `"geolocation": ["self","*"]`,
  `"clipboard-read": ["self","*"]`, `"clipboard-write": ["self","*"]`, `"notifications": ["self","*"]`,
  media requests do fire the event.

The event (both audio and video requests have exactly this shape; an `allow` attribute,
`Emulation.setFocusEmulationEnabled`, a `prompt` setting and the extended policy made no difference
for the other APIs):

```json
{"type":"permissionrequest",
 "keys":["isTrusted","url","request"],
 "permission":"media",
 "requestKeys":["allow","deny","url"],
 "allow":true,"deny":true,"cancel":false,
 "url":"http://127.0.0.1:PORT/",
 "requestPermission":null,
 "detail":"{\"isTrusted\":false,\"url\":\"http://127.0.0.1:PORT/\",\"request\":{\"url\":\"http://127.0.0.1:PORT/\"}}",
 "requestDetail":"{\"url\":\"http://127.0.0.1:PORT/\"}"}
```

Things the event does **not** say: no audio-vs-video distinction (`getUserMedia({audio:true})` and
`getUserMedia({video:true})` produce the same `permission:"media"`, same keys, same URL), and there
is no nested `permissionRequest` object. `permission` is `"media"`; the requested URL is
`request.url` / `event.url`.

`permissionrequest` stayed silent for `geolocation`, `Notification.requestPermission()`,
`navigator.clipboard.readText()` and `writeText()` in **every** combination tried (extended policy,
`allow="camera; microphone; geolocation; notifications; clipboard-read; clipboard-write"`, focused
frame, prompt setting, event handler answering allow). Those APIs are decided by CDP, not by the
event.

## 3. `event.request.allow()` for media

- Extended policy + event `allow()` only: `NotAllowedError: Permission denied`. **The embedder (the
  IWA itself) must also be granted.**
- Extended policy + event `allow()` + CDP
  `Browser.setPermission {permission:{name:"camera"}, setting:"granted", origin:"isolated-app://…", browserContextId:<IWA context>}`
  (and the same for `microphone`): success.
  - audio: `[{"kind":"audio","label":"Fake Default Audio Input","readyState":"live"}]`
  - video: `[{"kind":"video","label":"fake_device_0","readyState":"live"}]`
- Event `allow()` + IWA grant **without** the extended policy: fails. Both are required.
- The event must be **answered**: in a run with the IWA and origin granted, leaving the event
  unanswered settled with `NotAllowedError: Permission denied` rather than hanging.

So the required combination for media is: manifest `permissions_policy` names `camera` and
`microphone`; the IWA origin holds the camera/microphone permission in its browser context; and the
page calls `event.request.allow()` for each request. `event.request.deny()` (or no answer) refuses.

## 4. CDP `Browser.setPermission` per origin

- **Media is not granted by CDP for the frame's origin.** With the frame origin granted, the
  `permissionrequest` still fired; arming the page to deny made `getUserMedia` fail. With the IWA
  origin granted, the page's `allow()` decides. Frame-origin `granted` vs `denied` made no
  difference while the event allowed and the IWA was granted (both succeeded).
- **Geolocation, notifications and clipboard are granted by CDP for the frame's origin and context.**
  With the frame focused and all four granted for `http://127.0.0.1:PORT` + frame
  `browserContextId`, no event fired and:
  - geolocation (with `Emulation.setGeolocationOverride`): `{ok:true, latitude:1.25, longitude:2.5, accuracy:5}`
  - `Notification.requestPermission()`: `"granted"`, `new Notification` constructs
  - `clipboard.readText()`: `""` (success)
  - `clipboard.writeText("spike-clip")`: success
  Setting geolocation back to `denied` stopped the next `getCurrentPosition`
  (`code:1`, `"User denied Geolocation"`). For media, setting the frame origin back to `denied` did
  **not** stop it while the IWA stayed granted and the event allowed.
- Per-origin `granted` after a context-wide `denied` (no origin, with the frame's context) worked for
  media when the event allowed and the IWA was granted; `granted` won over the context-wide denial.
- **Partitions share a browser context.** Two frames with `partition="persist:spike-two"` and
  `partition="persist:spike-policy-three"` on the same origin both reported the same
  `browserContextId` as the first. The media event fired in each and succeeded with the same IWA
  grant and `allow()`. (A per-origin geolocation grant across two partitions was not measured
  separately; the context id is the same, so it should be the same grant.)

Guidance: always pass `browserContextId` from `Target.getTargets` for the frame/IWA, and `origin`
for per-site decisions. A `denied` without an origin is a context-wide default that a per-origin
`granted` overrides.

## 5. Is a live camera/mic stream observable by the shell?

**None found.**

- The ControlledFrame prototype in Chromium 158 has no `getAudioVideoCaptureState`. It has
  `getAudioState` / `isAudioMuted` / `setAudioMuted` and `onaudiostatechanged` (audio *playback*
  mute state), `captureVisibleRegion`, and the events `oncontentresize`, `onresize`,
  `onaudiostatechanged`, `onclose`, `onconsolemessage`, `oncontentload`, `ondialog`, `onexit`,
  `onloadabort`, `onloadcommit`, `onloadprogress`, `onloadredirect`, `onloadstart`, `onloadstop`,
  `onnewwindow`, `onpermissionrequest`, `onresponsive`, `onsizechanged`, `onunresponsive`,
  `onzoomchange`. None is a capture indicator.
- Listening on CDP for `Page.media`, `Media.*`, relevant `Page.frame*` and `Browser.*` events while
  a fake camera stream was live produced **no events**.
- The only place the live state is visible is inside the frame (`stream.getTracks()…readyState`);
  the shell cannot read it without a content script/shim or `executeScript`.

## 6. Notifications

- `Notification` exists in the frame. With the permission at `prompt`,
  `Notification.requestPermission()` returned `"default"` and `new Notification("x")` still
  constructed. After CDP grant it returned `"granted"`; after CDP deny, `"denied"`. No
  `permissionrequest` event and no CDP/element event the shell can catch were observed for a
  notification.
- Whether a notification is visibly shown in this headless setup was not determined; nothing was
  visible to the test, and the shell has no event for it.
- carlOS already has a mechanism that fits: `configureAttached` installs `notificationShim(hosts)` at
  document start in each controlled frame, replacing `Notification` (and
  `ServiceWorkerRegistration.showNotification`) and sending title/body/tag to the `__carlosNotify`
  binding, but only for hosts in `notifyHosts`. That catches notifications only for pinned hosts
  today; a broker can extend the same shim/binding approach to all apps.

## 7. Other surprises

- `permissionrequest` in a controlled frame is a **media-only** event in Chromium 158, and even
  media needs the feature named in the IWA manifest's `permissions_policy`.
- The event has no media-type information, so a broker cannot tell camera from microphone from the
  event alone.
- Leaving the media event unanswered **auto-denies**; it does not hang.
- Changing prompt/grant/deny while the frame is already loaded takes effect on the next call; no
  reload was needed.
- `Browser.resetPermissions` did not restore notifications to `prompt`; an explicit
  `Browser.setPermission … "prompt"` did.
- Clipboard APIs fail with `"Document is not focused."` unless the frame is focused; after
  `Emulation.setFocusEmulationEnabled {enabled:true}` and `Page.bringToFront` on the frame target,
  the real permission errors (`"Read permission denied."` / `"Write permission denied."`) appear.
- Geolocation needs a position source for a successful call; `Emulation.setGeolocationOverride` on
  the frame target supplied one. Without it the "granted" call can still answer
  `"User denied Geolocation"`/unavailable.
- `--use-fake-ui-for-media-stream` was **not** tried (the spike used only
  `--use-fake-device-for-media-stream`), so its effect is not measured.
- The shell's existing `denyPermissions` is why a normal run sees no event: an explicit denied
  permission short-circuits before the prompt/event path.

## What the broker should do

Shared setup: extend `shell/app/public/manifest.webmanifest` `permissions_policy` with
`camera`, `microphone` (and whichever of `geolocation`, `clipboard-read`, `clipboard-write`,
`notifications` the broker wants to keep policy-clean; media does not work without its two). On each
frame's `browserContextId` and origin, use `Browser.setPermission` for decisions. A per-origin
setting overrides the context-wide denial.

**Camera and microphone (`permission:"media"` event).** The event is the only fine-grained switch,
and the event fires on every `getUserMedia`, even when the IWA is already granted.

- Refuse: `request.deny()` in the event (the IWA can stay ungranted; or set camera/microphone
  `denied` for the IWA origin too).
- Ask the person: record the event (URL only, no audio/video distinction), show the broker's own UI,
  then call `request.allow()` / `request.deny()` in response. Answer promptly.
- Allow once: temporarily grant camera/microphone to the IWA origin with `Browser.setPermission`
  (`setting:"granted"`, IWA `isolated-app://…` origin, its `browserContextId`), call
  `request.allow()`, then return the IWA permission to `denied`/`prompt` after the request (do not
  expect the CDP state to end an already-live stream: that was not measured).
- Always: keep the IWA camera/microphone grant in place and keep the page's event listener allowing
  that app (the event still fires and must be answered); remember the app's choice in the broker.
- Take back: set the IWA camera/microphone permission to `denied` and have the listener deny; for an
  already-live stream, close/reload the frame or inject code to stop its tracks (revoking alone was
  not shown to stop it).

Because the event does not say audio vs video, the broker must decide per app (from its declared
uses) or ask both together; if separate camera and microphone choices are needed, an additional
in-frame shim around `getUserMedia` (or a carlOS host API) is required.

**Geolocation.** No `permissionrequest` event. The shell must learn the request another way (an
in-frame shim around `navigator.geolocation.getCurrentPosition`/`watchPosition`, or the app asks
carlOS over the host API), then use CDP for the frame origin + `browserContextId`:

- Refuse: `Browser.setPermission {name:"geolocation", setting:"denied", origin, browserContextId}`.
- Ask: shim/route the call to the person, then set `granted` or `denied`.
- Allow once / always: `setting:"granted"` for that origin+context (persist a broker record for
  "always"); the next call succeeds.
- Take back: set `denied`; this stopped the next call in the spike.

**Notifications.** No event. The shell cannot see `new Notification` through the element or CDP.
Use the existing content-script approach (a `Notification`/`showNotification` shim installed at
document start that sends to a binding, as `notificationShim` already does for pinned hosts):

- Refuse: do not route the shim's message; or CDP `notifications` `denied` (then the shim can report
  `denied`).
- Ask / allow once / always: keep the broker's choice in the shim's answer and forward allowed
  notifications to carlOS's own notification UI (or grant via CDP if the real `Notification` is
  wanted instead).
- Take back: change the broker's allowlist/hosts so the shim denies or drops messages, and/or set
  CDP `notifications` to `denied`.

**Clipboard.** No event; CDP per-origin `clipboard-read` / `clipboard-write` works, but only when
the frame is focused (a real touch gives this; the test needed
`Emulation.setFocusEmulationEnabled`).

- Refuse: leave `denied` or set `denied` for the origin+context.
- Ask: no event, so shim `navigator.clipboard.readText`/`writeText` (or expose a carlOS host API),
  show the UI, then grant or deny.
- Allow once / always: `setting:"granted"` for `clipboard-read`/`clipboard-write` on origin+context
  (keep a broker record for "always").
- Take back: set `denied`; the next call fails with `"Read permission denied."` /
  `"Write permission denied."`.

**Not determined.** Whether revoking a permission stops an already-live stream or watch; whether a
notification is actually displayed (headless); the exact effect of
`--use-fake-ui-for-media-stream`; how a per-origin geolocation grant behaves across two partitions
(only media was measured there, though they share a `browserContextId`).
