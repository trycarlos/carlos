# The carlOS API

The carlOS API is what an app calls on carlOS: its methods, the events carlOS relays to it, the
values it mirrors, the person's data it may read as rows, and the permissions that guard them. An
app runs in a frame of its own and reaches the system only through this API. The host API is the
carlOS API's name in the code.

- [The reference](reference.md), generated from the tables the host checks: every method, its
  permission, its arguments, its answers and its errors, then the events, the mirrored values, the
  model rows and the permission table.
- [The levels](levels.md), generated: one section per level, newest first, with its release, what it
  is for and what it added.
- [current.json](current.json), the whole surface as data: every method's level, capability and
  kinds, the events and the mirrored values, the models, the capabilities and the limits. It also
  carries the app record tables the catalogue reads: `uses` (every permission id), `privileged`,
  `systemApps`, `folders` and `needs`.

Do not edit the generated files (`reference.md`, `levels.md`, `current.json` and `levels/*.json`); this
page, `README.md`, is hand-written. Run `node scripts/host-api-reference` after changing a table, and
`node scripts/host-api-reference --check` proves they are current.

## Levels, as on Android

Level 1 covers the API through carlOS 0.3.5. See [levels.md](levels.md) for later additions and release status.

An app's `api` in `app.json` is its minimum level, as Android's `minSdkVersion` is an app's minimum
SDK. An app that names `"api": 2` may call the level 1 and level 2 methods; carlOS refuses an app
that needs a newer level than it serves, and refuses a call to a method above the level the app
named. An app that names none is level 1.

## The promise

A level that has shipped never changes. Its methods, their arguments, their answers, their errors,
its events, its mirrored values, its models, its limits and its capabilities stay as they were; the
snapshot in `levels/<n>.json` is what the check compares against.

Additions come only in a new level: raise `API_LEVEL`, add its entry to `LEVELS`, and add the
methods, events, mirrored values, models and capabilities to the tables. A method is removed only by
raising `API_FLOOR`, and the raise is announced one release ahead, so an app has a release to move.

### Native lock

Level 1 still lists `lock.unlock`, `lock.opened` and `lock.shown`. On devices with the native lock,
the host rejects these calls with `<method> is unavailable with the native lock`.
The native client sends no `lock.pin` or `lock.wake` events to packages.
See the [lock interface](reference.md#lock) for details.

## Reading it

Read [reference.md](reference.md) for the method an app calls now; the Since column is the level it
was added at. Read [levels.md](levels.md) for what changed between levels and what a record's `api`
must name to use it. A level's snapshot in `levels/` freezes the surface it served.

The keyboard's contract has a version of its own, `KEYBOARD_API` in
`system/shell/src/lib/components.js`, named by a keyboard package's `keyboard.api`. It versions the
`keyboard.*` methods' shape for packages of that one kind. It is separate from the carlOS API level:
a keyboard package names both its contract version and its API level.

## The client

The version of `carlos-host-<VERSION>.tgz` matches the carlOS release. Set `api` in `app.json` to the
lowest API level the app needs.

Import `whenCarlos` from [`@carlos/host`](../../packages/carlos-host/README.md) to wait for the client.
Use `carlos.ready` for app information and `carlos.can(name)` to check a capability.
Call a method with `carlos.request(method, args, options?)`. Subscribe to an event with `carlos.on(name, fn)`.
See [owner confirmation](../apps/making.md#asking-the-owner-to-confirm) for a Level 9 example with a timeout.
