# Updates, the root helper and root policy

carlOS runs the session as `user`; updates and a rollback need root. This is how that happens
without giving the user root: a small OpenRC service with fixed verbs, and a repository line that
names a channel. It is the design of `distribution/apk/carlos/carlos-root`, `carlos-root.initd` and
the Updates page, and it says what the phone tests cannot cover. [Root policy](#root-policy) says
when the person's account may become root itself.

## The root helper: `carlos-root`

`carlos` ships `/usr/lib/carlos/carlos-root` (a busybox-ash handler) and
`/etc/init.d/carlos-root` (OpenRC). At boot the service makes the tree:

```
/run/carlos-root/                 root:root 0755
/run/carlos-root/requests/        root:carlos-root 0770   the session's user may write here
/run/carlos-root/state.json       root:root 0644         everyone may read the answer
/run/carlos-root/timezone.json    root:root 0644         timezone's answer
/run/carlos-root/lock/            root:root               one verb at a time
/var/lib/carlos-root/previous/    root:root 0700          the carlos package kept for rollback
```

The `carlos` package's post-install creates the `carlos-root` group and adds the device's user
(the image's uid 10000, else the first ordinary user) to it. Nothing else is in the group. A file
in `requests/` is a request; only its *name* is read, never its contents — except `timezone`, whose
one line is the zone name, and `sim-phonebook`, whose one line is a token, each read once and then
deleted.

The service runs `busybox inotifyd` on `requests:n` (new files). busybox calls the handler as
`PROG ACTUAL_EVENTS FILEn [SUBFILE]`, so `carlos-root` is started with the event, the watched
directory and the new file's name as `$1`, `$2`, `$3`. The handler removes the request first, so a
crash cannot replay it, then runs one verb under the lock directory.

Only these names mean anything:

| Verb | What it does |
|---|---|
| `check` | `apk update`, then lists `apk version -l '<'` (carlOS's packages among them) |
| `install` | keeps the installed carlos apk, then `apk upgrade` |
| `rollback` | `apk add` of the packages kept with carlos, after handing the owner's secret back when that carlos has no identity service ([Rollback](#rollback)) |
| `channel-stable` | points carlOS's `/etc/apk/repositories` line at stable |
| `channel-testing` | points it at testing |
| `timezone` | reads one line, a zone under `/usr/share/zoneinfo`, then links it to `/etc/localtime` and writes `/etc/timezone`, as Alpine's `setup-timezone` does |
| `sim-phonebook` | reads the SIM's phonebook over QMI, read only, and answers it in `sim-phonebook.txt` |
| `bluetooth-up` | unblocks Bluetooth with rfkill and starts the `bluetooth` OpenRC service |

Anything else is logged (`logger -t carlos-root`) and removed, never run. The handler never reads a
request's contents as commands. The helper takes no part in the lock's secret: a `set-pin` request
from an older Settings is an unknown name, removed and logged.

`timezone` trusts neither the page nor the backend: it accepts only a name matching
`^[A-Za-z0-9_+-]+(/[A-Za-z0-9_+-]+){0,2}$` (so `..` and an absolute path cannot be named) that is a
regular file under `/usr/share/zoneinfo/`, with the path built from that name alone. It then does
what `setup-timezone` does: `ln -sf /usr/share/zoneinfo/<zone> /etc/localtime` and
`/etc/timezone` holding the name. The answer is `/run/carlos-root/timezone.json`, written like
`state.json`: `{ "state": "idle"|"error", "message": "…", "zone": "…", "at": … }`. A refusal answers
`error` and changes neither file. The zone database and the two paths are fields
(`CARLOS_ROOT_ZONEINFO`, `CARLOS_ROOT_LOCALTIME`, `CARLOS_ROOT_TIMEZONE_FILE`) for the test.

The `carlos` package sets the helper up in `carlos.post-install` and again in `carlos.post-upgrade`
(apk runs post-install only on a first install, so a phone updated from 0.2.0 needs the second),
and starts it at once on a running system. The person's session gets the `carlos-root` group at its
next start: until then its requests are refused (the first update to 0.3.0 asks for a restart).

## The state file

Every verb writes `/run/carlos-root/state.json` atomically (a temporary file in the same directory,
then `mv`):

```json
{
  "state": "idle",
  "available": "0.2.1-r1",
  "message": "2 updates are available.",
  "checked": 1765000000000,
  "previous": "0.2.0-r13",
  "changes": [
    { "name": "carlos", "from": "0.2.0-r13", "to": "0.2.1-r1" },
    { "name": "musl", "from": "1.2.5-r0", "to": "1.2.5-r1" }
  ]
}
```

`state` is `idle`, `checking`, `installing`, `installed` or `error`; `available` is the new carlos
version when there is one; `previous` is the carlos version a rollback would put back (empty when
there is none); `changes` is what an install would change. `checked` is milliseconds since the
epoch. A malformed or missing file reads as idle, with no changes and no previous version. An
`installed` answer with no carlos version (or with the running one) reads as up to date once the
backend sees it, with `changes` cleared; it stays `installed` only while a package the session uses
waits for the restart.

## Rollback

Before an install that upgrades `carlos`, the handler learns the installed version (`apk list
--installed`), clears `/var/lib/carlos-root/previous/`, and keeps carlos, carlos-autologin and
carlos-release at that version there (`keep_package`): from `/var/cache/apk` when apk left them
(as `name-version.apk` or `name-version.HASH.apk`; `carlos-apk-cache` empties the rest of the cache
after every transaction), else `apk fetch`, else downloaded from carlOS's repository line with
`wget` and kept only when `apk verify` accepts its signature. apk 3 refuses a version in `fetch`,
so on today's phones the download is the path that works, and it works because the published
repository keeps the release before the newest beside it (`distribution/scripts/build-packages`); until 0.3.6 it
held only the newest, and Go back never had a version to go back to. `rollback` runs `apk add
/var/lib/carlos-root/previous/*.apk`, every package kept with carlos: signatures are still checked
against `/etc/apk/keys/carlos-packages.rsa.pub`, so the rollback needs no `--allow-untrusted`, and
the used files are removed.

A kept carlos that does not depend on `carlos-identity` checks the account's password, not the
identity service. Before installing it, `rollback` runs `identity-adopt release` to hand the
owner's secret back to the account's password field. When that fails, it installs nothing and
`state.json` says why. [Going back](../system/services/identity/docs/operations.md#going-back) lists
each case.

The limit is deliberate: *only the `carlos` package* goes back, not Alpine's or postmarketOS's
packages that the same install upgraded. A bad Alpine package is undone by installing its older
version by hand; carlOS's own pieces are what has a one-tap way back.

## Channels

carlOS's repository is added by `carlos-phone` as

```
https://packages.trycarlos.dev/alpine/v3.24/carlos
```

Stable is that line; testing is the same repository's `testing/` subdirectory:

```
https://packages.trycarlos.dev/alpine/v3.24/carlos/testing
```

`channel-stable` and `channel-testing` rewrite that one line (leaving every other repository line
alone). The backend reads the channel from the line, so the page and the helper agree. Publishing
must produce the `testing/` path for this to be a real channel; that is the release script's work,
not this helper's.

## The backend

`system/backend/src/settings.ts` writes the request files and reads the answer:

- requests: `/run/carlos-root/requests/check`, `install`, `rollback`, `channel-stable`,
  `channel-testing` (`SettingsOptions.requestsDir` in tests);
- time zone request: `/run/carlos-root/requests/timezone`, written at `.timezone.tmp` and renamed
  in; its answer is `/run/carlos-root/timezone.json` (`system/backend/src/timezone.ts`);
- state: `/run/carlos-root/state.json` (`SettingsOptions.updateState`);
- channel: `/etc/apk/repositories` (`SettingsOptions.repositories`);
- notes: `<repository>/notes/<version>.md`, the repository root beside `aarch64/` for both
  channels (`SettingsOptions.updateNotesBase` overrides it in tests). `updateNotes(version)`
  fetches it over https, at most 32 KB of plain text/markdown, and answers "" when it is missing
  (an older release has none) or too big.

`checkUpdates()`, `installUpdate()`, `rollbackUpdate()` and `setUpdateChannel(channel)` write the
request and answer at once with `state: "checking"` or `"installing"` (the channel change answers
the new channel); the page polls `updates()` every two seconds while it is busy, as before.
`updates()` returns the contract's `Updates`: `current`, `available`, `state`, `message`,
`checked`, `server`, plus `channel`, `changes` and `previous`. The version is `IMAGE_VERSION` from
`/etc/os-release` when an image names it, else a packaged carlOS's `VERSION_ID`.

## Reaching the person

`system/shell/src/controllers/updates.js` owns the update state and the schedule; Settings draws it.
Once a day, at start when the last check (`checked`) is more than 24 h old and then every 24 h
after, it calls `checkUpdates()` by itself, only while the device's network reading is online and
the setup is done, and never while a check or install is running. Same root helper, same methods.

When a check finds `available`, the controller posts one notification per version: "carlOS
<version> is available", its text the first line of the release notes (or "<n> updates"), with
Install (starts `installUpdate()` and opens Settings › Updates) and Later. The last announced
version is kept in `localStorage` (`carlos.updates.announced`), and the Updates row in Settings
shows a dot while an update is available and not installed.

When the state says `installed`, the notice becomes "carlOS <version> is installed. Restart to use
it." with a Restart action, and the page offers "Restart now" (the backend's `restart`). The
version being installed is kept (`carlos.updates.pending`); after the restart, when `current`
equals it, one "Updated to carlOS <version>" notice is posted. An install that ends in `error`
posts a notice that says so and opens Settings › Updates. The notes are shown under the available
version as plain-text paragraphs, never as HTML.

The lock's secret is the identity service's, not the root helper's. Settings › Lock screen sets,
changes or removes it, and setup offers an optional "Protect your phone with a PIN" step, both
through the backend's `changeSecret`: identity checks the current secret and replaces its record in
one request ([Change the secret](../system/services/identity/docs/interface.md#change-the-secret)).
Never put a password or a PIN in a file, a command or a commit.

## Root policy

Each image is built with one root policy, which decides whether the person's account can become
root. The image script writes the policy's word and a line feed to `/etc/carlos/root-policy`.

| Policy | Built by | What the person's account can do |
|---|---|---|
| `none` | `distribution/scripts/phone-image`, by default | Nothing: no sudo (sudo-rs is left out), no doas `permit` rule, and root's password locked (`root:!`) |
| `approved` | `platforms/desktop/desktop-image`, by default | Run `/usr/bin/as-root` through doas, which runs one command once the owner approves it ([Root with approval](#root-with-approval)) |
| `development` | `phone-image --root development`, `desktop-image --root development`, and every `distribution/scripts/phone-vm-image` | Become root with no secret: sudo-rs with `user ALL=(ALL) NOPASSWD: ALL` on a phone or a phone VM, `permit nopass :wheel` on a desktop |

`carlos-root` reaches root under every policy, through its fixed verbs alone. A development image
is for development only: any program the person runs can become root without asking.

Settings › About shows the policy in its Root row: "none", "with approval", or a "development" mark.
The row is absent when the file is missing, unreadable, or holds anything but one of the three
words and a line feed. The backend's start line in the journal names the policy too, or says
`not set`:

```
carlos-shell: …, root policy development
```

`CARLOS_DEV_SUDO` is gone. `distribution/scripts/phone-image` and `phone-image-mac` stop with exit
status 2 when it is set, before building anything:

```
CARLOS_DEV_SUDO is gone: build a development image with --root development
```

### Root with approval

Desktop and development images include `as-root` in the `carlos-identity-root` package.
On a desktop with the `approved` policy, `user` belongs to `wheel`.
The rule in `/etc/doas.d/10-carlos.conf` is `permit nopass :wheel cmd /usr/bin/as-root`.

Use the full path so OpenDoas can match the rule.

```sh
doas /usr/bin/as-root apk upgrade
```

The shell shows `/sbin/apk upgrade`: `as-root` finds the command itself, in the fixed root search
path `/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin` (never the caller's `PATH`), or
takes an absolute path, and shows the file it will run. The file and its folder must be owned by
root and writable by no one else; that exact file runs. The owner enters the device PIN or password
to approve the command.
When Identity replies `approved`, `as-root` runs the command as root. Each run requires a new approval.

Identity refuses requests while the session is locked or no PIN or password is set.
An unanswered request expires after 60 seconds. See [Approvals](../system/services/identity/docs/architecture.md#approvals).

Use printable ASCII. Each argument must contain at least one character and no spaces.
The command can contain up to 160 bytes, including one space between arguments.

| Exit status | Message on stderr | Cause |
|---|---|---|
| The command's own | None from `as-root` | Approved; the command ran |
| 64 | `as-root: this command cannot be shown for approval; put it in a script` | Missing command, invalid argument or command over 160 bytes |
| 126 | `as-root: run it through doas or sudo` | `as-root` is not running as root |
| 126 | `as-root: not approved (denied)` | Identity's answer was not `approved`: `denied`, `expired`, `locked`, `busy`, `refused`, or `unavailable` when identity could not be asked |
| 127 | `as-root: apk: not a root-owned executable in a root-owned directory` | The command was not found in the root search path, is a relative path, or is not a root-owned file in a root-owned folder |
| 127 | `as-root: apk: No such file or directory` | The approved command could not be run |

## The page

Settings › Updates shows the current version and server, a Stable / Testing choice, the available
version's release notes as plain-text paragraphs, the `changes` list ("What would change"), Check,
Install, and "Go back to `<previous>`" whenever the helper reports a previous version. When a check
finds only other packages changed, it offers "System updates available", the count and one "Install
updates" button; that is the same whole-system `apk upgrade`, and when carlOS itself is also new its
line says the other updates come with it. An installed update offers "Restart now". After installing
only other packages with no carlOS version, the state settles to up to date unless a package the
session uses changed (chromium, mesa, `linux-*`, firmware); then it waits for the existing restart
flow, and a kernel or firmware change is a reboot (`sessionRestartEnough`). The list's Updates row
shows a dot while one is available. The words are short: the state line comes from `updatesState` in
`system/shell/src/lib/settings.js`, with the changes count when no carlos version is named.

## Tests

- `system/backend/test/settings.test.ts`: the request file names (`check`, `install`, `rollback`,
  `channel-testing`), every field of the state file (including `previous` and `changes`), a
  malformed file read as idle, and the channel from a fake `/etc/apk/repositories`.
- `system/backend/test/carlos-root.test.ts` (`node --test test/carlos-root.test.ts` in `system/backend/`): the shell
  script itself, run with `sh` against a temporary tree, with fake `apk` and `logger` first on
  `PATH`. It covers an unknown verb ignored, `check` writing state from `apk version` output, the
  lock refusing a second run, `install` keeping the previous apk, `rollback` adding it, the
  channel line switching, a `set-pin` request removed with no `pin.json` written, and
  `timezone` (a valid zone's link, `/etc/timezone` and answer; `../etc/passwd`, an absent zone and
  garbage refused without changing either file; the request gone). It lives under `system/backend/test/`
  because that is where the backend's tests run (Node with `node --test`, no Alpine VM needed).
- `system/backend/test/timezone.test.ts`: the MCC→country table (724 BR, 310–316 US, 234/235 GB, 268 PT),
  zone1970.tab and zone.tab parsing (countries, order, fallback), the modem's offset parser, the
  link's name, and a whole reading against a fake tree and fake `mmcli`; `setTimeZone` writes a
  renamed request and refuses a path that could leave the database.
- `system/backend/test/auth.test.ts`: the auth service's methods, by name and in order.
- `system/shell/test/settings.test.js`: the updates line, including the changes count.
- `system/shell/test/settings-pin.browser.test.js`: the PIN sheet on the demo backend, setting one a
  step at a time, and changing or removing one after the current PIN is checked.
- `system/backend/test/settings.test.ts` also reads `updateNotes` from a local http server through a
  repositories fixture (stable and testing root, a missing note, one over 32 KB, a path-shaped
  version, and the base override).
- `system/shell/test/settings-updates.browser.test.js`: with the demo's updates scripted, the daily
  check runs only when old and online, a version posts one notice and the row's dot, Install from
  the notice calls `installUpdate`, installed shows Restart now, and a restart posts "Updated to"
  once.
- `distribution/scripts/publish-packages.test.sh`: the pure notes layout (sourced with `PUBLISH_LIB_ONLY`),
  proving `dist/release-notes-VERSION.md` lands at `notes/VERSION.md` and stays at the repository
  root when packages move under `testing/`.

## Not verified without a phone

- That Alpine's busybox really has `inotifyd` and calls the handler with the documented arguments,
  and that OpenRC's `command_background` + `pidfile` supervises it as intended.
- That `apk version -l '<'` on Alpine 3.24 (apk-tools 3) prints the shape the parser expects:
  `name-version < version [tag]`. A format change would leave `changes` empty.
- That `apk add` of a local, older, signed carlos apk downgrades cleanly; and that
  `apk fetch -o DIR carlos=<version>` names the file `carlos-<version>.apk`.
- That the group and the 0770 directory are enough for the session's user to write only requests,
  and that `/run` is mounted tmpfs so the service's start recreates the tree each boot.
- That the phone's `/usr/share/zoneinfo/zone1970.tab` and the zones it names are present, and that
  `/etc/localtime` is a symlink into `/usr/share/zoneinfo` (Alpine's `setup-timezone` layout), so
  `timeZone()` reads the same name the helper wrote.
- That the published repository will have a `testing/` path, and that the stable line keeps
  serving.

## Testing updates on a phone

`CARLOS_MAC=user@host node platforms/phone/check-updates.mjs [host]` is the end-to-end update check on a real
phone (default `pmos-wifi`; `CARLOS_PHONE_SSH` adds ssh options, as `platforms/phone/check.mjs` and
`platforms/phone/try-packages`). It is a development tool: it needs a phone whose user may use `sudo`
without a password, which on a carlOS image means the `development` root policy
([Root policy](#root-policy)). On any other image it stops at the first step and says so. It never
publishes: the newer build stays in `~/carlos-packages/update-test` on the Mac.

Each step prints `ok` or `FAIL`, and a `finally` restores the phone and the Mac whatever happens:

1. **Before.** The phone runs a carlos built from this tree (`apk info -v carlos`), `carlos-root`
   is started, `/run/carlos-root/requests` exists, the session's user is in the `carlos-root`
   group, and `sudo -n true` works. The original `/etc/apk/repositories` is kept.
2. **Build.** On the Mac, a scratch copy of the checkout gets the installed carlos's `pkgver` and
   one higher `pkgrel`, and `distribution/scripts/build-packages` builds it into `~/carlos-packages/update-test`
   with the same package key (reusing the kernel the real repository already has). The job runs
   detached under `caffeinate` in `/tmp` and is polled.
3. **Serve.** `python3 -m http.server` on the Mac's LAN address (`ipconfig getifaddr en0`, else
   `en1`) serves that folder on a free port.
4. **Point.** The line `http://<mac>:<port>/carlos` is written into the phone's
   `/etc/apk/repositories` with `sudo`.
5. **Check.** Through `window.__settings` it opens Settings › Updates, presses Check, and waits for
   the page and the notification to name the newer version.
6. **Install.** It presses Install, waits for the installed state, checks `apk info -v carlos` and
   `/var/lib/carlos-root/previous/`, and checks that Restart now is offered.
7. **Restart.** It presses Restart now and confirms; the phone reboots, the test reconnects to the
   debugging port as `platforms/phone/check.mjs` does, and waits for "Updated to carlOS …".
8. **Go back.** It presses Go back in Settings › Updates and waits for the older version to be
   installed again. A reboot empties `/run`, so when the page no longer offers Go back the test
   puts the older version back into `/run/carlos-root/state.json` (the apk is still kept under
   `/var/lib/carlos-root/previous/`) before pressing it.
9. **Restore.** The original repositories are back, the test repository is removed, the Mac's
   server is stopped and its scratch folders removed, and carlos is the version the phone started
   with (from `/var/lib/carlos-root/previous/` when it is there, else `apk add carlos=<version>`). If
   the test had to add the debugging flag, it removes it and restarts the normal session once.

The pure parts — the apk version, the version compare, the repositories line edit and the
APKBUILD's `pkgver`/`pkgrel` — run on their own:

```sh
node --test platforms/phone/check-updates.test.mjs
```
