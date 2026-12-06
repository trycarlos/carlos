# Privacy: what carlOS keeps, and what leaves the phone

This is a plain account of what carlOS stores, where it stores it, and what it sends over the
network. It is written from the code, not from what carlOS would like to do. Where something could
not be checked, it says so.

carlOS has no account, no carlOS cloud and no telemetry. It keeps the person's data on the phone.
It does make a few network requests of its own, listed below, and a site or app you open makes its
own requests as any browser page does.

## Contents

- [The short version](#the-short-version)
- [Where carlOS keeps things](#where-carlos-keeps-things)
- [The person's data](#the-persons-data)
- [The Browser and installed apps](#the-browser-and-installed-apps)
- [The journal](#the-journal)
- [The crash record](#the-crash-record)
- [The report](#the-report)
- [Export and import](#export-and-import)
- [What leaves the phone](#what-leaves-the-phone)
- [Trackers](#trackers)
- [Permissions](#permissions)
- [Location and the GPS](#location-and-the-gps)
- [Notifications from sites](#notifications-from-sites)
- [SSH](#ssh)
- [Encryption](#encryption)
- [Seeing and deleting it](#seeing-and-deleting-it)
- [What this does not cover](#what-this-does-not-cover)

## The short version

- carlOS keeps its data under `~/.local/share/carlos`, its logs under `~/.local/state/carlos`, and
  its cache under `~/.cache/carlos`.
- The person's messages, contacts, calls, tasks, photos' and music's records, settings and
  installed apps stay on the phone.
- The Browser's profile, with sites' cookies and logins, stays on the phone.
- A report and an export are written to Downloads only when the person asks for them. They are not
  sent anywhere.
- carlOS fetches its app catalogue and app files from GitHub, the weather from Open-Meteo, and
  package updates from carlOS's and Alpine's repositories. It sends a web search to the engine the
  person chose (DuckDuckGo unless they picked Google or Kagi). Those requests carry the phone's IP
  address, but no carlOS account or ID.
- There is no analytics, telemetry or remote logging in carlOS's code.

## Where carlOS keeps things

| Folder | Holds |
|---|---|
| `~/.local/share/carlos` | the person's data, settings, installed apps, the Browser's profile |
| `~/.local/state/carlos` | the journal, the crash record and the erase marker |
| `~/.cache/carlos` | the app catalogue cache, picture thumbnails, music cover art |

The phone's session gives the backend `--user-data-dir ~/.local/share/carlos/profile` and
`--home ~`, so those are the folders it uses. A `/tmp` test install keeps everything in its own
temporary folder instead.

## The person's data

**What.** Messages and conversations, contacts, calls, tasks, projects and duties, the records of
the photos in `~/Pictures` and the music in `~/Music`, the installed apps, settings, the person's
name and picture, and the mobile APN choice.

**Where.** `~/.local/share/carlos/db/*.jsonl`, one file per model, plus `me.json` and
`mobile-apn.json`. The photos themselves stay in `~/Pictures`; the music stays in `~/Music`, with
cover art and thumbnails in `~/.cache/carlos`. Older `*.json` stores may remain as `*.bak` files
after carlOS brought them into the models.

**Why.** These are the apps the person uses. carlOS reads and writes them locally.

**How to see or delete it.** The apps show their own data. Settings › Reset has Export (below) and
Erase. Erase removes `~/.local/share/carlos` and the state folder except the crash record, so the
journal goes too; tick "Also erase my files" to remove `Pictures`, `Music`, `Downloads` and
`Documents` as well.

## The Browser and installed apps

**What.** The Browser keeps a Chromium profile: cookies, logins, cache, site storage and the sites'
settings. Installed sites, PWAs and Light apps each get a storage partition of their own; so do the
lock, home and keyboard, and the Camera app.

**Where.** The profile is `~/.local/share/carlos/profile`. Browser tabs share the partition
`persist:web`. An installed app uses `persist:app-<id>`, a component uses
`persist:<component>-<id>`, and the Camera app uses `partition="camera"`. They live inside the same
profile folder.

**Why.** A site's cookies and logins belong to that site, and one app cannot read another app's
storage.

**How to see or delete it.** Uninstalling an app removes its record and bundle and asks Chromium to
clear its partition's cookies, storage, cache and service workers, and for a site or PWA also its
data by origin. Erase removes the whole profile. The code does this; that the clear works on a real
phone is **not verified** here.

## The journal

**What.** Every line carlOS writes to its log, and the page's own log lines: startup, device
readings, errors, host API method names, permission decisions, and Browser events. Browser lines
name only the site (its host) of a page loaded, failed or blocked, never its full address.

It also contains one line for each permission decision: the app or site, the permission, and
allowed, refused or asked. It never contains the request's contents.

It does **not** contain keystrokes (the keyboard's typing and key presses are left out on purpose),
host API arguments, the text of messages, contact details, Wi-Fi names or the PIN. carlOS's own code
logs none of those, and Browser lines name sites, not addresses (`controllers/browser.js` logs
`hostForTab(url)`).

**Where.** `~/.local/state/carlos/journal.log`, rotated into `journal.1.log`; each is capped at
2 MB, so the two hold about 4 MB.

**Why.** So a problem can be understood after it happens, and so Save a report has something to
include.

**How to see or delete it.** Read or delete the two files. Erase removes them.

## The crash record

**What.** One line per unclean session exit, with the time and exit code, and the session's start
times. It never holds screen contents or what the person was doing.

**Where.** `~/.local/state/carlos/crashes.log` and `starts`.

**Why.** To notice a crash loop and start the session in safe mode.

**How to see or delete it.** Read or delete the files. Erase keeps `crashes.log` on purpose, so
delete it by hand if it should go too.

## The report

**What.** carlOS's version, the carlos package version, the kernel, uptime, memory, the last 2000
journal lines and the last 50 crash lines.

Every address in the report's journal lines is cut to its site (`redactAddresses` in
`shell/src/report.ts`: no path, query or fragment), so a report does not carry where the person
went. It does not add message text, contact details, Wi-Fi names or the PIN.

**Where.** `~/Downloads/carlos-report-YYYY-MM-DD.txt`, only when the person chooses Save a report
(Settings › About). carlOS never sends it.

**Why.** For a bug report the person chooses to share.

**How to see or delete it.** It is a text file in Downloads; open it, keep it or delete it. Treat it
as you would any log: it names the sites the phone reached.

## Export and import

**What.** The models' files: messages, conversations, contacts, calls, tasks, projects, duties, the
photo and music records, installed apps and settings. It leaves out the Browser profile (sites'
logins stay on the phone) and the home folders (the person's files).

**Where.** `~/Downloads/carlos-export-YYYY-MM-DD.tar`, or `.tar.enc` when a passphrase is given.

**Why.** To keep a backup or move the person's data to another phone.

**How to see or delete it.** It is a file in Downloads. With a passphrase it is encrypted with
AES-256-GCM and a key made from the passphrase with scrypt; with an empty passphrase it is an
ordinary tar, so keep it safe. Import replaces the models with the archive's and restarts the
session.

## What leaves the phone

### The app catalogue and app files

carlOS fetches `https://raw.githubusercontent.com/trycarlos/carlos/main/apps/catalogue.json` and its
signature, and an app's files from the same GitHub folder. The request carries the user agent
`carlos-shell`, not an account or device ID. The catalogue is cached for an hour in
`~/.cache/carlos/catalogue.json`, and its signature is checked against carlOS's package key.

It happens on a fresh first start, to install the default apps, and when the Store refreshes the
catalogue or installs an app. Delete the cache file to remove the local copy.

### The weather

carlOS asks Open-Meteo for the current temperature and weather code about every 30 minutes while it
runs (and again after 5 minutes when a request fails), at
`https://api.open-meteo.com/v1/forecast`. The coordinates are the place the person chose in
Settings › Weather: a city found through Open-Meteo's geocoding, or the phone's own position. A row
whose weather was never set is automatic and uses the phone's position; when the person turns the
weather off, nothing is fetched and the lock screen and home leave it out. There is no key and no
account. The request reveals the phone's IP address to Open-Meteo, and its `lang` follows the
interface's language.

Choosing a city types words into a search field; after a short pause (400 ms, from two letters)
carlOS sends them to `https://geocoding-api.open-meteo.com/v1/search`, which reveals the phone's IP
address and the words to Open-Meteo. Picking one keeps its name and coordinates. The phone's own
position goes through the same permission broker as an app. The first time it is needed, the
weather waits until the home shows (setup done, unlocked, no app in front) and asks once there; it
never interrupts an app. Allowed, it reads the modem's GPS once per refresh, through the same source
the Browser's location permission uses; both coordinates are rounded to a tenth of a degree (about
11 km) before the forecast request leaves the phone, and the place is shown as "Here". The status
bar's location sign shows while it reads. A periodic reading uses a kept answer without asking
again, and an Only this time answer lasts for the reading right after the prompt. Don't allow, or
dismissing the ask, turns the weather off and shows "Set a place for the weather" in Settings ›
Weather; it does not ask again by itself. Refused, or taken back in Settings, no position is read —
no earlier position is used. No reverse lookup is done. When no fix comes, the last rounded
position is kept.

### Package updates

When the person taps Check or Install in Settings › Updates, or runs `apk update` or `apk upgrade`,
Alpine's `apk` contacts the repositories in `/etc/apk/repositories`: packages.trycarlos.dev for
carlOS and Alpine's own mirror for the system. This is how the update check, install and rollback
work. No automatic updater was found in the code.

### Searching and the sites you open

Searching the web sends the query to the engine chosen in Settings › Privacy › Search engine:
DuckDuckGo (the default), Google or Kagi. The Browser's address bar and the home's search use the
same choice. Opening a site or an installed web app lets that site talk to its own servers, with its
own cookies and logins, as in any browser. That traffic is between the person and that site; this
statement is about carlOS itself.

### No telemetry, no account, no cloud

A search of carlOS's backend and page found no analytics, telemetry, crash reporting or remote
logging service, and no account, sign-in, cloud sync or backup upload. The report and export are
local files. carlOS starts Chromium with background networking and component extensions disabled,
but Chromium's own remaining network behaviour was **not verified** request by request.

## Trackers

carlOS has a blocking engine. Browser tabs, and installed sites and PWAs, check each request's host
against a hosts-format list and cancel a request whose host, or a parent domain of it, is on the
list. Settings › Privacy has the switch, and the list's size is shown from the same file.

The list is StevenBlack's unified hosts list, pinned to one release in the `carlos` package
(`packaging/apk/carlos/APKBUILD`, `/usr/share/carlos/blocklist.hosts`) and updated with carlOS;
`phone/session.sh` passes it to the backend. Without the file nothing is blocked, and Settings ›
Privacy shows 0 hosts.

## Permissions

One table decides what an app may do. A permission carlOS does not offer is refused. A component
(lock, home, keyboard) may use none. An installed app may use only what its record declares, and a
request from another origin inside its frame is refused.

At install, only the low-risk permissions are on by default: notifications, battery and network.
Camera, microphone, location, clipboard reading, files and contacts are **never granted at
install**; the install sheet lists them as "may ask for". The first time an app needs one, carlOS
asks in a sheet naming the app and the permission: While using the app, Only this time, or Don't
allow. A request while the app is not in front, or while the phone is locked, is refused.

While the camera or microphone is used, a green dot shows at the right of the status bar; location
shows a blue dot. The dot stays 3 seconds after the use ends. The answers are kept per app, in the
installed record, and per Browser site, in the settings. Settings › Privacy › Permissions, the
installed app's page and the Browser's site menu change or take them back. Taking back a permission
in use reloads the frame.

Every decision writes one journal line: app or site, permission, allowed, refused or asked. The
request's contents are not written.

## Location and the GPS

carlOS reads the phone's position from the modem's GPS through ModemManager, and gives it to frames
that have been allowed location. The GPS is turned on with the first use and off 30 seconds after
the last one. When the last use ends, frames get "position unavailable" again. A machine without a
modem has no position and logs once.

Location is not looked up from the network or a third party. No cell-tower location is done in the
code read here. A site still needs the location permission before it receives a position.

## Notifications from sites

An installed site, PWA or app that declares notifications and is allowed them can have its
notifications caught by carlOS: the site's `Notification` and service-worker notifications are
replaced by a shim that passes the title, body and tag to carlOS, which shows them as the app's
notification. Browser tabs cannot be granted this install-time permission, so a site opened in the
Browser cannot send notifications through carlOS.

The last fifty notices are kept in memory for quick settings and are gone when the session ends.
They are not written to disk.

## SSH

A phone image has no SSH server unless it is built with `--ssh KEYS.pub`, which adds OpenSSH with
those public keys for a test image. Without that option nothing listens on the network. A
development image with `CARLOS_DEV_SUDO=1` instead gets sudo that asks for the account's PIN; a
normal image has no sudo and no doas, and root is locked.

## Encryption

Encryption is chosen when a phone image is built, with `scripts/phone-image --encrypt`. It is **not
on by default**: without the option the root filesystem is ordinary ext4. With it, the root
filesystem is a LUKS container and the initramfs asks for a passphrase at boot.

Encryption protects data at rest: someone with the phone off or the storage out cannot read the
files without the passphrase. It does not protect a running, unlocked phone, and it does not hide
the partition layout or stop someone from erasing the phone. There is no recovery key on these
images: forgetting the passphrase means the data is gone.

The boot passphrase and the lock's PIN are two secrets. The PIN is the account's password in
`/etc/shadow`, checked through `unix_chkpwd`; it is not stored in the carlOS folders. Settings ›
Security shows whether this phone's storage was installed encrypted; it does not change it.

## Seeing and deleting it

- **One app's data:** uninstall the app. Its record, bundle, partition data and site data go.
- **The Browser's data:** it lives in `~/.local/share/carlos/profile`; Erase removes the profile.
- **Everything carlOS keeps:** Settings › Reset › Erase writes a marker, and the next start removes
  `~/.local/share/carlos` and the state folder except `crashes.log`, and optionally the person's
  files in Pictures, Music, Downloads and Documents. The PIN stays.
- **The journal and crash record:** `~/.local/state/carlos/journal.log`,
  `journal.1.log`, `crashes.log` and `starts` can be deleted directly; Erase removes all but
  `crashes.log`.
- **The catalogue cache and thumbnails:** `~/.cache/carlos`.
- **A report or export:** the files in `~/Downloads`.
- **A PIN:** Settings › Lock changes or removes it; it becomes a swipe again when removed.

## What this does not cover

- **Chromium itself.** carlOS disables background networking and component extensions, but the
  Chromium build's remaining own network requests were not verified one by one.
- **The phone.** This reads the code. The permission prompts and signs, uninstalling an app's
  partition, the GPS and an encrypted build are described by the code and the documents, but were
  not run on a phone for this statement.
