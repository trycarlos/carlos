# @carlos/host

carlOS's host API as a look package or a Light app reaches it (ARCHITECTURE.md, "The host API"):

- `whenCarlos(waitMs?)`: the client carlOS injects as `window.carlos`, once it is there. It runs
  `@lightstart/rpc` on the client's `port`: `request(method, args)` sends requests, `ready` is
  `app.info`, `can(name)` reads its capabilities and `on(name, fn)` hears the relayed occurrences.
- `follow(name, signal, check?)`: keeps a signal on a value carlOS mirrors (`lock.lines`,
  `lock.music`, `lock.glance`, `lock.theme`, `home.info`, `home.lines`, `home.apps`, `home.music`,
  `system.battery`), checking its shape before it reaches the signal (the lines, the music and the
  theme here, any other by the app's `check`); answers the stop, for a controller's `$own`.
- `isLines`, `isMusic`: the shapes the lock and the home are sent, checked.
- `lightThemeOf(theme)`: the theme carlOS gives a look as a Light theme object, for `applyTheme`.
- `@carlos/host/dev`'s `installDevCarlos({ id, name, kind?, answers? })`: a stand-in serving the
  same rpc table on a Port in the page, for working on a look outside the shell (only when the page
  is opened on its own). Its `app.info` answers the window's id (`window`, "dev-window" by default)
  and whether this is a start after sleep (`resumed`, false by default); set
  `window.__carlosDev = { window, resumed }` before the page loads to change them, as the sleep
  check does (`apps/check-sleep.mjs`).

The look packages (`apps/lock-mustache`, `apps/lock-glance`, `apps/home-mustache`) link it
(`"@carlos/host": "link:../../packages/carlos-host"`). `npm test` runs its tests under node.
