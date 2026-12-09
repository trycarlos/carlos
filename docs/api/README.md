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
  kinds, the events and the mirrored values, the models, the capabilities and the limits.

Do not edit the generated files. Run `node scripts/host-api-reference` after changing a table, and
`node scripts/host-api-reference --check` proves they are current.

## Levels, as on Android

The carlOS API has levels, as Android has API levels. Level 1 is the API every release up to carlOS
0.3.5 served; level 2 is the one being added to now.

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

## Reading it

Read [reference.md](reference.md) for the method an app calls now; the Since column is the level it
was added at. Read [levels.md](levels.md) for what changed between levels and what a record's `api`
must name to use it. A level's snapshot in `levels/` freezes the surface it served.

The keyboard's contract has a version of its own, `KEYBOARD_API` in
`shell/app/src/lib/components.js`, named by a keyboard package's `keyboard.api`. It versions the
`keyboard.*` methods' shape for packages of that one kind. It is separate from the carlOS API level:
a keyboard package names both its contract version and its API level.

## The client

[`@carlos/host`](../../packages/carlos-host/README.md) is the client an app imports. Its major
version is the carlOS API level it covers: `2.x` speaks level 2. `whenCarlos()` waits for the client,
`carlos.ready` is `app.info`, `carlos.can(name)` reads the capabilities the app was granted,
`carlos.request(method, args)` calls a method, and `carlos.on(name, fn)` hears a relayed event.
