# Working in Terminal

This app is JavaScript typed with JSDoc and checked by `light typecheck`. It is a web app on
`@lightstart/app`: `src/app.js` names the host, the theme, the root view and the resume key; the
controller and the view live in their folders; `light` generates `.light/app.js` and
`.light/main.js`, and `index.html` loads `.light/main.js`.

## The folders

| Path | Holds |
|---|---|
| `src/app.js` | `defineApp`, the theme, the dev stand-in and `setResumeKey`/`clearResume` before controllers bind |
| `src/controllers/terminal.js` | A `defineController` whose `session` prop is bound with `sync: { session: "resume" }` |
| `src/views/terminal-root.js` | The root view: xterm, FitAddon, the ResizeObserver and the events |
| `src/lib/terminal.js` | Pure helpers: `tokenOf`, `exitText`, `resumeSession`, `UNAVAILABLE` |
| `public/xterm/` | Vendored xterm and FitAddon, copied as they are; never edit, keep their licences |
| `src/styles.css` | The generated components' stylesheet, then xterm's and the window's rules |
| `test/` | `light test`: `*.browser.test.*` in headless Chromium, the rest under node |

The session id is state that survives sleep, so it is a prop with `sync: "resume"`. A field that is
not state (the xterm instance, the stops, the observer) is a view member made in `start()` and
given back in `stop()`. Do not close the session when the view disconnects: a disconnect is sleep,
and the next start attaches to the same pty.

The app registers the adapter in `src/app.js` with `registerAdapter("resume", resumeStorage)` and
sets the window's key from `app.info` before the controllers bind. `terminal.*` needs no adapter
of its own; the calls go through `@carlos/host`.

## Scripts

| Command | Does |
|---|---|
| `pnpm dev` | `light serve --watch` |
| `pnpm build` | `light build` into `.deployed/builds/<id>` |
| `pnpm test` | `light test test/*.test.*` |
| `pnpm check` | `light check` |
| `pnpm lint` | `light lint` |
| `pnpm typecheck` | `light typecheck` |
| `pnpm verify` | check, lint, typecheck and test in order |

Run `pnpm verify` before committing, then `sh build.sh`.
