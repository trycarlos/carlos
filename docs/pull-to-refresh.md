# Pull to refresh

**Status: agreed, not built (2026-12-10).** Nothing here is built. Pull to refresh for the
Browser first, then for apps, with one gesture and one look everywhere.

## What exists

- **Light has it**: `withPullToRefresh` (`light/packages/components/mixins/pull-to-refresh.js`) and
  `lc-pull-indicator`. A view implements `onRefresh()`, returns a promise, and the indicator holds
  until it settles. It arms only with its scroller at the top, hands every other move back to the
  page (scrolling, a row's swipe), and leaves the mouse alone. Tested.
- **Its gaps**: the indicator grows in height (layout), where carlOS animates only transform,
  opacity and clip; the pull is linear, with no rubber band and no spring on release
  (`design/GUIDELINES.md`, Motion: "the finger leads… a spring takes over"); it ignores reduced
  motion; it does not set `overscroll-behavior`; its default scroller selector matches nothing in
  carlOS, and nested scrollers can pick the wrong one.
- **Chromium has one** (`--pull-to-refresh`, Aura's overscroll controller), off by default. It runs
  on the top-level page, which on carlOS is the shell: a pull would reload carlOS, not the tab. Its
  look cannot be changed. **Not usable.**
- **The Browser already injects scripts** into every page at document start and hears them through
  a per-tab token (`carlos-browser-frame.js`, the shortcuts and the fields).

## The gesture and its look

One design for the Browser and every app, in carlOS's language rather than a spinner in a circle:

- **The pull**: the content follows the finger with a rubber band (the further, the stiffer), up to
  about 96 px; past 64 px it is ready, with a short tap of vibration where the device has a motor.
- **The indicator**: a thin line at the top of the content that grows from the centre as the finger
  pulls, in the text's colour, and turns the accent when ready. Released ready, the content springs
  back and the line becomes Windows Phone's row of travelling dots while the refresh runs; released
  early, everything springs back and nothing happens.
- **Reduced motion**: no rubber band or travelling dots; the line appears at full width when ready,
  and a quiet "Refreshing" replaces the dots.
- **Always another way**: the gesture is never the only way to refresh. The Browser keeps Reload in
  its menu, and every app that pulls has a Refresh command (on a desktop, F5).
- **Only touch, only in phone mode**: a mouse or touchpad never pulls, and a desktop has F5 and the
  command.

## The Browser

A small script the Browser injects at document start, like its others:

- It arms on a touch that starts with the page scrolled to the top (`scrollY` 0, the visual
  viewport unzoomed), on nothing that pans on its own (a canvas, a map, an input, a scrollable
  element that is not at its top), in the top frame only.
- While armed it reports the pull's distance to the shell through the tab's token, and holds the
  page's own scrolling for that touch only.
- A page that asks for none (`overscroll-behavior-y: contain` or `none` on its root, as Chrome on
  Android honours) is never pulled, so sites with their own pull to refresh (X, Gmail) keep theirs.
- The shell draws the indicator over the tab, above the frame, and on release calls the Browser's
  `reload()` that its menu already uses.

## Apps

- **Each app uses Light's component**, improved as below: the app knows its scroller and what
  "refresh" means. Files re-lists the folder, its places and its storage. Photos scans for new
  photos. Music rescans the library. The Store and Games reload the catalogue (they are the shell's
  own views, with the same component).
- **Not a system gesture over every app**: the shell cannot see an app's scrolling inside its frame,
  so a system gesture would need a script in every app reporting what the component already knows.
  An `app.refresh` event in the carlOS API stays possible later, for apps that want the system to
  draw it.
- An app that should never pull (a map, a game, the camera) simply does not use the component.

## The component (in Light)

`withPullToRefresh` and `lc-pull-indicator` are Light's, so the improvements go into Light, where
every Light app gets them:

1. The pull as a transform and the indicator as a clip or scale, never a height.
2. A rubber band while pulling and a spring on release, at the finger's speed.
3. `prefers-reduced-motion` honoured.
4. `overscroll-behavior-y: contain` on the scroller while armed, so the browser's own overscroll
   never fires with it.
5. The scroller found from the touch's target (its nearest scrollable ancestor), with the option
   kept for an explicit one.
6. A `refresh()` method, so a button or F5 runs the same refresh and shows the same indicator.
7. The indicator's look as tokens, so carlOS draws its line and dots and another Light app keeps a
   spinner.

## The order of the work

1. The component in Light (1–7 above), with its tests; carlOS pins the new Light.
2. The Browser's script and indicator, tried on the phone on a range of sites (a news site, a long
   article, a map, X, a canvas game).
3. Files, Photos and Music, then the Store and Games.

## Decided

- **Phone mode only** for now: a desktop, touchscreen or not, refreshes with F5 and the command.
- **A pull in the Browser is a normal reload**, as Chrome on Android does, not one that skips the
  cache.
