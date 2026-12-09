# carlOS as a serious OS: a review (2026-12-06)

**Status: built and released as carlOS 0.3 (2026-12-07); see [Where it stands](#where-it-stands).** What carlOS has, what a phone system people trust
needs and carlOS does not have yet, and in what order to close the gaps. Each area ends with its
proposals; [The order](#the-order) puts them together.

## Contents

- [Trust and permissions](#trust-and-permissions)
- [The system underneath](#the-system-underneath)
- [Updates and the release cycle](#updates-and-the-release-cycle)
- [Making an app](#making-an-app)
- [Robustness: logs, crashes, recovery, data](#robustness-logs-crashes-recovery-data)
- [Privacy](#privacy)
- [Language and accessibility](#language-and-accessibility)
- [How the work is done](#how-the-work-is-done)
- [The order](#the-order)
- [Where it stands](#where-it-stands)

## Trust and permissions

carlOS's equivalent of Android's binder and permission service, or of a desktop's D-Bus with
polkit, is **the host API**: apps never see the system (they are web pages in frames, each in a
partition of its own); what they may do goes through the shell, which decides. Under it the backend
talks to the real services (NetworkManager, ModemManager, BlueZ, elogind, UPower) as the user,
with polkit allowing the user what the phone needs.

What holds today:

- **Apps are sandboxed by construction**: a site, a PWA or a Light app runs in a controlled frame
  with its own storage, and cannot reach the shell's page, the backend or another app.
- **Host API calls are checked**: each method needs a capability the app was granted
  (`system:battery`, `system:network`, `notifications`), its arguments are checked before anything
  acts, and refusals are logged. What an app asks for is declared in its record (`uses`) and
  allowed by the person at install (the Store's install sheet), and can be changed after (the
  installed app's page).
- **Components are kept to their slot**: a lock screen, a home or a keyboard may call only its own
  namespace, and its frame reaches only its own origin.
- **Secrets stay with the system**: the PIN is the user's password, checked by `unix_chkpwd` with a
  doubling wait after wrong tries; a lock never sees a digit.

What is missing:

1. **Web permissions are not part of the model.** A site's or a Light app's request for the camera,
   the microphone, the location, notifications through the web API, the clipboard or a file is
   decided by one rule in `lib/frame.js`: downloads allowed, everything else denied. It is safe, but
   it means WhatsApp cannot record a voice note and a map cannot find the person, and it bypasses
   the `uses` the person allowed. What an app declares and what it can do must be one thing.
2. **No asking at the moment of use.** Capabilities are granted at install or never; there is no
   prompt when an app first asks for something it declared but was not given, and nothing it did not
   declare can ever be asked for (the right default, but it should say so to the developer).
3. **No signs while something is in use**: nothing on the status bar says the camera, the
   microphone or the location is being used, or by which app.
4. **No one place to see and take back what was allowed**, across apps and by permission (which apps
   may use the microphone), beyond each installed app's page.
5. **The shell's page has all of the backend.** It is carlOS's own code and the only page that
   speaks to the backend, which is right, but it means a flaw in the page (text from a message or a
   notification drawn as markup) would be a flaw with the backend's reach. The page's templates
   escape what they draw; this should be checked as a rule (no raw HTML from data), and the backend's
   methods that change the system should be few and narrow.

**Proposal: one permission broker.** A single table of permissions (camera, microphone, location,
notifications, clipboard, files in a folder, contacts, calls, SMS, the network for a component),
each with what it covers, how dangerous it is, and its words for the person. For every request,
whatever the way it comes (a host API call, a frame's web permission request):

- refused at once if the app's record does not declare it;
- allowed if the person allowed it (at install, or "always" at a prompt);
- otherwise a prompt in the shell, naming the app and the permission: *Allow once*, *Allow while
  using*, *Don't allow*; the answer kept per app;
- logged, and shown on the status bar while it lasts (camera, microphone, location);
- one Settings page, Privacy › Permissions, by permission and by app, to see and take back.

The frame's web permission handler and the host API's capability check both become calls to the
broker. This is the "solid architecture" piece: one decision point, declared up front, approved by
the person, visible while used, revocable.

## The system underneath

What holds: Alpine with postmarketOS's device layer, OpenRC and elogind, the backend as the user,
polkit for NetworkManager and ModemManager, images signed packages from carlOS's own repository,
ssh off unless an image is made with keys.

What is missing:

1. **The user is root without a password.** Phone images write `user ALL=(ALL) NOPASSWD: ALL`, and
   the user has no password until a PIN is set. Anything running as the user (a flaw in the
   backend, a future terminal on the phone) is root with no question. It was convenient while
   carlOS grew; a serious OS cannot ship it.
2. **No root helper for what the system needs root for**: installing updates, setting the time, the
   modem's and the radios' corners polkit does not cover. The Updates page writes a request for a
   runner that does not exist yet (ARCHITECTURE.md, Next, item 4).
3. **No disk encryption**: a lost phone's data is readable off its storage.
4. **The firewall** is postmarketOS's default; nothing says what carlOS listens on (nothing, without
   ssh) as a checked rule.

**Proposals:**

- **A root helper with fixed verbs** (`carlos-root`, a small program the backend asks over a socket
  only the user's session can open): `upgrade` (apk upgrade from carlOS's and Alpine's signed
  repositories), `set-time`, and the few more the system needs, each verb checked, nothing else;
  polkit or the socket's owner deciding who may ask. Then **no sudo for the user** in images
  (`NOPASSWD` gone; sudo kept for a developer setting that asks for the password).
- **The PIN as the account's password from the first use** (the onboarding sets it), so the lock,
  sudo for developers and a future encryption key are one secret.
- **Encryption**: postmarketOS's full-disk encryption at install (its unlocker in the initramfs) is
  the shortest way; to try on the phone, with what it costs to boot.
- **A listening check**: a test that boots an image and finds no open port (ssh only on a developer
  image).

## Updates and the release cycle

What holds: carlOS is built from a commit (`phone/build.sh`), packaged and signed with carlOS's key
(`scripts/build-packages`), published as an apk repository (`scripts/publish-packages`) with a
GitHub release beside it; phones update with `apk upgrade`; measurements are kept per change.

What is missing:

1. **Versions are not a contract.** 0.2.0 was published, then rebuilt seven times as 0.2.0-r1 to
   r7 with its release's files replaced and its tag left on an older commit. A version must name one
   build, forever: a fix is 0.2.1.
2. **No automatic checks.** No CI: tests, typechecks and the end-to-end tests run on the laptop when
   someone remembers. A release can go out with a red test.
3. **Not everything is signed.** The apk repository is; the catalogue (fetched from GitHub's `main`)
   and the Light bundles (checked by size only) are not (ARCHITECTURE.md, Next, item 3).
4. **No updates on the phone itself**: the Updates page cannot install (no root helper), and the
   phone's Alpine and postmarketOS packages get security fixes only when someone runs `apk upgrade`
   over ssh.
5. **No channels and no way back.** Every build goes to every phone; a bad one is undone by hand.
6. **Images are made by hand** on the Mac, not with each release.

**Proposals:**

- **One release process, written and scripted** (`scripts/release VERSION`): from a clean tree on a
  tagged commit, run every check, build both architectures, build and sign the packages and a phone
  image, write the release notes from the commits since the last tag, publish to a **testing**
  channel; promote to **stable** after a day on the phone. Semantic versions: `0.2.1` a fix, `0.3.0`
  new features, a tag per version, never moved.
- **Checks before every commit** (`scripts/check`, on the laptop; no hosted CI): the page's and the backend's tests and typechecks, the
  checks, `apps/catalogue.py`; the end-to-end tests on a schedule.
- **Sign the catalogue and the bundles** with the package key; the backend refuses what does not
  verify.
- **Updates from the phone**: the Updates page checks the channel, shows what changes, installs
  through the root helper, and keeps the previous carlOS packages for a rollback; Alpine's security
  updates installed the same way, on a schedule, while charging.

## Making an app

What holds: `apps/README.md` explains the kinds, the record, the catalogue, a Light app, a lock
screen and adapters; Light apps are made with `light new` and tested with `light test`;
`@carlos/host` is the client; the catalogue is a pull request.

What is missing:

1. **A reference for the host API**: every method, its capability, its arguments, its answers and its
   errors, with the permission each needs, generated from the one table the host checks
   (`lib/host-api.js`) so it cannot drift.
2. **A template**: `light new` makes a Light app; nothing makes a carlOS app with its record, its
   `uses`, the host client, a dev stand-in and a test against carlOS's rules. Lock screens and homes
   are made by copying one.
3. **Trying it on a phone** is the Mac's build and an image; a developer needs to install their bundle
   on a phone or a VM directly (a developer setting: install from a folder or an address).
4. **Review and identity**: who checks an app before the catalogue lists it, against what (its
   `uses`, its adapter's rules, its terms), and how an app's later version is known to come from the
   same author (signing per author, or the catalogue's signature).
5. **App updates**: a Light app's new version in the catalogue reaches installed phones only by
   reinstalling (ARCHITECTURE.md, Next, item 3).

**Proposals:** a `docs/apps/` guide in three parts (making, testing, publishing), the host API
reference generated from its table, `light new carlos-app` as a template, a developer install, a
written review checklist, and updates per app in the Store.

## Robustness: logs, crashes, recovery, data

1. **Logs are hard to read past 100 lines** (postmarketOS's logbookd keeps an SQLite database,
   and `logread` shows only its last 100 lines by default): the lines of a bad night are still
   there, but not in view. carlOS now logs through BusyBox syslogd to a rotated file
   (`/var/log/messages`, about 5 MB), so the lines survive a crash or a dead battery; what is still
   missing is one way to collect them for a bug report.
2. **Crashes**: a backend or Chromium crash ends the session and greetd starts another (about 15 s);
   nothing records why, nothing tells the person, nothing notices a crash loop.
3. **No safe mode and no factory reset** from the phone: a broken setting or package with no way
   back but reflashing.
4. **The person's data has no backup**: tasks, contacts, messages, photos live in the state folder
   and nowhere else.
5. **Hang protection**: the IPA hang showed a kernel driver can freeze every network change; the
   backend should time out its system calls and say so rather than wait forever.

**Proposals:** a way to send the journal (BusyBox syslogd's rotated file, now) for a bug report in
Settings › About; a crash
record and a crash-loop guard (three crashes in a minute: start with every component on its
fallback and say so); Settings › Reset (keep apps, or everything); export and import of the
person's data, encrypted; timeouts on every system command.

## Privacy

What holds: no telemetry, no account, no cloud; sites blocked from trackers in the Browser; looks
and keyboards kept from the network; the lock's privacy choices.

What is missing: tracker blocking for installed sites (Browser frames only today), uninstalling
clears the app's own partition (now done), the permission
broker and its indicators above, and a plain privacy statement of what carlOS stores and where.

## Language and accessibility

1. **English only.** Every word of the interface is in English; the person using it every day reads
   Portuguese. A serious OS needs its words in one place, translated (Portuguese first), with dates,
   numbers and the keyboard's language following the person's choice.
2. **No screen reader and little for accessibility**: text size exists and the contrast rule is
   checked; nothing speaks the screen, and the views' labels for assistive technology are not
   checked as a rule.

**Proposals:** the shell's words through one translation table (Light's locale), Portuguese
(Brazil) as the second language; an accessibility pass with a check that every control has a
name; later, a screen reader (Chromium's own, on Linux, through AT-SPI and Orca, to try).

## How the work is done

1. **No CI** (above), and `phone/smoke.sh` still drives the old Phosh session.
2. **Several sessions share one tree**: another session's commit took this one's files twice;
   committing named files is the rule, and CI would catch a broken commit either way.
3. **Phone testing is by hand** and by the person's finger; a scripted phone check (boot, lock,
   home, type, call, sleep and wake) through the debugging port and ssh, run before each release,
   would catch what the laptop cannot.

## The order

Proposed, most important first; each step ends tested, measured where it claims something, and
checked on the phone.

1. **The permission broker** (one table, declared plus approved, prompts, indicators, Privacy ›
   Permissions), the frames' web permissions and the host API both through it.
2. **The system's root**: the root helper with fixed verbs, no passwordless sudo, the PIN as the
   account's password.
3. **The release process**: `scripts/check` before every commit, semantic versions with fixed tags, `scripts/release`,
   testing and stable channels, the catalogue and bundles signed.
4. **Updates from the phone** through the root helper, with a rollback.
5. **Robustness**: the persistent journal and reports, the crash guard, reset, data export.
6. **Language**: the interface's words translated, Portuguese first.
7. **The app guide**: the host API reference, the template, developer install, the review
   checklist, app updates.
8. **Encryption**, accessibility and the scripted phone check.

## Where it stands

Built, tested and released: carlOS 0.3.0 to 0.3.3 (2026-12-07), installed on the Redmi through
Settings › Updates itself, from the stable channel. What is left is mostly checking on the phone.

| Area | Built | Left |
|---|---|---|
| Permissions ([permissions.md](permissions.md)) | The broker for the host API and frames' web permissions, prompts, signs, Settings › Privacy › Permissions, the Browser's Site permissions, installed sites' notifications, a source of position (the modem's GPS) | Checking on the phone: WhatsApp's voice note, a refusal, a take-back; whether the modem gives a GPS fix |
| The system's root ([updates.md](updates.md)) | `carlos-root` with fixed verbs; no sudo, no doas, root locked on images; the PIN set from carlOS | Busybox's `inotifyd`, `cryptpw`, `chpasswd` as the handler expects them, on the phone |
| Release ([releasing.md](releasing.md)) | Semantic versions from 0.3.0, `scripts/release`, `scripts/check` (on the laptop; no hosted CI), the testing channel | |
| Updates ([updates.md](updates.md)) | Settings › Updates through `carlos-root`: a daily check, the notice, what's new, install, restart, go back; the phone updated itself from 0.3.0 to 0.3.3 | Go back on the phone (from the next update on) |
| Robustness | The journal, Save a report, the crash-loop guard and safe mode, Reset, Save and Restore your data (encrypted with a passphrase) | On the phone |
| Privacy | Trackers blocked in installed sites; uninstalling erases the app's partition | A plain privacy statement |
| Language and accessibility ([translation.md](translation.md)) | Every word of the shell in English and Portuguese (Brazil), the language in Settings › Display; a check that every control has a name | The language in the first-use setup; lock and home packages' own words; a screen reader |
| Making an app ([apps/](apps/README.md)) | The guide, the generated host API reference, `apps/template`, the developer install, catalogue and bundle signing | |
| Encryption ([encryption.md](encryption.md)) | `scripts/phone-image --encrypt`, the Security page reading the truth | Building, flashing and measuring an encrypted image |
| The phone check | `phone/check.mjs` | Its first run on the phone |

