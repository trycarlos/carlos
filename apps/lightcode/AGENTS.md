# Working in Lightcode

This app is JavaScript typed with JSDoc and checked by `light typecheck`; `light new web <name> --ts` starts the TypeScript variant.

A web app on `@lightstart/app`: the folders are the app, and light writes the wiring. `src/app.js` names the few choices, the controller and views live in their folders, and `src/routes.js` maps paths to view tags. `light` generates `.light/app.js` and `.light/main.js`; `index.html` loads `.light/main.js`.

## The folders

| Path | Holds |
|---|---|
| `src/app.js` | `defineApp({ name, host, base, scheme, root, theme, focusOnNavigate })`, the dev stand-in when no carlOS client is on the page (`installDevCarlos` and `createDevHost`), and `setResumeKey`/`clearResume` with the `resume` adapter |
| `src/controllers/<name>.js` | One controller, default-exported; the file name is its name |
| `src/views/<tag>.js` | One view, registering its tag; the file name is the tag |
| `src/lib/<name>.js` | Pure helpers with node tests: parsing, labels, grouping, routes and the send/answer bodies |
| `src/lib/dev.js` | The dev stand-in host and its fixtures, picked by `?state=<name>` or `setDevScenario` |
| `src/lib/icons.js` | Names drawn at run time, declared so the build writes their masks, and the verb/category icon maps |
| `src/routes.js` | `{ "/path": { name, title, view } }`; `/session/:computer/:key` sets both props on the view |
| `src/styles.css` | The generated components' stylesheet, then the app's rules scoped by tag |
| `check/sleep.json` | Steps `light carlos:check apps/lightcode --sleep` runs before comparing the woken app |
| `test/` | Tests run by `light test`: `*.browser.test.*` in headless Chromium, the rest under node |

There is no model, seed or locale folder: the data comes from the host API on every poll, and the
words are the app's own English strings.

## The host and the controller

`src/controllers/sessions.js` is a `Controller` subclass with signal fields (`@lightstart/light/controller/class`). It calls carlOS through `whenCarlos()`; in a tab opened on its own it uses `window.__lightcodeDev` instead. The host methods are `computer.computers`, `computer.sessions`, `computer.transcript`, `computer.send`, `computer.answer` and `apps.open` — level 9 under the `computer:sessions` permission (`docs/api/reference.md`). The list refreshes every 15 seconds (and when the `computer.sessions` occurrence fires); the open session's transcript polls every 2.5 seconds while working or waiting, every 10 seconds while idle and not at all once ended. Polling pauses on `app.paused` or `document.hidden` and refreshes at once on resume; `computer.computers` is called at start and after a pairing change, not every cycle.

The controller holds the signal state (computers, sessions, requests, transcript, errors, composer text, open rows and dismissal), while `src/lib/sessions.js` holds the pure parsing and formatting. Parse every host answer through the lib helpers instead of trusting its shape; a malformed computer, session, request or row is dropped, and an unknown field falls back to its empty value. The send and answer bodies are built in the lib (`answerBody`, `parseSendAnswer`, `parseAnswer`) so their `computer.*` shapes stay testable under node.

The dev stand-in in `src/lib/dev.js` must keep its answers in the level 9 `computer.*` shapes (`test/sessions.test.js` checks the keys exactly). When adding a state or fixture, add it to `dataFor`, say it in the README's state table, and keep `computer.send` and `computer.answer` changing the fixture state so the app can be tried end to end in a tab.

## Views

Views are `View.props(...)` subclasses whose `render()` returns an `html` template. Reading a signal in `render()` subscribes the view to it. The root chooses the wide two-pane layout (list and detail) above 600 px and the narrow one with `<app-container>` below it through `session.compact`; `lightcode-sessions` and `lightcode-session` draw into those panes. The session view reads the route's `computer` and `key` props, decodes them with `safeDecode`, calls `sessions.showSession` when they change, and calls `sessions.leaveSession` when it disconnects. Icons named only at run time (from the verb and category maps) are declared in `src/lib/icons.js`.

`src/styles.css` uses the `:where(<tag>, <tag> *)` scoping the other carlOS light apps use, so the rules stay with their view tags and the shell's components keep their own styles.

## Generated files

`.light/app.js`, `.light/main.js` and the manifest are written by `light app` (and by `serve`, `build` and `test` before they start). Never edit them, and never commit them: `.light/` is in `.gitignore` beside `.deployed/`.

## Scripts

| Command | Does |
|---|---|
| `pnpm dev` | `light serve --watch`: the app on the first free port from 3000, reloading on a change |
| `pnpm build` | `light build`: bundles into `bundle/` through `@carlos/build` and writes `files.json` |
| `pnpm test` | `light test test/*.test.*`: `*.browser.test.*` in headless Chromium, the rest under node |
| `pnpm test:e2e` | `node --test test/*.e2e.*`: builds the app and opens the built pages |
| `pnpm check` | `light check`: light's conventions over the sources |
| `pnpm lint` | `light lint`: eslint with the project's config |
| `pnpm typecheck` | `light typecheck`: `tsc --noEmit` over `src/`, `test/` and the generated `.light/` |
| `pnpm verify` | `light verify`: check, lint, typecheck and test in order |
| `light carlos:check apps/lightcode --sleep` | From the repository root: checks the record, API level, uses and bundle, then the sleep script |

Run `pnpm verify` before committing. Raise `version` in `app.json` on every change before rebuilding `bundle/`.

## Tests

`test/sessions.test.js` tests the lib on node only, including the dev stand-in's `computer.*` shapes and its send/answer mutations. `test/app.browser.test.js` opens the app with `openPage(manifest, { path })` from `@lightstart/app/web/test`, picks a state with `setDevScenario`, sets the window width through `innerWidth` and a `resize` event, then exercises the list, transcripts, waiting sheet and composer from the DOM; call `page.stop()` after each. Name a test that opens a page `*.browser.test.*`. The sleep check clicks a session from `/`; `focusOnNavigate` is false so that opening a session does not move focus to the view and the woken page compares equal.
