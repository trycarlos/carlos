# carlOS: the design language

One operating system on a phone, a tablet and a desktop. This file is the anchor: every screen in
`design/` and every view in `shell/` follows it, and a change to the language starts here.
`design/system/tokens.mjs` holds the values it names; the canvases draw it.

## Principles

1. **One OS, three sizes.** Every concept exists at every size. A size changes density and
   placement, never names, order or behaviour: Files has the same places, in the same order,
   with the same words, on a phone and on a desktop.
2. **Content first, chrome last.** Words, pictures and the page carry the interface. Chrome is
   solid, flat and quiet, and gets out of the way of the web.
3. **Square and solid.** Square corners, solid colours, no gradients on anything the system
   draws. No outlines and no hairline borders: areas part by a change of surface, and only what
   floats above another surface has a shadow.
4. **Type is the hierarchy.** A place is named in big, light words (Start, a pivot, a title); a
   label is a small capital eyebrow. Weight and size do the work borders and boxes would do.
5. **Live and honest.** A tile shows its app's real state. Nothing is drawn that the system cannot
   back: no Wi-Fi icon without Wi-Fi data, no battery without a battery.
6. **The web is the platform.** The browser is a first-class app, a site can be pinned beside the
   apps, and every app is a page of the same engine.
7. **Calm security.** The system is sealed and says so plainly. A site gets nothing until the
   person allows it; what was blocked is counted, quietly.

## Size classes

| Class | Width | Devices | Baseline |
|---|---|---|---|
| Compact | under 600 px | phones | 390 × 844 |
| Medium | 600 to 1199 px | tablets, small windows | 1024 × 768 |
| Expanded | 1200 px and up | laptops, desktops | 1920 × 1200 |

A window on the desktop takes the class of its own width, not the screen's: a narrow Files window
lays itself out as Medium.

## The concepts, at each size

Each row is one concept. The words in its first column are the names used in code, in the shell
and in these documents.

| Concept | Compact | Medium | Expanded |
|---|---|---|---|
| **Start**: the home, the apps, pinned sites | The home screen, the layout's home: Mustache's lines and apps as words, or Metro's tiles in four columns; the dock of four under it: Phone, the Browser, Messages, Camera | Full screen, groups of tiles scrolling across | A panel over the desktop: all apps by letter on the left, the groups of tiles on the right |
| **Tile**: an app, a site or a live thing on Start | 1×1, 2×1, 2×2 of a unit a quarter of the width | Same sizes, unit 120 px | Same sizes, unit 92 px in Start |
| **System bar**: time, status, the way home | Status bar on top; the navigation bar floating over the app at the bottom: Apps, Home, Back | Status bar on top, taskbar at the bottom | The taskbar: Start, search, running apps, the tray, the clock |
| **Search**: apps, files, the web, a question, a request, one field (Search or ask) | Search on the navigation bar | The field in the taskbar | The field in the taskbar |
| **App**: one surface an app fills | Full screen | Full screen, or half beside another | A window: title bar, caption buttons, moved and resized |
| **Places**: an app's top-level sections | Pivots: big words across the top, swiped | Pivots, or the nav pane in landscape | The nav pane on the left |
| **Commands**: what acts on the selection | The command bar at the bottom: up to four circles with labels, then More | The command bar at the bottom | A row of flat labelled buttons under the title |
| **Flyout**: a panel from a control | A sheet up from the bottom | Anchored to its control | Anchored to its control |
| **Quick settings and notifications** | Pulled down from the top | Pulled down, or from the tray | A flyout from the tray |
| **Notification**: a thing that happened in an app | A banner from the top | A banner from the top | A toast from the tray |
| **Dialog**: a question that blocks | Full width at the bottom | Centred, 480 px | Centred, 480 px |
| **Switching apps** | One app at a time; the switcher from the navigation bar's Apps | Two side by side, the switcher | Windows, the taskbar |
| **The browser's address** | At the bottom, under the thumb | At the top | At the top, under the tabs |
| **The browser's tabs** | A page of tab cards, behind the counter | A strip at the top | A strip in the title bar |
| **Installed web app**: a site or PWA from the store, an app of its own | Full screen, its own card in the switcher, no address bar; its tile on Start | Same | A window of its own, no tabs or address |
| **Store**: web apps from a catalogue reviewed in the open | Pivots discover, categories, installed; an app's page; Install as a sheet | Same, pivots or the nav pane | The same places in the nav pane; Install as a dialog |

## The navigation bar (Compact)

The way around a phone, three buttons in a bar that floats over the app at the bottom, in the
order Windows Phone had them:

- **Back** (left) goes back one step: it closes the keyboard, a sheet, the switcher or the tabs page
  first; then the app's own last step (the browser's page, Files' folder, a Settings page); at an
  app's first screen it goes to Start. **Held**, it opens the switcher, the running apps as cards.
- **The mustache** (middle), carlOS's mark, puts every app away and shows Start. **Tapped twice**,
  it opens the switcher too.
- **Search** (right) opens Search: an address, an app, a question or a request, every app listed
  under the field. It is the only search on the phone; Start has no field of its own.

A swipe up from the bar opens the switcher as well, for a thumb already at the bottom. The bar is
transparent, as on Android: only its three icons over whatever is behind them; no surface. It sits
6 px above the bottom edge, 48 px tall, as Android's does, its three buttons sharing its width 12 px in
from either side; Settings › Display › Navigation buttons can gather them into a centred group
240 px wide instead. A finger landing on one gives a short vibration on carlOS. **Apps run edge to edge**: an app fills the
screen to the bottom and the bar floats over its content, which scrolls on behind the buttons; a
list ends with the bar's room (`--navbar-clear`, 62 px) so its last row can come up above them,
and fixed bottom controls (a command bar, a player) sit just above the bar. The buttons read over
a soft scrim: the theme's ink over a gradient of the app's ground. A site does not run to the
edge: its own bottom bar (tabs, a message field) would sit under the buttons, so it ends above the
bar, whose buttons are white on a black band, as Android draws apps that are not edge to edge.
While the keyboard is up, the bar sits under the keyboard and Back shows a triangle pointing down, in the accent: it closes the keyboard. Each
button is a 44 px target at least, an icon only, with its name for screen readers ("Back, hold for
the switcher", "Start", "Search"). Back is a solid triangle pointing left; the mustache is drawn a
little larger than the others (30 px against 22), as the one mark on the bar; Search is the
magnifier.

## The bars take the app's colour (Compact)

The status bar belongs to the app in front, so the screen reads as the app from edge to edge. Its
colour is **declared, never read from the screen**: a shell app's `--app-top` (its ground by
default, the background its styles give its root), an installed site's colour (its `theme-color`),
else the theme's bar colour. Over a shell app the text and icons are the theme's ink; over a site
they turn dark (#14161c) on a light colour and white on a dark one, by the colour's luminance, so
the time and the battery stay readable on any site. On Start, the lock screen, quick settings and
the switcher it stays transparent, in the theme's ink. At the bottom there is nothing to colour:
the app runs on under the navigation bar, whose scrim is its `--app-end` (its ground by default).

## Scrolling (Compact)

Nothing draws a scrollbar on a phone: a list moves under the finger, and the shell's own pages
hide theirs. Websites get Chromium's overlay scrollbars, a thin mark that shows only while the page
moves. Start fits the screen and doesn't scroll: what doesn't fit is in all apps (a swipe to the
left, or the field's list), or in its own app (Tasks holds the projects that aren't on Start). The desktop keeps thin
scrollbars, since a pointer needs them.

## The status bar (Compact)

44 px tall, 16 px in from the sides, 600 14 px: the time on the left as HH:MM (08:56, not 8:56);
on the right, in this order, only what the system can back: the mobile signal as four bars with the
network type (4G) beside them, Wi-Fi, a moon while Do not disturb is on, a bolt before the
percentage while the battery charges, and the battery's percentage and gauge. Pulled down (or
tapped), it opens quick settings. On the lock screen it leaves the time
out: the lock's own clock says it.

## Layout

- **Unit:** 4 px. Spacing steps: 4, 8, 12, 16, 24, 32, 48, 64.
- **Margins:** 16 px Compact, 24 px Medium, 32 px Expanded (inside a window, 24).
- **Tiles:** a gap of 6 px; a 1×1 tile is square; text sits 8 px from its bottom-left corner,
  a count at its bottom-right.
- **Touch targets:** 44 px at least on Compact and Medium; 32 px with a pointer.
- **Rows:** a list row is 44 px with a pointer, 56 px on touch; a rich row (a file with its
  kind and date) is 64 px on touch.

## Colour

- **Themes.** One theme colours the whole system: the lock, the home, the bars, the keypad, the boot
  layer and every app's page. A theme is a seed: a ground, an ink, an accent, light or dark, and
  optionally the apps' tile colours. Every role is derived from it (`tokens.mjs` `derive`): the
  surfaces step from the ground toward the ink (bar, pane, surface, chrome, raised, hover), the
  field sinks below the ground, and the second and third text steps dim the ink only as far as
  4.5:1 and 3:1 on the ground allow. Presets: Cobalt (a phone's default, the boot splash's cobalt
  and cream), Palette (the website's teal, espresso and frosted red, the tiles recoloured), Night,
  Day, Forest, Crimson, Graphite, Plum. Night and Day keep their hand-tuned roles.
- **The second colour.** What comes up over the ground — sheets and dialogs, notifications, quick
  settings, menus — takes a second colour of its own, chosen in Settings › Look as Calm or Bold.
  Calm is a warm neutral whatever the theme: espresso `#2a2320` on a dark ground, warm paper
  `#fbf7ef` on a light one. Bold swaps the theme's two colours, the ink becoming the layer, except
  on a near-black ground (Night's), where the ink would glare and the accent stands in. The layer's
  roles derive from the theme's (`layerRoles`): its text is the ink when it reads at 4.5:1, else
  the ground, a dark ink or the paper; its primary button is the ground when it reads at 3:1, else
  the accent, else one of those, with the text that reads best on it.
- **Accent:** the theme's. It marks the one thing that matters on a screen: the selection, the
  primary button, the active place; the text on it is the ground when that reads, else white or
  black.
- **App colours:** each app owns one solid colour from the palette, used for its tile, its icon
  and nothing else in the system (Browser cobalt, Files amber, Music magenta, Settings steel,
  Terminal night, Notes violet, Photos emerald, Messages teal). A theme may recolour the palette
  (Palette maps it to its five colours). Inside its own window an app may use its colour as its
  accent.
- **The contrast rule.** Body text 4.5:1 at least against what it sits on; large text and icons
  3:1; every preset is checked. An app's mark whose colour is too close to the ground to be told apart
  (ΔE under 30: the hue counts as well as the lightness) keeps a square in a tone of the ground,
  55% of the way to the ink, its glyph in what reads on it (the Browser on Cobalt, the Store on
  Palette): every app keeps its square, in the theme's own family.
- **Looks never bring colours.** A lock screen or a home draws only with the theme it is given; it
  may suggest a theme, never impose one.

## Layouts

A layout is a lock screen and a home that belong together, chosen in Settings › Look beside the
theme: **Mustache** (the mustache lock, the home of lines and words), **Metro** (Glance and the
tiles), **Android** to come. A lock or a home can be picked apart from the layout. The status bar,
the navigation bar, quick settings, the switcher and the apps are the same in every layout; a
layout's own settings (Mustache's home layout and app marks, Metro's tile style and background)
live with it.

## Type

Selawik, Microsoft's open twin of Segoe UI (OFL, in `design/assets/fonts`), for Latin, Greek and
Cyrillic, in the weights it has: Light 300, Semilight 350, Regular, Semibold, Bold. Segoe UI
itself where a machine has it. Noto Sans for every other script (it ships with the system and
covers every script the font packs add).

| Role | Compact | Expanded | Weight |
|---|---|---|---|
| Display (Start, the lock clock) | 56 | 64 | 300 |
| Headline (a pivot, a page title) | 34 | 42 | 300 |
| Title (a section, a dialog) | 20 | 22 | 350 |
| Body | 15 | 14 | 400 |
| Label (a button, a tile's name) | 13 | 13 | 400, 600 for a primary button |
| Caption (a row's second line) | 12 | 12 | 400 |
| Eyebrow (an app's name over its pivots, a group) | 11, capitals, +0.14em | 11 | 600 |

Pivots and page titles are lowercase words; names of things keep their own case.

## Elevation

Nothing is outlined. Height is shown by a shadow, and only floating things have one:

| Level | What | Shadow |
|---|---|---|
| 0 | Anything inside a surface: rows, tiles, panes | none |
| 1 | The taskbar, the command bar over content | a soft shadow upward |
| 2 | Windows | wide and deep |
| 3 | Flyouts, menus, the Start panel | tighter, darker |
| 4 | Dialogs, over a scrim | the deepest |

On Night a shadow barely shows against the dark ground, so a floating surface is also one step
lighter than what it floats over: bar, then surface, then chrome, then raised.

## States

- **Hover** (a pointer only): the surface steps up one level of lightness.
- **Pressed:** the element sinks, scale 0.97, for 100 ms.
- **Focus:** a 2 px ring in the accent, 2 px outside the element. It is the one outline the system
  draws, and it shows for the keyboard only.
- **Selected:** in a list, the accent at 20% behind the row and a 4 px accent bar at its start; on
  an item or a tile, an accent frame inside its edge and a check in the corner.
- **Disabled:** 40% opacity, no hover.

## Motion

Things move to say where they come from and where they go. The values are `motion` and `springs`
in `tokens.mjs`; `MOTION.md` is the plan that builds them into the shell.

- **Origin.** A thing grows out of what was touched and goes back into it: an app from its tile,
  a sheet from its edge, a menu from its button, a photo from its thumbnail. A surface with no
  one origin slides 24 px from its side and fades in.
- **Continuity.** What is on both sides of a change moves instead of being replaced: a tile's
  colour becomes the app's background, a thumbnail becomes the photo.
- **The finger leads.** A gesture moves its surface with the finger while it is down; on release,
  the distance and the speed decide whether it completes or goes back, and a spring takes over
  at the finger's speed.
- **Uncovered, not slid.** Quick settings keeps its content fixed from the top of the screen: a
  pull from the status bar moves only its bottom edge down, and a release rests it on the bottom of
  the toggles, the bottom of the sliders, or fully open, so a row is never cut. A flick down opens
  fully and a flick up closes; a push inside the panel moves the same edge back up.
- **Interruptible.** Any movement can be grabbed or reversed half way. Nothing waits for an
  animation to end before it takes input.
- **Order in groups.** A list or a grid arrives in a cascade, 20 ms apart, the first eight in
  turn and the rest with the eighth.
- **Calm at rest.** Movement answers the person. Only live tiles move by themselves: they turn
  over to show new content, one at a time, at most every few seconds, never while scrolling.

Timings: a state change 150 ms; entering 250 ms ease-out, leaving 150 ms ease-in; a page 300 ms;
an element crossing the screen 350 ms ease-in-out; a tile turning 600 ms. After a gesture,
`snappy` for small things (a sheet, the keyboard), `smooth` for whole screens (an app, the
switcher), `bouncy` only for play (a tile pressed and let go). Only transform, opacity and clip
animate. With reduced motion set, everything cross-fades at the same timings.

## Icons

A stroked set on a 24 px grid, 1.8 px lines with round ends, one colour, drawn by the system (no
icon font, no network). An app's icon is its glyph in white on its colour, a square tile; at 32 px
and below the glyph takes half the tile.

## Words

- Short and plain. Sentence case for everything except names. No exclamation marks.
- Say what happened and what to do: "Could not rename: a file named notes.md is already here."
- Name things the same everywhere: a Download is a download in the browser, in Files and in a
  notification.

## Implementation

- `design/system/tokens.mjs` is the one source of every value above. Its build writes
  `design/system/tokens.css` for the canvases, `shell/app/src/styles/tokens.css` (the shell's static
  values: type, layout, spacing, motion) and `packages/carlos-ui/theme/themes.js` (every theme as data). The
  shell applies a theme as a Light theme object, so its pages and Light's components read the
  roles under Light's names: the ground is `--canvas-background`, text `--text-color`,
  `--text-secondary`, `--text-muted`, the accent `--color-primary`, the surfaces and the palette
  `--color-*`, the type roles `--font-<role>`, the layout `--layout-*`
  (`shell/app/CONVENTIONS.md` maps each). The canvases keep the short names (`--ground`, `--text2`)
  in `design/system/tokens.css`. None of these files is edited by hand.
- `@carlos/ui` (`packages/carlos-ui`) is where the shell, the looks and Notes take the pieces they
  share: the theme module, carlOS's own tags (`carlos-command-bar`, `carlos-sheet`, `carlos-tile`)
  and the look's words, faces and music; Light's `lc-*` tags, dressed by the theme, are the rest.
- `design/system/kit.mjs` draws the components the canvases compose; each one names the shell
  view (or `lc-*` component) that implements it, so a screen and its code use the same pieces.
- A new screen belongs to a band in its canvas, with a note when it decides something.
