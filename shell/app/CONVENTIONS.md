# The shell's conventions

carlOS's shell is a Light app, and it follows Light's conventions rather than its own:
`~/Projects/light/AGENTS.md` ("What light has", "Patterns an app keeps") and the package READMEs
are the reference, and `light/examples/tasks-web` is the shape to copy. Where Light has no answer
for something carlOS needs, Light is extended (an issue and a pull request there, then
`scripts/pin-light` here); carlOS does not grow a second way beside Light's.

`light check` holds these rules: Light's own, and the project's in `check/rules/`
(`carlos-os/…`, set in `package.json`'s `light.check.rules`).

## Where things go

| Piece | Folder | What it holds |
|---|---|---|
| Pure logic | `src/lib/<name>.js` | Data, maths, parsing, formatting: no DOM, no backend, no signals, tested under node (`test/<name>.test.js`) |
| Data | `src/models/<name>.js` | The page's name for a model of `@carlos/models` (`packages/carlos-models`), which declares every collection carlOS keeps once: the person's `setting` row in `main`, and tasks, contacts, messages, calls, photos, music and apps in `device`. The page is a worker app: the backend keeps the stores on carlOS (`src/connect.js`), the demo's worker (`src/worker.js`) in a tab; an action that is more than a row's write is `act(name, payload)` (`src/lib/actions.js`) |
| State and behaviour | `src/controllers/<name>.js` | A `Controller` subclass (`@lightstart/light/controller/class`) holding signals and the methods that change them, default-exporting one instance |
| Drawing | `src/views/<tag>.js` | A `View` subclass whose `render()` returns an `html` template; it registers its tag (`View.register("carlos-…", Class)`) |
| A view's DOM helper | `src/attach/<name>.js` | `attach*(host, …) => teardown`, which a view calls in `connected()` and `$own`s (gestures, transforms, frames), as Light's components keep `utils/long-press.js`; its maths stays in `src/lib/` |
| Shared behaviour of views | `src/mixins/<name>.js` | A `defineMixin` fragment used by two views or more (one host means it is that view's own code) |
| An app | `src/views/carlos-app-<id>.js` | The view `windows` draws inside the app's window (`lib/apps.js` names the apps); its parts are `carlos-<id>-<part>.js` |
| Styles | `src/styles/<area>.css` | The rules of the views of one area, every selector scoped through a view's tag, the phone size beside the rule it changes |
| carlOS's own tags | `packages/carlos-ui/<tag>/` (`@carlos/ui`) | A piece several views, the looks and Notes share that no `lc-*` is (`carlos-command-bar`, `carlos-sheet`, `carlos-tile`): a `defineComponent` with its own stylesheet and parts, listed in its `tags.json`; also the theme module (`theme/`) and what the looks share (`look/`) |
| The theme | `src/theme.js`, `@carlos/ui/theme/themes.js` (re-exported by `src/lib/themes.js`) | The carlOS theme as a Light theme object, generated from `design/system/tokens.mjs` |

## Data

- **A collection is a model.** A controller follows it with
  `rows = liveRows(this, model, () => query)` and writes through the model's api
  (`model.add`, `model.edit`, `model.remove`). It keeps no copy of the rows and refetches nothing by
  hand: the store announces every write, whoever made it.
- **The device's state is mirrored, not fetched.** The battery, the modem, the network, the radios,
  the volume, the brightness and the privacy choices are readings the backend owns
  (`@carlos/models/device.ts`); the `device` controller mirrors each one (`device.now(name)`, its
  error in `device.readings[name]`), `device.refresh(...)` asks for one again, and a change is one
  of the device's actions (`act("device.setVolume", ...)`), which answers once the reading holds it.
  Nothing polls them on the page.
- **Any other value the backend reports is a `resource()`** (`@lightstart/light/controller/resource`):
  the displays, the updates, the Wi-Fi networks. Its `value`, `pending` and `error` replace
  hand-made `x` / `xError` / `xBusy` signals; `invalidateOn` (a backend event) or `refresh()` keeps
  it current.
- **The person's choices are the `setting` row**, owned by the `preferences` controller: the others
  read its signals and call its methods. Structured choices are `T.object()` fields, not JSON in a
  string.
- **The backend:** `import { backend } from "../lib/backend/index.js"`, then
  `await backend().call.<method>(...)` for an action that is not a model write, a carlOS action or
  a device action; the methods and their shapes are `shell/contract.ts`'s `Api`. It asks on the
  models' channel (the backend on carlOS, the demo's worker elsewhere), and `backend().on(name)`
  hears the events relayed on it (`src/lib/backend/events.js`). Only controllers reach the backend;
  a view never does.

## State and events

- **State is a signal; an occurrence is an event.** What a view or a controller reads now is a
  signal (`signal`, `computed`). Something that happens once and must be delivered (a key pressed,
  a screenshot taken) is `event<T>()` from `@lightstart/light/signals`, or the backend's own event:
  `this.$own(backend().on("<name>", fn))`, typed by the contract's `Events`. Never fire a "changed"
  callback beside a signal.
- **Controllers never touch the DOM.** No `document`, `window`, listeners, classes or styles in a
  controller: the view that draws the thing binds it. Document-level attributes (the theme's
  classes, `data-front`, the wallpaper) are bound by `carlos-root`.
- **Other areas:** open an app with `windows.open("<id>")`; Back inside an app with
  `this.$own(windows.onBack("<id>", () => /* took it? */ true))`; an overlay that Back, Home or
  Escape closes registers a layer with `navigation.layer({ priority: LAYER.<name>, back, home })`.
- **Timers and subscriptions are owned:** `this.$own(() => clearInterval(id))`.

## Views

- **Light's components first, then `@carlos/ui`'s.** Use an `lc-*` tag wherever it is the same
  control: `lc-setting-row`, `lc-switch`, `lc-slider`, `lc-button`, `lc-segmented` (`.pivots`),
  `lc-input`, `lc-search`, `lc-textarea`, `lc-list-row`, `lc-empty-state`, `lc-modal`, `lc-icon`, …
  The carlOS theme dresses them through its `lc` groups (`@carlos/ui/theme/theme.js`
  `lightThemeOf`); nothing restyles a component by writing CSS around it. A carlOS piece no `lc-*`
  is comes from `@carlos/ui` (`carlos-command-bar`, `carlos-sheet`, `carlos-tile`), and a view sets
  its `--carlos-<tag>-*` variables rather than reaching into its parts. A view writes the tag and
  imports nothing. When a component is short of what carlOS needs, Light or `@carlos/ui` grows it.
- **Props.** A view used in more than one place declares its props with `View.props({ … })` or `T`
  descriptors, and its parent passes them (`.prop=${value}`, `?flag=${bool}`). It does not look its
  data up in a controller by an id it was handed.
- **News to the parent** goes through `this.$emit("<tag>-<what>", detail)` on a reusable view; an
  app's own screen calls its controller's methods.
- **No DOM by hand.** Bind with the template (`@event`, `.prop`, `?attr`, `class=`, `style=`);
  reach an element with `this.$(selector)`; listen with `this.$on`; a gesture or a key is a mixin,
  Light's first (`withPointerDrag`, `withSwipeThreshold`, `withKeyTap`, `withResize`,
  `withOverlay`, `withEscapeKey`, `withClickOutside` from `@lightstart/components/mixins`). A view
  takes mixins through `View.createClass("<tag>", { mixins: [...] }, Props)`, and its own
  `connected`, `disconnected` and `updated` then run only with `static $methodHooks = true`. A
  listener added in `connected()` is named and its removal `$own`ed.
- **A view stays under 250 lines** (`carlos-os/view-max-lines`): a bigger screen is split into
  part views (`carlos-<id>-<part>`) with props and `$emit`. A part that only groups markup inside its
  parent's layout is `display: contents`.
- **No browser globals in a render**: `env` (`@lightstart/light/env`) has the viewport, the
  breakpoint and the scheme.
- No `innerHTML`, no `createElement`: a tag chosen at run time is `element(tag)`; a list whose order
  changes is `items.map(...)` with `key(id, ...)`.
- **Icons:** `<lc-icon name="<name>"></lc-icon>`, the names are the files in `icons/`.

## CSS and the theme

- **Colours and shapes come from the theme, under Light's names.** A theme is a Light theme object
  (`@carlos/ui/theme/theme.js` `lightThemeOf`, re-exported by `lib/theme.js`, from the presets
  `design/system/tokens.mjs` writes into `@carlos/ui/theme/themes.js`); `src/theme.js` is the first paint (`defineApp({ theme })`) and `carlos-root`
  applies the person's with `applyTheme` and `applyScheme`. Nothing writes colours to `:root` by hand.

  | Was | Light's name |
  |---|---|
  | `--ground`, `--scrim` | `--canvas-background`, `--canvas-backdrop` |
  | `--text`, `--text2`, `--text3`, `--accent-text` | `--text-color`, `--text-secondary`, `--text-muted`, `--text-accent` |
  | `--accent`, `--on-accent`, `--accent-soft` | `--color-primary`, `--color-on-primary`, `--color-primary-soft` |
  | `--bar`, `--pane`, `--surface`, `--chrome`, `--raised`, `--field`, `--hover` | `--color-bar`, `--color-pane`, … `--color-hover` |
  | `--secure`, `--warning`, `--danger` | `--color-success`, `--color-warning`, `--color-danger` |
  | the palette (`--cobalt`, …) and the apps' tiles (`--app-browser`, …) | `--color-cobalt`, …, `--color-app-browser`, … |
  | `--shadow1` … `--shadow4` | `--shadow-1` … `--shadow-4` |
  | `--font`, `--mono`, `--type-<role>`, `--track-<role>` | `--font-family-base`, `--font-mono`, `--font-<role>`, `--font-<role>-tracking` |
  | `--s1` … `--s8` | `--spacing-1` … `--spacing-8` |
  | the layout's sizes (`--navbar-clear`, `--margin`, …) | `--layout-navbar-clear`, `--layout-margin`, … |
  | `--motion-*` | `--motion-*` (Light's group; `--motion-press-scale` where Light's `--motion-press` is a button's translate) |

  The static values (type, layout, spacing, motion) are `src/styles/tokens.css`, generated by
  `design/system/build.mjs`. A view's own value is `--carlos-<name>` (`--carlos-lock-ink`,
  `--carlos-wallpaper`). `carlos-os/css-theme-tokens` holds this; a vendored stylesheet (an
  `@license` header) is left alone.
- **A colour is a name, never a literal on a property** (`carlos-os/css-no-colour-literal`, over the
  shell's sheets, `@carlos/ui`'s and the carlOS apps'). A colour that stands for a theme role is
  that role; one fixed by design (over media, a scrim, a shadow) is a custom property declared
  once, on its area (`--carlos-<area>-*`) or, when several areas share it, on `carlos-root`
  (`--carlos-on-colour`, `--carlos-on-colour-dark`, `--carlos-on-media`, `--carlos-media-ground`,
  `--carlos-on-media-shadow`, `--carlos-on-media-shade`).
- **No `!important`** unless the line ends with `/* important: <reason> */`
  (`carlos-os/css-no-important`): it is for an inline style or a vendored rule a selector cannot
  beat.
- **The phone size sits beside the rule it changes**, in the same stylesheet, under
  `:where(html)[data-size="compact"]`; a tag of `@carlos/ui` keys on `[data-size="compact"]` on any ancestor.
  Code never selects on the size (`carlos-os/js-no-size-selector`): it reads `system.size`.
- **Every top-level selector is scoped through its view's tag**, `:where(carlos-thing) …`, as Light's
  components are. A part is named by its tag (`part="carlos-thing-body"`) and selected as
  `& [part~=carlos-thing-body]`.

## Comments and types

- Light's lint allows JSDoc on a module header and on exported symbols, and type JSDoc (`@param`,
  `@returns`, `@type`, `@typedef`, `@import`) anywhere. No `//` comments and no prose JSDoc on inner
  functions: names carry the meaning, and what must be kept goes in the module header.
- The app is JavaScript checked by `light typecheck` with `strict`: type every parameter and every
  signal. No `any`.

## Checking your work

From `shell/app/`:

```bash
pnpm verify                     # light check, lint, typecheck and the tests
node scripts/parity.mjs capture /tmp/parity-now
node scripts/parity.mjs compare <baseline> /tmp/parity-now
```

The parity run compares every surface with a baseline at a phone's size (390 × 844) and a
desktop's, in two themes; a change that is not meant to change the look leaves it identical.
