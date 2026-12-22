# Developing carlOS

How to work on carlOS itself: its interface, its backend, the phone build, the packages and the
website. To install carlOS, see [Install](../README.md#install); to propose a change, see
[CONTRIBUTING.md](../CONTRIBUTING.md). [`ARCHITECTURE.md`](ARCHITECTURE.md) is how the pieces fit,
[`ROADMAP.md`](ROADMAP.md) what comes next, and [`measurements.md`](measurements.md) what it costs.
[`docs/structure.md`](structure.md) says where each kind of file belongs.

## Contents

- [What you need](#what-you-need)
- [The interface](#the-interface)
- [The backend](#the-backend)
- [On a phone](#on-a-phone)
- [Virtual machines](#virtual-machines)
- [The website](#the-website)
- [The design](#the-design)
- [Releases](#releases)

## What you need

- Node.js 22 or later and pnpm.
- [Light](https://github.com/alantriesagain/lightstart), the framework the interface is built on, checked out beside this repository: `git clone https://github.com/alantriesagain/lightstart ../light`, then `pnpm install` in it. The interface, the backend and the website link Light's packages from there.
- Chromium, for the browser tests and the screenshot tools.
- For the phone and the packages: a Mac (see [On a phone](#on-a-phone) and [Virtual machines](#virtual-machines)).

## The interface

[`system/shell/`](../system/shell/) is the page carlOS shows: the lock screen, Start, search, the apps, the keyboard and the first-use steps. It is a Light app; [`system/shell/README.md`](../system/shell/README.md) maps its folders and [`system/shell/CONVENTIONS.md`](../system/shell/CONVENTIONS.md) holds its rules (logic in `src/lib/` with node tests, state in controllers, drawing in views).

```sh
cd system/shell
pnpm install
npx light serve        # then open the address it prints with ?backend=demo
pnpm test              # node and browser tests
pnpm check && pnpm typecheck && pnpm lint
```

In a browser tab the page runs on its demo backend, which answers the same contract as the real one from `public/demo/`. The address takes arguments: `setup=skip` starts set up, `unlock=auto` unlocks after the boot, `boot=fast`, `theme`, `background`, `accent`, `open=<app>` and `onboarding` (`src/app.js` lists them). A phone's size is 390 × 844; a desktop's is anything wider.

## The backend

[`system/backend/`](../system/backend/) is the program that runs on carlOS: it starts Chromium, installs the page as an installed web app, and answers the page over Light's desktop bridge ([`system/backend/contract.ts`](../system/backend/contract.ts) is the contract). It is TypeScript, compiled to a static binary by scriptc.

```sh
cd system/backend
pnpm install
pnpm typecheck
pnpm test              # includes end-to-end tests in headless Chromium (~70 s)
```

The tools in `system/backend/tools/` (`shot.ts` for screenshots, `memdump.ts` for memory) serve the newest page build; `CARLOS_WEB=DIR` points them at another.

### How the backend is built

The backend is a set of services on one host. A service is one module in `system/backend/src/` that
exports a factory declaring the methods the page may call and the events it may push:

```ts
export const musicService = (music: Music): Service =>
  defineService({
    name: "music",
    methods: [
      asyncMethod("musicLibrary", [], () => music.library()),
      asyncMethod("musicCovers", ["strings"], (args) => music.covers(args.strings(0))),
    ],
    events: [],
  });
```

- `system/backend/host/` is what every service shares: `run` and `runSync` for a command (a timeout that
  kills it, a secret on stdin and never in the arguments, never a rejection), the validation
  helpers in `check.ts`, `readJson` and `writeJson` (atomic) for a state file, the service model
  and `ServiceHost`, and `platform.ts`, what the system is (init, logind, network, audio, modem,
  root runner), read once at start and written to the journal.
- A method's arguments are checked against their kinds (`string`, `number`, `boolean`, `strings`,
  `value`) before the module runs; `method` wraps a synchronous function, `asyncMethod` one that
  answers a promise.
- `system/backend/services.ts` lists every service; `backend.ts` constructs the modules, and `ServiceHost`
  registers them on the bridge, refusing a method name declared twice. A service's events go
  through `host.emitter`, which drops one the service did not declare.
- Everything carlOS keeps is in one state folder, `--state`, by default the browser profile's
  parent: `/var/lib/carlos` on the image, `~/.local/share/carlos` on a phone.
- `writeJson` is for state files, never for a folder something watches: its temporary file sits
  beside the target. The root runner fires on any file in `requests/`, so `security.ts` writes a
  request (a PIN, maybe) one folder up and renames it in.

To add a method: declare it in `system/backend/contract.ts` (the page reads its types there), add it to its
module's service, answer it in the demo backend (`system/shell/src/lib/backend/demo/handlers.ts`), and
test it in the module's test file. `test/parity.test.ts` fails, naming the difference, until the
services, the contract and the demo list the same methods and events. A new module is a new file
in `system/backend/src/` with its factory, a line in `services.ts` and its construction in `backend.ts`.

The backend is compiled by scriptc, which refuses some forms node accepts. `pnpm build` compiles it
for this machine; build it after a change to see them. The rules are in Light's
`packages/light/native/probes/README.md`; the ones met most here: values from outside are `unknown`
and narrowed with `typeof`, `instanceof` or `Array.isArray`; functions live in fields of class
instances, never in a `Map` of constructors; a class instance is copied into a plain record before
`JSON.stringify`; a long-running child (a camera pipeline, a monitor) keeps its own `spawn`, typed
listeners in TypeScript.

## On a phone

The phone build is tried on a phone that runs [postmarketOS](https://postmarketos.org) with Phosh kept beside carlOS, so a log out leads back to a working phone while carlOS is in progress. How the pieces fit is in [`ARCHITECTURE.md`](ARCHITECTURE.md) and the interface's layout in [`design/GUIDELINES.md`](../design/GUIDELINES.md).

- `distribution/build.sh` builds the phone's binaries and the page on a Mac (`CARLOS_MAC=user@host`): the backend cross-compiles for aarch64 musl, so no Linux VM is needed. The result is `platforms/phone/dist/carlos-phone.tgz`. It builds against the Light commit carlOS pins in `LIGHT`, and stops when Light's checkout here or on the Mac is on another one; `scripts/pin-light` moves the pin to the checkout's commit, committed with the change that needs it.
- `platforms/phone/install.sh [--autologin] HOST` installs that build on a phone over ssh, as a session on the login screen; `--autologin` makes the phone start in carlOS. `HOST` is an ssh host alias for the phone.
- `platforms/phone/smoke.sh HOST` checks a build on the phone, nested inside Phosh: the page is ready, a tab loads, the GPU is hardware, and what a website sees. Run it from Phosh, not from the carlOS session.
- `distribution/scripts/phone-image-mac excalibur [--ssh KEYS.pub] [--root none|development]` builds carlOS's image for the Redmi Note 9 Pro Max on a Mac (`distribution/scripts/pmb-vm`, an Alpine VM with pmbootstrap, native arm64) from postmarketOS's device packages and carlOS's published packages, into `images/carlos-VERSION-excalibur/`; its `flash.sh` flashes it with fastboot and erases the phone. `--root` sets the image's [root policy](updates.md#root-policy): `none`, the default, gives no way to root; `development` gives sudo with no password.
- `platforms/phone/install.sh`, `platforms/phone/try-packages`, `platforms/phone/check-updates.mjs` and `sudo logread` need sudo on the phone. They are development tools: on a carlOS image they work only under the `development` root policy, and an image built with the default has no sudo.
- To try a change on the phone, build the packages on the Mac (`distribution/scripts/build-packages`, which needs no release) and install the ones changed with `platforms/phone/try-packages HOST NAME...` (it copies the newest builds over and `apk add`s them; a kernel needs a restart). Publish, release and make an image only once a change is done; an image is for what only a first boot shows.
- The phone runs OpenRC: its logs are `sudo logread` (postmarketOS's logbookd; `/var/log/messages` on Alpine), carlOS's under `carlos-session`. [`platforms/phone/reboot-bootloader.c`](../platforms/phone/reboot-bootloader.c), built static with `zig cc -target aarch64-linux-musl -static`, restarts it into fastboot for a flash, as OpenRC's `reboot` takes no argument.
- The fast loop for the interface: `system/shell/build.sh DIR`, then `CARLOS_WEB=DIR platforms/phone/smoke.sh HOST` lays the new page over the installed build without a new backend.

Putting Linux on a phone in the first place is what the guides and [`skills/carlos/`](../skills/carlos/SKILL.md) cover, and the [devices repository](https://github.com/trycarlos/devices) has each phone's notes.

## Virtual machines

`platforms/desktop/desktop-image amd64|aarch64 [--channel stable|testing] [--ssh KEYS.pub] [--root approved|development]` builds carlOS's desktop image: an Alpine Linux virtual machine with `carlos-desktop`, from carlOS's published packages. It boots Alpine's cloud image in QEMU, installs and prepares the image, and writes `images/carlos-VERSION-ARCH.qcow2` here. It runs without root on a machine of the image's architecture (KVM on Linux, HVF on Apple Silicon); no pmbootstrap or postmarketOS. `--ssh` keeps openssh-server with those public keys (a test image). The image's user is `user`, without a password; a PIN is set in Settings. `--root` sets the image's [root policy](updates.md#root-policy): `approved`, the default, lets doas run only `/usr/bin/as-root`, so you type `doas /usr/bin/as-root <command>` and, once a PIN or password is set, approve the command on the screen; `development` keeps passwordless doas for every command.

`distribution/scripts/phone-vm-image amd64|aarch64 [--phone]` builds the postmarketOS phone system in a VM, with pmbootstrap on a Linux PC, from the same published packages. It needs sudo, keeps your own pmbootstrap configuration untouched (the VM's is `~/.config/pmbootstrap_carlos-vm.cfg`) and writes `images/carlos-VERSION-ARCH-phone.qcow2` here. `--phone` adds `carlos-phone-screen`, a phone's screen. `CARLOS_VM_PIN=DIGITS` builds one with a PIN instead. The VM's root policy is always `development`: sudo asks for no password. `aarch64` builds under emulation and is slow.

The VM gets the desktop mode automatically: movement over the shell comes from its pointer, and the session recognises the machine and draws the cursor in software, since virtio-gpu and QXL often draw it badly. The pointer uses Alpine's `capitaine-cursors`. Desktop shortcuts (`Super` is Mod4, `Alt` is Mod1): `Super` alone opens Start, `Alt+Tab` switches windows (`Alt+Shift+Tab` back), `Super+D` shows the desktop, `Super+Left`/`Right` snap, `Super+Up`/`Down` maximize and restore, `Alt+F4` closes the window, `Super+L` locks, `Super+A` opens search, `Super+N` the notifications, `Super+E` Files, and `Super+1`…`Super+9` launch the first nine apps.

## The website

The website is its own repository, [trycarlos/website](https://github.com/trycarlos/website), published
at [trycarlos.dev](https://trycarlos.dev); its live phone frames the interface's own build, served
at [os.trycarlos.dev](https://os.trycarlos.dev). Work on it in that checkout, not in this one.
That build is carlOS's, so carlOS publishes it: `distribution/scripts/publish-web` builds the
interface on its demo backend and pushes it to trycarlos/os. The website only loads it by its
address; neither repository reads the other's files.

## The design

[`design/`](../design/) holds [`GUIDELINES.md`](../design/GUIDELINES.md) (how carlOS looks and why), the design system ([`design/system/`](../design/system/), which also writes the interface's `tokens.css`) and the screens' canvases for the phone and the desktop ([`design/mobile/`](../design/mobile/), [`design/desktop/`](../design/desktop/)). `node ../light/packages/cli/bin/light.js design:build mobile` (or `desktop`, `system`) from the repository's root renders them, after `pnpm install` there.

## Releases

carlOS's packages come from its own signed apk repository,
[packages.trycarlos.dev](https://packages.trycarlos.dev): the packages, how they are built, signed
and published are in [`distribution/README.md`](../distribution/README.md). Ready-made phone images and the
web installer come next.
