# carlOS's interface

The page carlOS shows: the lock screen, Start with its live tiles, search, the apps (Browser, Messages, Phone, Music, Gallery, Camera, Files, Tasks, Terminal, Settings), the keyboard and the first-use steps, at a phone's size and as a desktop. It is a [Light](https://github.com/alantriesagain/lightstart) app: models for the data it keeps, controllers for behaviour, views for the screen and `src/lib/` for pure logic.

The same build runs in three places:

- **On carlOS** (a phone or an image), served by the backend in [`../`](../backend/), which runs Chromium and answers the page over Light's desktop bridge (`system/backend/contract.ts` is the contract).
- **In a browser tab**, on the demo backend: `?backend=demo` (the default where there is no bridge) answers the same contract from `public/demo/`. [os.trycarlos.dev](https://os.trycarlos.dev) is this build.
- **In tests**, the same demo backend in headless Chromium.

The address takes arguments: `boot=fast`, `setup=skip` (start set up), `unlock=auto`, `theme`, `background`, `accent`, `open=<app>` and `onboarding` (`src/app.js` lists them).

## Start

```bash
pnpm install
pnpm dev
```

`pnpm dev` runs `light serve --watch` on the first free port from 3000 and reloads when a file changes.

| Script | Runs |
|---|---|
| `dev` | `light serve --watch` |
| `build` | `light build` into `.deployed/current` |
| `build:apps` | `light build --apps ../../apps`: refreshes the apps, locks, homes and keyboards under `public/` from the app folders beside the repository |
| `test` | `light test test/*.test.*`: `*.browser.test.*` in headless Chromium, the rest under node |
| `test:e2e` | builds the app, then opens the built pages in headless Chromium |
| `check` | `light check` |
| `lint` | `light lint`: eslint with the project's config |
| `typecheck` | `light typecheck`: `tsc --noEmit` over the sources, the tests and `.light/` |
| `verify` | `light verify`: check, lint, typecheck and test in order |

The browser tests need Chromium: `pnpm exec playwright install chromium`. Run `pnpm verify` before committing.

## Build

`pnpm build` writes the page to `.deployed/current`. `build.sh DIR` builds it and copies it to `DIR`: what the phone and the images carry, and what `website/scripts/deploy.sh` publishes at os.trycarlos.dev.

The page carries copies of apps in a tab: `public/apps/<id>/`, `public/locks/<id>/`, `public/homes/<id>/` and `public/keyboards/<id>/`, each a built bundle beside its `app.json`. `pnpm run build:apps` (`light build --apps ../../apps`) refreshes them from the app folders beside the repository before the page is built; a plain `pnpm build` uses the committed copies as they are, so it needs no app folders.

## Where things are

| Path | What |
|---|---|
| `src/app.js` | The app: its stores, its root view and the address's arguments |
| `src/lib/` | Pure logic, each module tested under node in `test/`; `host-routes.js` chooses each paired computer's home or internet route (probe, connect-only failover, learned origins) |
| `src/lib/backend/` | The backend: the phone's own over the bridge, or the demo in the tab |
| `src/controllers/` | One area each: the system, the lock, Start, windows and navigation, search, each app |
| `src/views/` | `carlos-root` and every screen, tile and app view |
| `src/models/setting.js` | The settings the page keeps itself (theme, background, font, first use) |
| `src/styles/` | The stylesheets, by area; `tokens.css` comes from `design/system` |
| `icons/` | The icons, drawn by `lc-icon` |
| `public/` | Wallpapers, fonts, the keyboard's word lists, the demo's data and media, each with its licence |
| `CONVENTIONS.md` | The rules the code follows |
| `.light/` | Generated wiring: never edit, never commit |

## Light

The packages are linked from a light checkout (`link:` with pnpm, `file:` with npm). A project started with `--npm` names published versions instead. [AGENTS.md](AGENTS.md) has the conventions; `@lightstart/app`'s README and the other package READMEs in the checkout are the reference.
