# Updates, the root helper and sudo

carlOS runs the session as `user`; updates and a rollback need root. This is how that happens
without giving the user root: a small OpenRC service with fixed verbs, and a repository line that
names a channel. It is the design of `packaging/apk/carlos/carlos-root`, `carlos-root.initd` and
the Updates page, and it says what the phone tests cannot cover.

## The root helper: `carlos-root`

`carlos` ships `/usr/lib/carlos/carlos-root` (a busybox-ash handler) and
`/etc/init.d/carlos-root` (OpenRC). At boot the service makes the tree:

```
/run/carlos-root/                 root:root 0755
/run/carlos-root/requests/        root:carlos-root 0770   the session's user may write here
/run/carlos-root/state.json       root:root 0644         everyone may read the answer
/run/carlos-root/pin.json         root:root 0644         set-pin's answer
/run/carlos-root/timezone.json    root:root 0644         timezone's answer
/run/carlos-root/lock/            root:root               one verb at a time
/var/lib/carlos-root/previous/    root:root 0700          the carlos package kept for rollback
```

The `carlos` package's post-install creates the `carlos-root` group and adds the device's user
(the image's uid 10000, else the first ordinary user) to it. Nothing else is in the group. A file
in `requests/` is a request; only its *name* is read, never its contents — except `set-pin`, whose
two lines are the current and the new PIN, and `timezone`, whose one line is the zone name, each
read once and then deleted.

The service runs `busybox inotifyd` on `requests:n` (new files). busybox calls the handler as
`PROG ACTUAL_EVENTS FILEn [SUBFILE]`, so `carlos-root` is started with the event, the watched
directory and the new file's name as `$1`, `$2`, `$3`. The handler removes the request first, so a
crash cannot replay it, then runs one verb under the lock directory.

Only these names mean anything:

| Verb | What it does |
|---|---|
| `check` | `apk update`, then lists `apk version -l '<'` (carlOS's packages among them) |
| `install` | keeps the installed carlos apk, then `apk upgrade` |
| `rollback` | `apk add` of the kept carlos apk |
| `channel-stable` | points carlOS's `/etc/apk/repositories` line at stable |
| `channel-testing` | points it at testing |
| `set-pin` | reads two lines, current then new PIN, checks the current against `/etc/shadow`, then sets the account's password with `chpasswd -c sha512` (`passwd -d` when the new one is empty) |
| `timezone` | reads one line, a zone under `/usr/share/zoneinfo`, then links it to `/etc/localtime` and writes `/etc/timezone`, as Alpine's `setup-timezone` does |

Anything else is logged (`logger -t carlos-root`) and removed, never run. The handler never reads a
request's contents as commands, and no digit of a PIN ever reaches the log or a state file.

`set-pin` trusts neither the page nor the backend: it reads the account named in `/etc/carlos/user`
when present, else `user`, and compares the current PIN with the shadow hash using busybox's
`cryptpw -m sha512 -S <salt>` (or `mkpasswd`). An empty shadow entry accepts only an empty current
PIN; a `$y$` (yescrypt) hash it cannot reproduce is refused with a message. The answer is
`/run/carlos-root/pin.json`, written the same way as `state.json`:
`{ "state": "idle"|"done"|"error", "message": "…", "at": 1765000000000 }`, with no digits.

`timezone` trusts neither the page nor the backend: it accepts only a name matching
`^[A-Za-z0-9_+-]+(/[A-Za-z0-9_+-]+){0,2}$` (so `..` and an absolute path cannot be named) that is a
regular file under `/usr/share/zoneinfo/`, with the path built from that name alone. It then does
what `setup-timezone` does: `ln -sf /usr/share/zoneinfo/<zone> /etc/localtime` and
`/etc/timezone` holding the name. The answer is `/run/carlos-root/timezone.json`, written like
`pin.json`: `{ "state": "idle"|"error", "message": "…", "zone": "…", "at": … }`. A refusal answers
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
repository keeps the release before the newest beside it (`scripts/build-packages`); until 0.3.6 it
held only the newest, and Go back never had a version to go back to. `rollback` runs `apk add
/var/lib/carlos-root/previous/carlos-<v>.apk`: signatures are still checked against
`/etc/apk/keys/carlos-packages.rsa.pub`, so the rollback needs no `--allow-untrusted`, and the
used file is removed.

The limit is deliberate: *only the `carlos` package* goes back, not Alpine's or postmarketOS's
packages that the same install upgraded. A bad Alpine package is undone by installing its older
version by hand; carlOS's own pieces are what has a one-tap way back.

## Channels

carlOS's repository is added by `postmarketos-ui-carlos` as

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

`shell/src/settings.ts` writes the request files and reads the answer:

- requests: `/run/carlos-root/requests/check`, `install`, `rollback`, `channel-stable`,
  `channel-testing` (`SettingsOptions.requestsDir` in tests);
- time zone request: `/run/carlos-root/requests/timezone`, written at `.timezone.tmp` and renamed
  in; its answer is `/run/carlos-root/timezone.json` (`shell/src/timezone.ts`);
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

`shell/app/src/controllers/updates.js` owns the update state and the schedule; Settings draws it.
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

The PIN is `shell/src/auth.ts`'s: `setAccountPin(current, next)` checks `current` through the same
`unix_chkpwd` check and rate limit as `unlock` (a wrong current PIN is a try), then writes
`/run/carlos-root/requests/set-pin` with two lines, current then next, atomically and 0600. It
answers `state: "working"` at once; the page polls `pinState()`, which reads `pin.json`, until it
says done or error. `next` "" removes the PIN and the lock becomes a swipe again.

## No passwordless sudo

The images used to write `user ALL=(ALL) NOPASSWD: ALL`, which made anything running as the user
root without a question. Now nothing makes the user root (`scripts/phone-image`):

- sudo-rs, postmarketOS's recommended sudo, is left out of the image;
- doas's `permit` rules are removed;
- root's own password is locked (`root:!`).

The user still has no password on a fresh image (the shadow entry is emptied, as before), because
the lock's PIN is the account's password, checked by the setuid `unix_chkpwd` (`shell/src/auth.ts`):
with no password the lock is a swipe, until the person sets a PIN. With no sudo and no doas, a
passwordless account is not a way to root. `carlos-root` reaches root only through its fixed verbs
and reads no request's contents.

A development image (`CARLOS_DEV_SUDO=1`) gets sudo-rs and `user ALL=(ALL) ALL`, which asks for the
account's password: it works once a PIN is set.

The PIN is set from carlOS now: Settings › Lock has "Set a PIN", "Change PIN" and "Remove PIN",
and setup offers an optional "Protect your phone with a PIN" step, both through the same sheet.
Never put a password or a PIN in a file, a command or a commit.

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
`shell/app/src/lib/settings.js`, with the changes count when no carlos version is named.

## Tests

- `shell/test/settings.test.ts`: the request file names (`check`, `install`, `rollback`,
  `channel-testing`), every field of the state file (including `previous` and `changes`), a
  malformed file read as idle, and the channel from a fake `/etc/apk/repositories`.
- `shell/test/carlos-root.test.ts` (`node --test test/carlos-root.test.ts` in `shell/`): the shell
  script itself, run with `sh` against a temporary tree, with fake `apk` and `logger` first on
  `PATH`. It covers an unknown verb ignored, `check` writing state from `apk version` output, the
  lock refusing a second run, `install` keeping the previous apk, `rollback` adding it, the
  channel line switching, `set-pin` (the right and a wrong current PIN, a malformed request, a
  yescrypt refusal, removing it, the request gone, and no digits in the log or `pin.json`), and
  `timezone` (a valid zone's link, `/etc/timezone` and answer; `../etc/passwd`, an absent zone and
  garbage refused without changing either file; the request gone). It lives under `shell/test/`
  because that is where the backend's tests run (Node with `node --test`, no Alpine VM needed).
- `shell/test/timezone.test.ts`: the MCC→country table (724 BR, 310–316 US, 234/235 GB, 268 PT),
  zone1970.tab and zone.tab parsing (countries, order, fallback), the modem's offset parser, the
  link's name, and a whole reading against a fake tree and fake `mmcli`; `setTimeZone` writes a
  renamed request and refuses a path that could leave the database.
- `shell/test/auth.test.ts`: the PIN change's validation, the current PIN checked through the
  injected check and counted in the rate limit, and the request file's 0600 two-line content.
- `shell/app/test/settings.test.js`: the updates line, including the changes count.
- `shell/app/test/settings-pin.browser.test.js`: the PIN sheet on the demo backend, setting one and
  waiting for the helper's answer.
- `shell/test/settings.test.ts` also reads `updateNotes` from a local http server through a
  repositories fixture (stable and testing root, a missing note, one over 32 KB, a path-shaped
  version, and the base override).
- `shell/app/test/settings-updates.browser.test.js`: with the demo's updates scripted, the daily
  check runs only when old and online, a version posts one notice and the row's dot, Install from
  the notice calls `installUpdate`, installed shows Restart now, and a restart posts "Updated to"
  once.
- `scripts/publish-packages.test.sh`: the pure notes layout (sourced with `PUBLISH_LIB_ONLY`),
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
- That Alpine's busybox has `cryptpw` (or `mkpasswd`) with `-m sha512 -S <salt>`, that
  `chpasswd -c sha512` and `passwd -d` change and clear the account in this image's `/etc/shadow`,
  and which hash its `set-pin` first sees (an empty entry on a fresh image, `$6$` after the first
  set, or `$y$` if another tool set it, which this helper refuses).
- That the account is the one `/etc/carlos/user` names when the image writes that file, else
  `user`.

## Testing updates on a phone

`CARLOS_MAC=user@host node phone/check-updates.mjs [host]` is the end-to-end update check on a real
phone (default `pmos-wifi`; `CARLOS_PHONE_SSH` adds ssh options, as `phone/check.mjs` and
`phone/try-packages`). It needs a phone whose user may use `sudo` without a password; an image
without that cannot run it, and it says so at the first step. It never publishes: the newer build
stays in `~/carlos-packages/update-test` on the Mac.

Each step prints `ok` or `FAIL`, and a `finally` restores the phone and the Mac whatever happens:

1. **Before.** The phone runs a carlos built from this tree (`apk info -v carlos`), `carlos-root`
   is started, `/run/carlos-root/requests` exists, the session's user is in the `carlos-root`
   group, and `sudo -n true` works. The original `/etc/apk/repositories` is kept.
2. **Build.** On the Mac, a scratch copy of the checkout gets the installed carlos's `pkgver` and
   one higher `pkgrel`, and `scripts/build-packages` builds it into `~/carlos-packages/update-test`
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
   debugging port as `phone/check.mjs` does, and waits for "Updated to carlOS …".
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
node --test phone/check-updates.test.mjs
```
