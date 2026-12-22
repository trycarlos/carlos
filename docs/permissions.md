# Permissions: one broker for everything an app may do

**Status: built (2026-12-06); to check on the phone.**
What an app may do on carlOS is decided in one place, by one rule, whichever way the app asks:
declared up front, approved by the person, visible while used, revocable.

## Contents

- [The rule](#the-rule)
- [Who asks](#who-asks)
- [carlOS's own features](#carlos-own-features)
- [The permissions](#the-permissions)
- [The decision](#the-decision)
- [The prompt](#the-prompt)
- [Signs while in use](#signs-while-in-use)
- [The Location switch](#the-location-switch)
- [Seeing and taking back](#seeing-and-taking-back)
- [Where each piece lives](#where-each-piece-lives)
- [How a frame's web permission reaches the broker](#how-a-frames-web-permission-reaches-the-broker)
- [What changes for app records](#what-changes-for-app-records)
- [Steps](#steps)

## The rule

For every request, whatever the way it comes (a host API call, a frame's web permission request, a
web API carlOS answers itself such as notifications):

1. **Not offered**: a permission carlOS does not offer (MIDI, USB, serial, HID, a frame's
   `getDisplayMedia`, the
   motion sensors...) is refused, always, for everyone.
2. **Not declared**: an installed app asking for a permission its record's `uses` does not list is
   refused, and the refusal is logged with what to declare. A component (lock, home, keyboard) can
   declare none.
3. **Decided before**: what the person allowed (at install for the install-time permissions, or
   *Allow* at a prompt) is allowed; what they refused (*Don't allow*) is refused, quietly, with a
   short notice the first time in a session that leads to the app's permissions.
4. **Otherwise the person is asked**, in the shell, naming the app and the permission.

Every decision is one journal line (`permission <app> <permission> <allowed|refused|asked> <why>`),
never with the request's contents. A repeated allow for the same app and permission is written
only when the verdict differs from the last one; asks, refusals and Settings changes are always
logged.

## Who asks

The broker decides for a **subject**:

| Subject | What it is | Declares | Kept |
|---|---|---|---|
| `app:<id>` | an installed app: a site, a PWA, a Light app | its record's `uses` | with the installed app (backend store) |
| `site:<origin>` | a site opened in the Browser | nothing: every *asked* permission may be asked for | in the Browser's site settings (backend settings) |
| `system:<id>` | one of carlOS's own features, from the frozen `SYSTEM_FEATURES` table | the table's `uses` for the feature | the settings row's `systemPermissions` |
| a component | a lock screen, a home, a keyboard | nothing | nothing: refused at rule 2 |

A request is attributed by **the frame it comes from**, which the shell owns, never by what the
request says. In an installed app's frame, a request from another origin than the app's entry (a
sign-in page, an embedded third party) is refused: an app's permissions are its own origin's.

## carlOS's own features

carlOS's own features ask the same broker as apps, so nothing the shell does with a permission is
special-cased. The features are a frozen table beside the permissions, `SYSTEM_FEATURES` in
`system/shell/src/lib/permissions.js`; each declares its `uses` exactly as an app's record does. Today
it holds one:

| Feature | Uses | Name |
|---|---|---|
| `weather` | `location` | the page's `permissions.system.weather` ("Weather" / "Tempo") |

`decide()` treats `{ kind: "system", id, name, uses, granted, refused }` like an app, in the same
order: an undeclared use is refused, a refused one stays refused, a granted one (or one allowed only
this time) is allowed, an install permission that is off is refused, a request from a feature that
is not in front is refused, and otherwise the person is asked. The key is `system:<id>`.

What is kept is the settings row's `systemPermissions`, by feature id:
`{ [feature]: { granted: string[], refused: string[] } }`, written like `sitePermissions`. The prompt
names the feature and uses the table's sentence ("know where you are"); its first button says
*Allow* (apps keep *While using the app*, sites *While on this site*), and the other two are *Only
this time* and *Don't allow*. Settings › Privacy › Permissions lists a feature that uses a
permission after the apps, under a small "carlOS" label, with the same Allowed / Asks / Not allowed
choice.

**Weather.** A row whose weather mode was never chosen is automatic: it resolves to "here", the
modem's GPS. (The setting's default mode is `""`; an explicit "off", "city" or "here" stays what it
is.) The first time the weather would read the position and the broker has no answer, it does not
read and does not prompt in the middle of anything: it waits until the home shows — setup done,
unlocked, no app in front (`windows.front.value === null` and `!lock.locked.value`) — and asks once
with `front: true`. Allowed, the reading follows and later 30-minute readings use the kept grant
silently. *Don't allow*, or dismissing the prompt, saves the weather off, shows "Set a place for the
weather" (Settings › Weather, where a city or a location can be chosen), and the weather does not
ask by itself again. *Only this time* is one reading; the next time the home shows it asks again.
Each 30-minute reading asks with `front: false`: a kept answer passes without a prompt, and an
*Only this time* grant lasts only for the reading right after the prompt (the weather forgets it
with `forgetOnce("system:weather")`). Refused, no reading happens — no stale position is used.
Choosing "Use my location" in Settings › Weather asks immediately with `front: true`; refused or
dismissed, the mode stays as it was and the page says location was not allowed. Taking the
permission back in Settings › Privacy › Permissions makes the next reading refuse. The status bar's
location sign uses the key `system:weather`.

## The permissions

One table, `system/shell/src/lib/permissions.js`, the only list. Each entry: its id, its words for the
person (a name, a sentence for the prompt), its kind, whether it shows a sign while in use, and the
ways it can be asked for.

| Id | Covers | Kind | Sign |
|---|---|---|---|
| `camera` | `getUserMedia` video | asked | yes |
| `microphone` | `getUserMedia` audio | asked | yes |
| `location` | `navigator.geolocation` | asked | yes |
| `screen` | host API `capture.*` (a screenshot or a screen recording) | asked | yes |
| `clipboard-read` | reading the clipboard (`navigator.clipboard.read*`) | asked | no |
| `bluetooth` | the carlOS Bluetooth API and Web Bluetooth (`navigator.bluetooth`), through carlOS's picker | install | no |
| `notifications` | the web `Notification`, the host API's `notify` | install | no |
| `system:battery` | host API `system.battery` | install | no |
| `system:network` | host API `system.network` | install | no |
| `files:pictures`, `files:downloads`, `files:videos`, `files:music` | host API, a folder and everything under it | asked | no |
| `contacts:read`, `contacts:write` | host API, later | asked | no |
| `computer:sessions` | host API `computer.computers`, `computer.sessions`, `computer.transcript`, `computer.send`, `computer.answer` and `computer.approval`: the paired computers' agent sessions, their transcript rows, sending messages, answering requests and changing a session's approval mode | asked | no |
| `computer:start` | host API `computer.start`: starting agent sessions or the assistant on your paired computers | asked | no |

The shell may raise notices about those sessions on a lightcode app's behalf under
`computer:sessions`; the app itself does not declare `notifications`, so it has no separate app
notification switch (the finished-turn notice is the switch in Settings › AI). Lightcode declares
`computer:sessions` and `computer:start`; as a system app it is granted every declared use at
install and on each system update.

- **install**: low risk; shown on the install sheet as a switch, on by default, changeable after.
  Never prompted.
- **asked**: what touches the person (their face, voice, place, words, people, files, the agent
  sessions on their paired computers). **Never
  granted at install**: the install sheet lists them as "may ask for", and the app asks the first
  time it needs one, when the person can see why.
- **Always allowed, logged**: downloads (into Home › Downloads), fullscreen, writing to the
  clipboard after a tap. **Always refused**: everything not in the table.

**Bluetooth.** An app that declares `bluetooth` gets the carlOS Bluetooth API and
`navigator.bluetooth` over it: its picker is the consent, and the device the person picks is
granted to that app, with no prompt before it. The person removes a granted device in Settings ›
Privacy › Permissions › Bluetooth, under the app; the app picking it again grants it again. An app
that did not declare it is refused, with nothing shown. It is an install permission: on at install
with the declaration, and changeable after in the app's permissions.

## The decision

`decide(subject, permission, context)` returns `allow`, `refuse` or `ask`, from the table, the
subject's record and what is kept. It is pure (`lib/permissions.js`, node tests). The broker
(`controllers/permissions.js`) runs it, shows the prompt on `ask`, keeps the answer, and resolves
the request.

What is kept per subject and permission: `allowed` (until taken back), `refused` (until changed in
Settings), or nothing (ask). *Only this time* is held in memory and ends when the app's frame
closes, or the Browser tab leaves the origin.

Requests that arrive while a prompt for the same subject and permission is open wait for its
answer; prompts for different apps queue, one on screen at a time. A prompt for an app that is not
in front is not shown: the request is refused (an app in the background cannot ask for the camera).

## The prompt

A sheet from the bottom of the screen (the shell's `sheet` part), over the app, which stays visible
above it:

> **WhatsApp** wants to use the **microphone**
> to record what you say.
>
> [ While using the app ] [ Only this time ] [ Don't allow ]

- The app's icon and name come from its record; a Browser site shows its origin's host, never a
  name the site chose.
- The sentence is the table's, never the app's.
- Back, or a tap outside, is *Don't allow* for this time only (nothing kept).
- The lock screen closes any open prompt as *Don't allow* for this time.

## Signs while in use

While an app uses the camera, the microphone, the location or the screen, the status bar shows a dot in
the permission's colour (camera and microphone green, location blue, screen red) at its right; quick settings' top
says which app ("WhatsApp is using the microphone"), and a tap there opens the app's permissions.
The sign stays 3 s after the use ends, so a quick use is still seen.

## The Location switch

Location has a system-wide switch like the permissions' master switch, saved as the setting row's
`locationOn` (on by default) and owned by the `location` controller. Turning it off tells the
backend at once: the `Location` service (`system/backend/src/location.ts`) keeps an `enabled` flag,
turns the modem's GPS off at once, clears every frame's position, refuses to power the GPS for
starts or holds, and answers a one-off `locateOnce` with null immediately. It reports its state as
`{ enabled, source, on, mode }` (`locationStatus`), where `source` says whether a GPS source exists
(listed by `mmcli -L` at construction, and cleared by a failed enable), `on` whether the GPS is
powered now, and `mode` either `"gps"` or `"place"`. Turning the switch back on while users or
holds are counted powers the GPS again (or gives the place, in place mode). The shell tells the
backend the saved choice once at start.

Beside the switch, the setting row has `locationSource` (`"gps"` or `"place"`, default `"gps"`)
and `locationPlace` (`{ name, latitude, longitude }` or null). The shell's `location` controller
owns `source`, `place`, `setSource` and `setPlace` and tells the backend `setLocationSource({ source,
place })` at start and on change. With a place in use the GPS is never powered: frames using
location get the place through the same CDP override path with 5000 m accuracy and `at` = now,
`locateOnce` (and so Weather's "here") answers the place at once, and workout holds get nothing
from a fixed point. A `"place"` source with no place behaves as having no source. The Location
switch off still wins over either source.

While the switch is off, the broker answers every location ask from an app, a Browser site or
carlOS's own Weather as not allowed, without a prompt and without changing what is kept; Weather's
read fails the way it does when refused. Any current location use is stopped the way a frame's
stop is: `permissions.stopped` for each entry and `locationInUse(false)` for a frame's, and an open
location prompt is refused. Quick settings has a Location tile in both layouts, off, on, or "In use
by …" from the broker's `inUse`, and holding it opens Settings › Privacy › Location. That page has
the switch with a caption that the GPS runs only while something uses it, "Using your location
now" from `inUse`, "Recent" location entries from `permissions.recent` with when they were used,
and "Allowed" — the installed apps with `location` granted and Browser sites with `location`
allowed — each row opening that app's permissions in the Store or that site's site-permissions
sheet in the Browser. Under the switch, "Where you are" chooses GPS or a place the person set;
when the backend reports no GPS source only the place option shows, with a note, and the place is
found through the same Open-Meteo city search Weather uses (only the typed name leaves the phone
to look it up). The Quick settings tile is unchanged, with its detail shortened to
`On · <place>` when the off switch is on and nothing is using the place.

## Seeing and taking back

- **Settings › Privacy › Permissions**: by permission (Microphone: which apps may, which were
  refused, which used it in the last 24 hours), and from there by app. Replaces today's fixed "What
  sites may ask for" list. **Settings › Privacy › Location** keeps the system switch, what is using
  location now, recent location uses and the apps and sites allowed to use it.
- **The installed app's page** (Store › Installed › the app): its permissions, each a switch for
  install permissions and *Allowed / Ask / Not allowed* for asked ones.
- **The Browser**: a site's permissions from the address bar's menu.
- **Taking back a permission in use** stops it: the app's frame is reloaded (Chromium keeps a
  granted stream running), and the sign goes away.
- **Uninstalling** forgets the app's permissions with the app.

## Where each piece lives

| Piece | Where | Notes |
|---|---|---|
| The table, `decide()` | `system/shell/src/lib/permissions.js` | pure, node tests |
| The broker | `system/shell/src/controllers/permissions.js` | runs `decide`, prompts, keeps, in-use state, journal |
| The Location switch | `system/shell/src/controllers/location.js`; `system/backend/src/location.ts` | the setting row's `locationOn`, the backend's `enabled` flag and status |
| The prompt | `system/shell/src/views/carlos-permission-prompt.js` | |
| The sign | `packages/carlos-ui/status-bar` and quick settings' head | |
| Settings | `carlos-settings-permissions.js`, `carlos-settings-location.js`, the Store's installed app page | |
| What is kept | backend: `Installed.granted` and `Installed.refused` for apps; the settings row's `sitePermissions` for Browser sites and `systemPermissions` for carlOS's own features | `contract.ts` |
| Enforcement on frames | the page's frame views, through the broker (and the backend over CDP where Chromium needs it) | below |
| Host API | `controllers/host-api.js` `_call`: `refusal()` keeps the kind rules; the capability check becomes `permissions.request()` | |

The page is the decision point because it owns the frames and the person's screen; the backend is
where it is kept, and the hand Chromium needs where the page has none.

## How a frame's web permission reaches the broker

Measured in real Chromium 158 with carlOS's IWA (`system/backend/test/spike-permissions.md`, rerun with
`node --test test/spike-permissions.e2e.test.ts`):

- A controlled frame's `permissionrequest` event fires **only for media**, as `"media"`, without
  saying audio or video; it needs the IWA manifest's `permissions_policy` to name `camera` and
  `microphone`, the IWA's own origin to hold both permissions in its browser context, and the page
  to call `request.allow()`. An unanswered event is a refusal.
- Location, notifications and the clipboard never fire it: Chromium decides them from its
  per-origin settings, which the backend sets over CDP (`Browser.setPermission` with the frame's
  origin and browser context; a per-origin setting overrides the context-wide denial carlOS makes
  at startup, and every partition shares the one context).
- Nothing tells the shell that a stream is live: no element event, no CDP event.

So a frame's web permission reaches the broker in three parts:

1. **The access shim** (a layer of the page, `system/shell/src/lib/layers/access.js`), which the
   page sends to the backend (`setFrameLayers`) and the backend installs in every controlled
   frame's main world before the site's scripts run, as it does the notification shim. It wraps `getUserMedia`, `geolocation.getCurrentPosition` / `watchPosition`, and
   `clipboard.read` / `readText`. Before calling the real one it **asks**: a `carlos-access`
   DOM event with `{ id, want: ["camera", "microphone"] }` (JSON text), then waits for a
   `carlos-access-answer` event `{ id, allowed }`; refused, it fails the way Chromium does
   (`NotAllowedError`, geolocation's `PERMISSION_DENIED`). It **reports** the end of a use
   (`{ id, stopped: "camera" }` when the tracks it handed out have all ended, `"location"` when a
   single position is answered or the last watch is cleared).
2. **The page's relay** (the `access-relay` layer, `system/shell/src/lib/layers/access.js`), a content script in the frame's isolated world with the
   frame's token, as for its fields: it forwards each `carlos-access` event to the shell as a
   console line with the frame's real `location.origin`. The page knows which frame element the
   line came from, so the request is attributed to that app or Browser tab, never to what the
   site says. The answer goes back by `executeScript`.
3. **Enforcement stays Chromium's**, set only by the shell:
   - *media*: the backend grants camera and microphone to the IWA's own origin at startup, and the
     manifest delegates them; the page answers every `permissionrequest` `"media"` with
     `allow()` only when the broker allowed that frame within the last 10 s, else `deny()`;
   - *location, clipboard*: the page asks the backend (`framePermission(origin, permission,
     setting)`) to set the frame origin's setting `granted` before answering an allowed request,
     back to `denied` after a use allowed only this time, and `denied` when a permission is
     refused or taken back;
   - *notifications*: the existing notification shim, for installed apps with notifications on.

The shim only asks; it decides nothing. A site that goes around it (a pristine `getUserMedia` from
a new iframe) or forges an answer reaches Chromium without the broker's allowance and is refused.

**Signs**: the page marks a permission in use when it allows it (not when the shim says so) and
clears it when the shim reports the end, the frame navigates away or closes. A site that hides its
end keeps the sign on longer, never off.

**Taking back** a permission in use reloads the frame, which ends its streams and watches.

**Position**: the backend (`system/backend/src/location.ts`) reads the modem's GPS through ModemManager
(`mmcli --location-get`) while some frame uses location, and gives every controlled frame the
position through the engine (`Frame.setPosition`, Chromium's `Emulation.setGeolocationOverride` in
`system/backend/engine/chromium/frames.ts`; cleared when the last use ends, so a frame then gets "position
unavailable"). The permission stays the broker's; the override is only the source. The GPS is
enabled with the first use and disabled 30 s after the last, for the battery; a machine without a
modem logs once and goes on without a position.

Known limits, for later: the backend's per-origin settings are per context, so a Browser tab on the
same origin as an installed app shares the app's location grant while it lasts; cell-tower location
(where there is no GPS fix) still asks no third party and is its own step; a system-level sign from
PipeWire's capture streams and the camera device's users would catch what a page cannot.

## What changes for app records

- `uses` lists the permission ids of the table; `light carlos:catalogue` refuses an id it does not know.
- The catalogue's apps declare what they need: WhatsApp, Telegram and Element `microphone` and
  `camera`; the map-like and the chat apps what they use.
- `Installed` gains `refused: string[]`; `granted` keeps the allowed ones; neither may hold an id
  outside `uses`.

## Steps

1. Done: the table and `decide()`, with tests; `uses` checked in the catalogue.
2. Done: what is kept: `refused`, site permissions.
3. Done: the broker and the prompt; the host API's capability check through it.
4. Done: frames' web permission requests through the broker, for installed apps and the Browser
   (the access shim, the relay, Chromium's enforcement; `system/backend/test/access.e2e.test.ts`).
5. Done: signs while in use.
6. Done: Settings › Privacy › Permissions, the Store's installed app menu, and the Browser's
   Site permissions (its menu), for the tab's site.
7. Done: installed sites' web notifications through the broker (the page names the hosts it
   catches, those allowed notifications; each caught one is checked before it shows).
8. Begun: WhatsApp, Telegram and Element declare the microphone and the camera. On the phone:
   WhatsApp records a voice note, a refused app is refused, a taken-back permission stops.
9. Done: carlOS's own features ask the broker through `system:<id>`; Weather is the first, kept in
   the settings row's `systemPermissions`. Its automatic "here" waits for the home and asks once.
10. Done: the system-wide Location switch (`locationOn`), its Quick settings tile and Settings ›
    Privacy › Location page; while off, location asks are refused without a prompt and current
    uses are stopped.
