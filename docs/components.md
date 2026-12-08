# carlOS's components: the parts a person can replace

**Status: proposal, for review (2026-12-06).** Nothing here is built yet beyond what it names as
built. It is the plan for making the keyboard replaceable, and for every part after it.

A component is a part of the system that carlOS fills with one package at a time, chosen by the
person: the lock screen, the home, the keyboard, and the parts to come (the notifications, quick
settings, the call screen, the app switcher). Two exist already as packages, the lock screen and
the home, each grown on its own; the keyboard is built into the shell's page. This is the one model
all of them follow: how a component is defined, what the system keeps and what a package draws, how
a package talks to carlOS and to the apps, and how one is built, tried, shipped and replaced.

## Contents

- [What exists](#what-exists)
- [The model](#the-model)
- [What the system keeps](#what-the-system-keeps)
- [A component's contract](#a-components-contract)
- [Trust](#trust)
- [Building one](#building-one)
- [Choosing and replacing one](#choosing-and-replacing-one)
- [The keyboard](#the-keyboard)
- [The components to come](#the-components-to-come)
- [The order of the work](#the-order-of-the-work)
- [Open questions](#open-questions)

## What exists

The lock screen and the home are packages already, and they show most of the model working
(`apps/README.md`, ARCHITECTURE.md "The lock API" and "The home API"):

- **One record for every app.** A package is an `app.json` with a `kind` (`lockscreen`, `home`)
  and a field of its kind's own (`lock`, `home`: the themes it suggests, its options, its mark and
  preview).
- **A bundle at an origin of its own.** Built like a Light app (`build.sh`, `files.json`, a
  version), served at `http://<id>.apps.localhost:8471/`, opened in a controlled frame with a
  partition of its own.
- **A host API in a namespace of its kind.** `@lightstart/rpc` over `window.carlos.port`,
  reached through `@carlos/host`: requests (`lock.unlock`), values the system owns and mirrors
  (`lock.lines`, `home.apps`), occurrences it relays (`lock.wake`). A `lockscreen` may call only
  `lock.*` and `app.info`, a `home` only `home.*` and `app.info`, and no other kind either
  (`src/lib/host-api.js`, `refusal`).
- **The system keeps what must be right.** The shell owns locking and the PIN (a lock never sees a
  digit, and `lock.opened` only finishes an opening the shell granted); the shell decides which
  apps a home lists and how their marks are drawn.
- **A fallback.** A lock that has not said `lock.shown` within 3 s of the screen being on gives way
  to the shell's own lock.
- **Looks never bring colours.** A package draws with the theme it is given.
- **Shipped with carlOS, chosen in Settings.** The system's packages are built into the release
  (`--system-apps`); Settings › Look picks one per kind and its options; the address bar tries one
  without saving (`?lock=`, `?home=`).

What is missing is the part they share, written once: each kind has its own controller, its own
frame host, its own fallback rule and its own corner of the host API, and the keyboard has none of
it.

## The model

- **A component** is a slot the system defines: its name (`lock`, `home`, `keyboard`), what it is
  for, its contract, what the system keeps, its fallback, and the budgets a package must meet.
  carlOS defines the components; a package cannot invent one.
- **A package** fills one component. Its record's `kind` is the component's name, and its
  component field carries what the system needs before running it (the themes it suggests, its
  options, a preview, for a keyboard its layouts). It is a bundle like a Light app, versioned,
  listed in the catalogue or shipped with carlOS.
- **One at a time.** Each component has one package chosen, per screen size where that matters (a
  phone's home and a desktop's need not be the same). The chosen package is the only one running
  in that slot.
- **The contract** is the component's namespace in the host API, versioned: the requests a package
  may make, the values the system mirrors to it, the occurrences it relays, and what the package
  must say back (that it is shown, how much room it takes).
- **The fallback** is a small built-in version of the component in the shell, which always works.
  The system switches to it when the package fails its health check, and it is what a broken
  install, a crash or a bad update leaves the person with: never a screen they cannot get past.

## What the system keeps

The line between system and package is the design's centre: a package draws and interprets touch;
the system keeps everything that must stay right whatever package is chosen.

| Component | The package | The system |
|---|---|---|
| Lock | The face, its gesture, what it shows of what waits | Locking, the PIN and its keypad, what the lock may show (privacy), when it opens |
| Home | The layout, how apps and lines are drawn, its own options | Which apps exist and their marks, opening them, search |
| Keyboard | The keys and layouts, gestures, the strip of suggestions, what a key means | Sending text into the field, the field's focus, showing and hiding, what the field is (a password, a number), whether text may be learned |

The keyboard's row is the lesson of the bugs fixed in 0.2.0-r6: getting text into a field (a site
in a frame, a tab, the shell's own page) was tangled into the keyboard, and failed after the first
key. Delivering text is the system's job, done once, the same for every keyboard.

## A component's contract

Every contract has the same shape, so the host, the client library and the tests are one each:

- **`<component>.info`**: what the package needs to draw: the theme with the looks' typeface, its
  options as chosen, the screen's size class and the room the bars take. Mirrored: pushed again
  when any of it changes.
- **Values** the system owns and mirrors (`lock.lines`, `home.apps`, `keyboard.field`).
- **Occurrences** the system relays (`lock.wake`, `keyboard.show`).
- **Requests** the package makes (`lock.unlock`, `home.open`, `keyboard.type`), each with its
  arguments checked by the host before anything acts on them.
- **`<component>.shown`**: the package's first frame is drawn. The health check counts only while
  the screen is on (the lock's lesson, 0.2.0-r2): a package is given its time once it can draw.
- **A version.** The record says which version of the contract it speaks
  (`"api": { "keyboard": 1 }`); carlOS serves the versions it supports and refuses a package that
  needs a newer one, naming it, instead of running it half-working.

What a package may call stays as today: its own component's namespace and `app.info`, nothing
else, and no other kind may call it. A component that needs something beyond its slot (a home
that shows the weather) asks for it through its own contract, so the system decides what each
component sees.

## Trust

Components are trusted more than apps by what they see, so they get less, not more:

- **No network by default.** A component's frame reaches only its own origin. A keyboard sees
  every character typed, passwords included; a lock sees what waits; neither has a reason to talk
  to a server. A component that needs the network (a home's weather from its own service) names
  the hosts in its record, the person sees them when choosing it, and the frame reaches only
  those. This needs request blocking in a component's partition (today host blocking runs in the
  Browser's frames only: ARCHITECTURE.md, Next).
- **Secrets stay with the system.** The PIN never reaches a lock. A keyboard is told when the
  field is a password: it shows no suggestions, learns nothing, and keeps no history of it. Saved
  logins are the system's too (docs/passwords.md): the strip is given their usernames, never their
  passwords, and a fill happens in the frame, not the keyboard.
- **Its storage is its own.** A partition per package; uninstalling removes it.
- **Third-party components are reviewed.** The catalogue's components are read before they are
  listed, as an adapter is today, and signed with the package key once the catalogue is
  (ARCHITECTURE.md, Next, item 3). Sideloading one is a developer setting.

## Building one

A component package is made as a Light app is (`apps/README.md`, "Make a Light app"), with the
pieces every component shares:

- **`@carlos/host/<component>`**: the client for its contract, typed, with the values as signals
  (`@carlos/host` has the general client today; each component gets its module).
- **A stand-in carlOS** for working on it alone (`@carlos/host/dev`'s `installDevCarlos`, today
  for the lock and the home): open the built bundle from any static server, and it answers.
- **A conformance test** per component, which any package runs (`pnpm test:component`): it says
  `shown` in time, draws with the theme given, keeps to its namespace, fits the room it claims, and
  for a keyboard, types what each key says into a test field within the budget.
- **One screen, relative paths, no router**, so the bundle runs at its own origin on carlOS and
  under the page's own folder in a tab (`/locks/<id>/`, `/homes/<id>/`, `/keyboards/<id>/`).
- **Budgets** per component, measured on the phone: how soon its first frame, how much memory, and
  for a keyboard the time from a finger landing to the text in the field.

## Choosing and replacing one

- **Settings** has a page per component (Look holds the lock and the home today; Keyboard next),
  with the installed packages, each one's preview and options, and the fallback always listed.
- **The Store** lists components apart from apps, by component; installing one does not choose it.
- **Trying without saving**: the address bar's `?<component>=<id>` in a tab, as `?lock=` today.
- **A change takes effect at once**: the system starts the new package in its slot, waits for its
  `shown`, and only then retires the old one; if the new one fails, the old one stays.
- **Updates** come with carlOS for the system's own and through the Store for the others, with the
  previous version kept for a rollback (already kept for Light apps).

## The keyboard

The first component designed in full, and the first that is not a look: it is an input method.

### What the system does, for every keyboard

- **One way text reaches a field.** The page's fields, a tab's, a site's window, a Light app's:
  the same delivery (0.2.0-r6's `typeCode`: the key's events, the edit at the caret, the input
  event, in the field's own frame), not tied to which element has the focus. The shell's own
  fields move to it too, off CDP's `Input.insertText`, which only reached what had the focus.
- **The field, described.** What the keyboard needs to know, from the field itself: its kind
  (text, password, email, number, phone, URL, search, from `type` and `inputmode`), whether it
  takes digits (a number, a phone number, or a PIN: a password with `inputmode="numeric"`, which
  opens on the number pad), the label of Enter (`enterkeyhint`: go, search, send, next, done),
  whether to capitalise (`autocapitalize`) and correct (`autocorrect`, `spellcheck`; never in a
  password), the word before the caret, and whether the field is empty. Mirrored as
  `keyboard.field`. Saved logins go only to carlOS's own keyboard's strip; a package gets none.
- **Showing and hiding**: the keyboard follows the focus (a field in a frame a moment late, so
  moving between fields does not drop it), the back gesture hides it, the room it takes is given
  to the app above it.
- **Suggestions' source**: a word list per language and what the person typed, learned only
  outside passwords and stored with the system; a keyboard asks for suggestions, it does not have
  to carry its own dictionary (it may).

### The contract, version 1

| | |
|---|---|
| `keyboard.info` | The theme and typeface, the person's languages and layout choices, the size class |
| `keyboard.field` (value) | The focused field as above; null when none |
| `keyboard.show`, `keyboard.hide` (occurrences) | The system shows or hides the keyboard |
| `keyboard.type(text)` | Text at the caret (a character, a word, an emoji) |
| `keyboard.key(name)` | `Backspace`, `Enter`, `ArrowLeft`, `ArrowRight` in version 1; `ArrowUp`, `ArrowDown`, `Home`, `End`, `Tab` to come |
| `keyboard.replace(before, text)` | The word before the caret replaced (a suggestion, a correction) |
| `keyboard.suggest(word)` | Up to three suggestions for the word being typed; none in a password |
| `keyboard.height(px)` | The room it takes, so the app above it is given the rest |
| `keyboard.shown` | Its first frame is drawn |

### What a good base keyboard needs

carlOS's own keyboard becomes the first package (`apps/keyboard-carlos`), built from the shell's
current views, and gains what a phone's keyboard needs and ours lacks:

- **Languages and layouts**: Portuguese (Brazil) first, with its accents on the long press and its
  word list; English; a layout switch on the space bar's long press.
- **Keys for the field**: a number pad for numbers and PINs, a phone pad for phone numbers, `@` and
  `.com` for email, `/` and `.com` for URLs, Enter labelled as the field asks.
- **Moving the caret**: a slide along the space bar moves it; a long press on Backspace deletes by
  word after a moment.
- **Correction**: the suggestion it is sure of applied at the space, undone by a Backspace right
  after.
- **Emoji**, on their own layer.
- **What works today and stays**: several fingers at once, the preview over a key, accents on the
  long press, the double space's full stop, shift's capital and its lock (which holds through the
  numbers and back).

### The fallback keyboard

A plain built-in keyboard in the shell: letters, numbers and symbols, Backspace, Enter, shift, no
suggestions. It shows when the chosen keyboard fails its check, and while a new one starts.

### Two kinds of keyboard package

Measured on the phone (measurements.md, 2026-12-06), a keyboard in a frame of its own costs a key
about 36 ms more than carlOS's keyboard in the shell's page: 60 ms from the lift to the text against
24, nearly all of it the touch reaching the frame's own renderer. A frame protects the person from a
package's code; a package with no code has nothing to be protected from. So a keyboard package is
one of two kinds, named in its record (`keyboard.mode`):

- **A layout** (`"layout"`, the usual): no code, only data in its bundle: `layout.json` (its name, the
  letters' three rows, the symbols' three rows, the letters a held key offers) and, if it has them,
  its word lists. The backend reads them from the bundle (64 KB for the layout, 2 MB a list, paths
  inside the bundle only), the page checks them (`lib/keyboard-layout.js`, a layout that does not fit
  refused whole), and carlOS's keyboard draws it in the shell's page, as fast as its own, with every
  field's kind, Enter, number pad, caret, accents and emoji. Português (ABNT2), `apps/keyboard-abnt2`,
  is the first, shipped as a system package.
- **A frame keyboard** (`"frame"`): its own page in the keyboard component's frame, for a keyboard that
  needs code of its own (a gesture, its own prediction), at the frame's cost a key, kept to its
  origin, speaking the contract above.

carlOS's own keyboard is the default layout (`DEFAULT_LAYOUT`) with carlOS's engine, in the page; it
is the fallback for both kinds. Settings › Keyboard chooses among them.

## The components to come

| Component | What a package would draw | What the system keeps |
|---|---|---|
| Notifications | The shade and how each notification looks | Which notifications exist, their actions, do-not-disturb |
| Quick settings | The panel's layout and tiles | What each switch does (Wi-Fi, mobile data, airplane mode) |
| Call screen | The incoming and ongoing call | Answering, hanging up, the audio route, the modem |
| App switcher | How open apps are shown and moved | Which apps are open, closing them |
| Search | The results' layout | What is searched and how |

Each comes when it is needed, defined the same way: its contract, its split, its fallback.

## The order of the work

Each step ends tested, measured where it claims something, and checked on the phone.

1. **This document, agreed.**
2. **The component machinery, once.** One registry in the shell for components: the chosen package
   per component and size, its frame and partition, the health check and the fallback, the
   contract's version check; the lock and the home moved onto it with no change a person sees.
   *Begun (2026-12-06):* the components are defined once (`src/lib/components.js`) and the lock and
   the home share one frame (`carlos-component-frame`) with one health check, counted only while
   the screen is on (the home's counted with it off, and a home that loaded with the screen off
   gave way to the tiles); the version check comes with the keyboard's contract (step 4), the
   choice per component stays in its controller (lock-look, home-look) until then.
3. **Text delivery and the field, for every keyboard.** The one delivery for every field, the
   shell's own included; the field described (`keyboard.field`); the current built-in keyboard
   using them. *Done (2026-12-06):* `attach/type.js`'s `typeInto` types a key into the focused
   field of the document it runs in, called directly in the shell's page and run as code in a
   frame's (Chromium's own input only when neither had a field); a field is described from its
   attributes (`describeField`: its kind, its Enter, how it capitalises, whether to suggest), a
   frame's field script sending them as its field takes the focus; the keyboard opens a number or
   a phone number on a number pad, labels Enter as the field asks, and suggests and learns nothing
   in a password, an address or a number.
4. **The keyboard's contract, measured.** `keyboard.*` in the host API and `@carlos/host/keyboard`;
   the current keyboard moved into `apps/keyboard-carlos` behind it; the touch-to-text time measured
   on the phone against today's. The decision on the frame's cost is made here.
   *Decided (2026-12-06):* a key costs about 36 ms more from a frame on the phone, so a keyboard
   package is a layout drawn in the page by default, a frame keyboard where it brings code ("Two
   kinds of keyboard package" above). *Built:* the keyboard is the third component (kind `keyboard`, its record naming the
   contract's version it speaks, refused when carlOS does not serve it); its contract version 1 is
   in the host API (`keyboard.info` and `keyboard.field` mirrored; `keyboard.type`, `keyboard.key`,
   `keyboard.height`, `keyboard.shown`, its keys unlogged); a chosen package shows in the keyboard's
   frame (`carlos-keyboard-package`), carlOS's own keys its fallback; measured on the laptop, a key
   costs about a millisecond more from a frame on the laptop and 36 ms on the phone
   (measurements.md); a layout keyboard's file read by the backend (`keyboardLayout`) and drawn by
   carlOS's keyboard; Português (ABNT2) the first layout package.
5. **The fallback keyboard and Settings › Keyboard.** *Done (2026-12-06):* carlOS's own keyboard is the
   fallback for a layout that does not fit and a frame keyboard that fails; Settings › Keyboard lists
   carlOS's own first and every keyboard package, and chooses one at a tap.
6. **The base keyboard's gaps**: Portuguese, the field's own keys, the caret on the space bar,
   correction, emoji. *Begun (2026-12-06), in carlOS's keyboard before it moves:* a slide along the
   space bar moves the caret a character every 14 px (a tap still types the space, on the finger's
   lift); @ beside the space bar in an email address, / in a web address; the space puts a word's
   accents back where the accented word is twenty times the commoner ("nao" to "não", never
   "esta" to "está"), and a Backspace right after takes them away and keeps the word as typed.
   Portuguese and English suggestions were there already; the emoji are a layer of their own,
   reached from the symbols' bottom row (32 of the most sent, in four rows).
7. **Request blocking in a component's partition** (no network by default), before any component
   that is not carlOS's own can be installed. *Done for carlOS's own hosts (2026-12-06):* a
   component's controlled frame reaches only its package's origin (`confineToOrigin`, the frame's
   request interceptor refusing every other http, https and socket request before it leaves, each
   host logged once); the lock's and the home's typeface and icons are on that origin already. The
   hosts a package may name in its record are to come with the first one that needs them.

## Open questions

- **A frame or the page for the keyboard**: settled by step 4's measurement: a layout in the page,
  a frame for a keyboard with code of its own.
- **Suggestions**: a system service every keyboard asks (proposed), or each keyboard its own?
- **Per size**: one package per component for the phone and another for the desktop, or one
  package that draws both?
- **Several at once**: a component is one package; does any part want several (a home's widgets,
  from different packages)?
- **Review**: who reads a third-party component before it is listed, and against what checklist?
