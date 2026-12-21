# @carlos/host

The carlOS API as a look package or a Light app reaches it (ARCHITECTURE.md, "Apps"):

- `whenCarlos(waitMs?)`: the client carlOS injects as `window.carlos`, once it is there. It runs
  `@lightstart/rpc` on the client's `port`: `request(method, args, options?)` sends requests, `ready` is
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
  check does (`light carlos:check --sleep`).

The package carries carlOS's version, not the API level: each carlOS release attaches
`carlos-host-<VERSION>.tgz` to the GitHub release `v<VERSION>`, beside `@carlos/ui` and
`@carlos/build`. An app's `api` in `app.json` names the lowest carlOS API level it needs (see
[`docs/api/README.md`](../../docs/api/README.md)); the methods are in
[`docs/api/reference.md`](../../docs/api/reference.md). Its types are in `api.d.ts` (the method and
event names with their arguments, answers and values) and beside `dev.js` and `stores.js`. An app
outside this repository depends on the
release tarball by URL, such as
`"@carlos/host": "https://github.com/trycarlos/carlos/releases/download/v0.6.12/carlos-host-0.6.12.tgz"`.
The look packages here (`apps/lock-mustache`, `apps/lock-glance`, `apps/home-mustache`) link the
checkout (`"@carlos/host": "link:../../packages/carlos-host"`). `npm test` runs its tests under
node.

For [owner confirmation](../../docs/apps/making.md#asking-the-owner-to-confirm), set `options.timeoutMs`
above 60,000 so the owner has time to answer. The development host approves by default without checking a PIN or password.

While the device is locked, `computer.*` calls fail and `computer.sessions` events stop.
Read [the session list](../../system/services/identity/docs/interface.md#paired-computer-notices)
again after unlock.

## Stores: the person's data as live rows

`@carlos/host/stores` gives a Light app in a frame the shell's models as Light's own stores. The app
declares `worker: true` and a `src/connect.js` that answers the carlOS API's port instead of spawning
a worker:

```js
// src/connect.js
import { connectHost } from "@carlos/host/stores";

export default connectHost;
```

Its `src/app.js` imports the models from `@carlos/models` exactly as the shell does, and its models'
`$store` names the same stores:

```js
import { defineApp } from "@lightstart/app";
import { stores } from "@carlos/models/stores.ts";
import photo from "@carlos/models/photo.ts";

export default defineApp({ name: "gallery", host: "web", worker: true, stores, root: "carlos-root" });
```

Then `liveRows(this, photo, () => ({ order: [{ field: "takenAt", direction: "desc" }] }))` and
`photo.edit(row.id, { name })` work unchanged: each store frame is a `stores.request` carlOS API call, and
the shell relays the model's changes back as `stores.event`. The shell serves only the models the
app's record names in `uses` and the person grants (`photos:read`, `photos:write`); a write needs
the write capability, and any other model or call is refused with a plain reason. `hostStores()`
answers the same `WorkerStores` directly, for a test.
