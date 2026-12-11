# Design system, tests and rules

## `design/system`

- **`tokens.mjs`** holds the seeds, the derived themes, the palette, the apps' tile colours, type, motion, springs and layout. `build.mjs` writes four outputs from it:
  - `design/system/tokens.css` and `tokens-day.css`, for the boards;
  - `shell/app/src/styles/tokens.css` (`shellCss`);
  - `shell/app/src/lib/themes.js` (`themesModule`).
- **The shell re-implements the derivation.** `shell/app/src/lib/theme.js` repeats `derive` and its colour maths ([apps-host.md](apps-host.md)) instead of importing them, so a change to the maths has to be made twice.
- **`kit.mjs`** draws the boards' UI as HTML strings:
  - `tile`, `pivots`, `navPane`, `commandBar`, `button`, `field`, `toggle`, `slider`, `progress`, `listRow`, `listHead`;
  - `window`, `taskbar`, `statusBar`, `navbar`, `notification`, `quickToggle`.

  These are the same pieces the shell's views draw, with their own CSS (`kitCss`). The boards and the shell can drift apart, and have: round one's navigation-bar changes were made in both.

### Target

- **One package holds the tokens and the colour maths.** It produces the Light theme objects (presets and derivation), the shell and the apps import it, and `build.mjs` writes the boards' CSS from it.
- **The boards use the real pieces.** They render `carlos-ui`'s tags, server-rendered in the board HTML or loaded as the components' module, and `kit.mjs` goes.

## Tests

- **The page (`shell/app/test`):**
  - 45 node test files of `lib/` and controller logic;
  - 10 browser test files: automation, home, host-api, installed, lock, power, settings-lock, shell, slots, store.
  - Most views have no test of their own. The parity tool (`scripts/parity.mjs`, 108 shots at two sizes and two themes) is what holds their look.
- **The backend (`shell/test`):** 30 test files, from per-service tests to CDP and IWA end-to-end runs (`app.test.ts` is 933 lines).
- **Tools:** `tools/shot.ts`, `memdump.ts`, `iwa-check.ts` and `keyboard-probe.ts` run the shell as the phone runs it, in headless Chromium.

### Gaps

- **No test that a backend write reaches the page.** Today's adapter is tested in node against the demo (`device-adapter.test.js`); the real bridge only in `app.test.ts`.
- **No test of the host protocol per transport.** `host-api.browser.test.js` has one case.
- **Parity covers only phone and desktop, one state each.** It doesn't cover sheets open, errors, empty states or long text.

## Project check rules (`shell/app/check/rules`)

- **Today, all errors:**
  - `controller-no-dom`;
  - `view-no-backend`;
  - `css-scoped-by-tag`;
  - `css-theme-tokens`.
- **To add as round two closes each area:**
  - no colour literal in CSS;
  - no `data-size` selector outside a tag's own stylesheet;
  - no `addEventListener` for pointer gestures in views (a mixin instead);
  - no collection method on the backend's `serve` table.
