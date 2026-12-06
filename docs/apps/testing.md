# Testing an app

Test it in a tab first, then with `light test`, then let the catalogue check its record. A phone is
last.

## Contents

- [In a tab, with the dev stand-in](#in-a-tab-with-the-dev-stand-in)
- [With light test](#with-light-test)
- [Checking the record](#checking-the-record)
- [On carlOS](#on-carlos)
- [Installing from an address](#installing-from-an-address)

## In a tab, with the dev stand-in

The app links a Light checkout and carlOS's packages (its `package.json`), so install once:

```sh
pnpm install
```

Then run it:

```sh
pnpm dev
```

`pnpm dev` is `light serve --watch`: it opens the app on the first free port from 3000 and reloads
when a file changes. Opened on its own, there is no carlOS, so the app's `src/app.js` installs the
dev stand-in (`@carlos/host/dev`'s `installDevCarlos`). It answers the same methods with made-up
values, and the app works as it will inside carlOS.

A component (a lock screen or a home) is also tried in the shell's page in a tab, with
`?backend=demo` and, for a look, `?lock=<id>` or `?home=<id>`; [apps/README.md](../../apps/README.md)
has the address.

## With light test

```sh
pnpm test        # light test test/*.test.*
```

A `*.browser.test.*` file runs in headless Chromium against the app's page; every other `*.test.*`
file runs under node. Name a test that opens the page `*.browser.test.*`. `pnpm test:e2e` builds
the app and opens the built pages in Chromium, so run it after changing the build.

```sh
pnpm verify      # light check, lint, typecheck and test, in order
```

Run `pnpm verify` before you publish.

## Checking the record

```sh
python3 apps/catalogue.py
```

The script reads every `apps/<id>/app.json`, checks the record and the bundle, and writes
`apps/catalogue.json` and the table in `apps/README.md`. It refuses a record it cannot use and
names the field, such as `hello: uses notifications` or `hello: files.json version`. Fix the
record or the bundle and run it again.

A template's record is named `app.json.example` so the catalogue does not pick it up. Rename it to
`app.json` only when the app is ready.

Commit the app's folder and the regenerated `catalogue.json` and `README.md` together.

## On carlOS

Today an app reaches a phone through the catalogue. Once the app is merged, the Store fetches
`apps/catalogue.json` from this repository's `main` branch and keeps it for an hour; then it can
install the app. The catalogue path is also how a lock screen, a home or a keyboard is installed
(then chosen in Settings).

Check the app on the phone before saying it works, and add a `tested` entry to its record: the date,
the device and the system. That is what the catalogue's last column shows.

## Installing from an address

To try an app on a phone without a pull request, serve its folder from your computer on the same
Wi-Fi: it holds `app.json`, `files.json` and the app's files (for example
`python3 -m http.server 8000`). Then on the phone open **Settings › About**, choose **Developer
options** and confirm. The **Developer** page appears in Settings: type the folder's address
(`http://192.168.1.5:8000/`) and choose **Install**. The backend fetches `app.json`, `files.json`
and every file, and installs it like a catalogue app but marked **Developer** in the Store and the
installed list. A developer build is not reviewed or signed; its `uses` are still asked for and
granted as any app's.

`files.json` names each file with its size and, when your build writes one, its `sha256`; the
backend checks a hash that is there. Change a file, refresh the listing (in this repository the
catalogue's build does it: `python3 apps/catalogue.py`), then choose **Reinstall** on the Developer
page: it fetches again, which is the edit-reload loop. Raise `version` in `app.json` and
`files.json` together for a change you keep. The phone speaks plain `http` to your computer, so do
this only on a network you trust.

This is for making apps, not for sharing them: an app for other people goes through the catalogue
pull request and is signed.
