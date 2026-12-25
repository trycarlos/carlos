# carlOS: the next stretch

Four tracks to make the phone one you can live on, written 2026-11-24. Each feature starts as a
design (boards in `design/`, rendered and reviewed), then the backend and the shell, then a test on
the phone. The riskiest unknowns are tried first, before any screen is drawn for them.

## Contents

- [Where things stand](#where-things-stand)
- [Progress](#progress)
- [Later, on Alpine](#later-on-alpine)
- [1. Calls and contacts](#1-calls-and-contacts)
- [2. Gallery](#2-gallery)
- [3. The Store](#3-the-store)
- [4. Daily use](#4-daily-use)
- [5. Music, homes and Runs](#5-music-homes-and-runs)
- [6. AI](#6-ai)
- [Order](#order)
- [What needs the person](#what-needs-the-person)

## Where things stand

- **Modem:** registered on LTE, data and SMS work (Messages, the hub). ModemManager's Voice
  interface answers (`--voice-list-calls`), but no call has been placed or taken.
- **Audio:** the phone's UCM profile (`sm8250/Xiaomi-miatoll.conf`) has only the `HiFi` use
  case, with no `Voice Call`. Call audio on mainline SM7125 may not be wired: this is the largest
  risk of the plan. callaudiod, GNOME Calls and feedbackd are installed (Phosh's stack).
- **Camera:** the ultrawide and the macro work in the Camera app; photos go to `~/Pictures`. The
  ultrawide comes out bright (libcamera's uncalibrated defaults).
- **Designed, not built:** the Store (Store, StoreApp, StoreInstall, StoreInstalled, SearchStore,
  phone and desktop). Nothing designed yet for Gallery, the phone app or contacts.
- **Waiting on the phone:** the new keyboard (nearest key, preview, rollover) is installed and
  takes effect at the next restart.

## Progress

- **2026-11-24:**
  - **Calls:** q6voice is ported (sdm845-mainline's patches plus this phone's ports), the voice
    device exists on the normal boot, and q6voiced is running. The first real call is still to
    try.
  - **Designs:** Phone, Gallery and the keyboard's suggestions.
  - **Built:** Gallery (on the phone), and keyboard suggestions (Portuguese first, plus the
    person's own words).
  - **Camera:** libcamera tuning files with a fixed black level for both sensors.
  - **Start's swipe** to All apps was already there (pan-y, a 60 px drag).
  - **Battery:** 29 mA on average with the screen off and the phone awake (48 readings over
    8 minutes; a first single reading said 80), so about 170 h on 5054 mAh: suspend can wait.

- **2026-11-27:**
  - **The Store's backend** is in (`system/backend/src/store.ts`, tests 18/0): the catalogue from
    carlOS's `apps/catalogue.json` (cached for an hour, the last copy offline), installed
    apps in `~/.local/share/carlos/installed.json`, uninstall clearing the site's data, and
    "Add a site" reading a page's manifest, icons and theme colour. The page side (the Store app,
    install into All apps and Start, Search) is not built yet.

## Later, on Alpine

The sealed NixOS track was dropped on 2026-12-02; it lives under the git tag `nixos-final`. These
are the things it had that Alpine could grow, one line each:

- Verified boot: the store under dm-verity, its root hash in the kernel image.
- Disk encryption with the TPM and a PIN: the data partition unlocked only by a signed kernel.
- Powerwash: erase the key and the data partition, and make a new one at the next boot.
- A/B updates that roll back: a new version beside the running one, blessed once it boots.
- Secure Boot on carlOS's keys: the firmware starts only what carlOS signed.

## 1. Calls and contacts

**Spike first: can the phone call, with sound?**

1. Place a call to the person's other phone with `mmcli -m 0 --voice-create-call=number=…` and
   `--start`, and take one from it. That shows whether the modem side works.
2. Then the audio. If neither side hears anything, find out what Xiaomi's sm7125 audio needs for
   voice (the q6voice/q6routing path between the modem's DSP and the codec). Look at what other
   SM7125/SM7150/SC7180 phones in postmarketOS do, and write a `Voice Call` UCM verb.
3. Decide:
   - Audio works: go on.
   - Audio needs kernel work: it becomes its own project, recorded in this repository like the
     camera. The phone app still gets built, with calls marked as not working yet.

**Contacts**, the foundation shared by Messages and the phone app:

- A store in the backend (`~/.local/share/carlos/contacts.json`): names, numbers (normalised to
  E.164 for matching), an optional photo, and favourites.
- An import from a `.vcf` file (Google Contacts and Android export it).
- Messages and the hub show names instead of numbers.
- A People view: the list by letter (the Metro jump list), and a contact's page with call, message
  and edit.

**The phone app** (design first: Phone, InCall, IncomingCall, CallLog):

- **Dialer.** A keypad with the matching contacts under the number as you type.
- **Recents.** ModemManager's calls, missed calls marked, stored by the backend, since the modem
  forgets them.
- **Incoming call.** Full screen, over the lock screen and over any app, with answer and decline.
  It rings through feedbackd (a ringtone and vibration) and shows the caller's name.
- **In call.** A timer, mute, speaker, a keypad for tones, and hang up. The proximity sensor
  blanks the screen at the ear (the sensor is untested).
- **Backend.** ModemManager's Voice interface: create, accept and hang up a call, send tones, and
  follow call state. Through mmcli first, the way SMS works; over D-Bus if polling is too slow for
  an incoming call.

## 2. Gallery

Design first (Gallery, PhotoViewer):

- A grid by day with date headers, newest first. The camera's last-photo button opens the viewer
  on that photo, and Files' Pictures opens the grid.
- The viewer goes full screen: swipe between photos, pinch to zoom, and delete (asks first, then
  goes to a Trash the backend keeps for 30 days). Info shows which camera took it, when, and the
  size.
- **Thumbnails.** The backend makes them once and caches them (about 256 px, in
  `~/.cache/carlos/thumbs`): GStreamer's `jpegdec ! videoscale ! jpegenc` is already on the
  phone. The page gets them through the loopback server, behind a key, as the camera stream does.
  Decoding 3.5 MB photos in the page would be slow on the phone.
- **The ultrawide's brightness**, while here: a libcamera tuning file for the GC8034 (its black
  level of 64, a lower exposure target), compared on the same scene with the macro.

## 3. The Store

The designs exist; what's left are decisions about the catalogue and the build:

- **What it lists.** Sites (a pinned web app with its icon and, on a phone, its own status-bar
  colour), PWAs (installed as their manifest describes, no adapter needed), and light apps.
- **Where the catalogue lives.** A JSON catalogue in a public repository (`carlos-store`), each
  entry with a name, a URL, icons, categories, the layouts it suits (phone, desktop), and its
  permissions. The backend fetches it over HTTPS and keeps a copy for offline browsing.
- **Install** puts the app in All apps (and on Start if asked), with the permissions it declares
  shown before installing. Uninstall clears its storage partition.
- **Search** finds Store apps as SearchStore shows, above Go to and Search the web.
- **Later:** submissions by pull request to the catalogue, updates for PWAs, reviews.

## 4. Daily use

- **Keyboard.** First check the rewrite on the phone, and the rework of Dec 22 with it (keys
  edge to edge with a second option each, the line, the tools, the spelling fix, Carlos's
  rewrite and translation): it is built and tested in the browser, and has not yet run on the
  phone or against a paired computer's model. Then:
  - Word suggestions above the keys (Portuguese and English frequency lists, learning the
    person's own words).
  - A light vibration per key through feedbackd, which the settings can turn off.
  - The tools drawn but not built: more of what was copied than the last thing, and
    dictation through the recorder Carlos already uses.
  - Translation without a computer: a model on the phone as the second provider behind the same
    seam, and choosing other languages than the first pair from the chip.
  - Settings for it: the line on or off, and the keyboard's height.
- **Notifications.** One centre for the hub, sites, Messages and calls. They show on the lock
  screen, play sound and vibration through feedbackd, and let you act from the notification
  (reply, mark as read).
- **Start.** Swipe left for All apps.
- **Battery.**
  - Measure drain with the screen off.
  - Then suspend (`s2idle` works) when the screen is off and nothing plays. The modem's SMS and
    calls must still wake the phone, so test that wake-up first.
  - The charger still has no driver; that's kernel work for later.
- **Speed.** Time from boot to the lock screen, and from unlock to Start; keep the idle CPU low
  (now 0.87%).

## 5. Music, homes and Runs

Written 2026-11-27, after Start was redrawn (`design/mobile`, the bands "The shell" and "Made apps").
The new Start has tiles with nothing behind them yet; this track builds what backs them.

- **Themes** (done in the shell, not yet committed): Solid, Glass, Tinted and Dark glass, chosen
  in Settings › Display; tiles carry `data-role` (door, live, content) and the themes are CSS.
- **Homes.** Start as data: a home is a list of tiles over shared tile kinds. The classic home
  and the new one, chosen in Settings beside the theme, switched with a transition (the old tiles
  turn away, the new ones cascade in) and a take in `tools/motion-clip.ts` that films the switch.
  A tile whose app does not exist yet stays off Start outside the demo home.
- **Music.** `~/Music` by album, covers, playback in the page over the loopback, Now playing as
  shared state for Start's tile; a take marks the moment Play is pressed so the video's soundtrack
  starts there (`scripts/video/assemble --music-at play`).
- **Runs**, made with the Workshop (track 6) as its first real test (location on the phone
  untested: a spike first).

## 6. AI

Written 2026-12-10. AI is the umbrella for what understands the person and acts for them:
Carlos, the assistant, and the models and pieces under it. What can run on the phone does; what
leaves it goes only to the person's own computer (the Workshop and Suggested), and says so.
The whole plan, with what was decided and why, is [`docs/ai.md`](ai.md); its boards are
`design/ai`.

- **Carlos**, asked by holding the mustache (its tap and double tap stay Start and the
  switcher): past `HOLD_MS` a short vibration, the microphone's dot, and the mustache lifts off
  the bar; the person speaks while holding and lets go to send, carries it onto a thing (a
  message, a photo, a paragraph) to ask about that thing, or puts it back to cancel. Never
  listening otherwise: no wake word, so nothing keeps the phone from suspending. One card, beside
  the thing or over the bar, shows what was heard before Carlos acts and, when nothing was said,
  offers the apps' quick actions, a field and a microphone. What cannot be undone (a message
  sent, a call, a deletion) waits for a tap. Behind the lock, only what touches none of the
  person's data: alarms, timers, music.
- **Speech to text** on the phone with whisper.cpp, the multilingual models (Portuguese and
  English), the contacts' names given as its prompt. A spike first: base against small on the
  phone's A76 cores, timed on short clips in both languages, in `measurements.md`.
- **The model that operates the phone**, small (about 0.3 to 1B, llama.cpp) and on the phone. It
  only calls tools, through a schema it cannot break: the shell's actions (`CarlosActions`,
  `DeviceActions`) and the apps' own, each with its risk; passwords and payments are not tools. A
  task suite in the demo backend, each task checked on the state it leaves, measures Claude
  through the same tools first, then stock small models, and only then a fine-tune on Claude's
  passing runs. A request too big for it goes to the Workshop's host when one is reachable.
- **Apps' actions**: an `actions` block in an app's record, as a game has `game`: what Carlos may
  do in the app, each action with its arguments and its risk.
- **Models as packages**, installed with apk like homes, locks and keyboards, loaded by one
  service in the backend when asked and unloaded after, within a memory budget measured in
  `measurements.md`. Settings › AI lists them, sets Carlos's language, shows its history and
  turns it all off, so a phone without it pays nothing.
- **Text to speech**, later (Piper).
- **The Workshop**, where Carlos makes and changes apps. It runs `claude -p` (Claude Code,
  headless, as lightcode does) on a computer the phone can reach, not on the phone:
  - the phone pairs once with a small Workshop host on the laptop or the Mac (on the same network,
    a key exchanged by a code shown on the phone); the Claude login stays on that computer;
  - Make sends the request and the app's plan; the host makes a Light app in a working folder of
    its own from a template, runs `claude -p` there with only that folder writable, builds and
    checks it, and streams its progress back (the tile's "making" state);
  - the built app comes back to the phone as files, installed like the store's (its tile, its
    own storage); each change is a version in the host's folder (git), so Undo and the app's
    history are versions;
  - Ask inside a made app sends the request, what "this" points at (the element's path and a
    picture of it) and the current version;
  - when no host is reachable, Make and Ask say so plainly and offer nothing else.
- **Suggested**, last: Carlos reads messages, tasks and files to offer one thing to do,
  each source named. It reuses the Workshop host, so what it reads leaves the phone only for the
  person's own computer; the design says exactly what it read.

## Order

1. **Spikes.** Place and take a call (needs the person), the call-audio investigation, and the
   Gallery thumbnail approach.
2. **Quick wins.** The keyboard check on the phone, the ultrawide tuning, and Start's swipe.
3. **Gallery.** Small, finishes the camera.
4. **Contacts.** Used by Messages straight away, and by the phone app next.
5. **The phone app.** Fully, or with calls marked as not working, depending on the spike.
6. **Notifications and feedbackd.** Ringing needs them, so with or just before the phone app.
7. **The Store.** The catalogue repository, then the app and its install path.
8. **Battery.** Suspend with modem wake-up, measured before and after.
9. **AI.** The speech-to-text spike, then Carlos's sheet in the demo, the tools and their task
   suite, and the model on the phone.

Each step ends with the gates (`pnpm -s typecheck`, `pnpm -s test`), the phone shot compared with
its boards, an install on the phone and a check there. Anything learnt about the hardware goes to
this repository, as the camera did.

## Recurring chores

- [ ] Check postmarketOS drift (`distribution/scripts/pmos-drift`) before every release and after every
  postmarketOS release, and update `distribution/apk/carlos-phone` for what it reports.

## What needs the person

- A second phone to call and be called from, for the spike. Their numbers are never written
  down anywhere.
- Contacts to import: a `.vcf` export, which stays on the phone.
- A restart of the phone at each step that changes the session.
