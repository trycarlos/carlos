# Working on carlOS

carlOS is a phone OS on Linux, and this repository is also where the guides for putting Linux on a
phone live. `README.md` maps the folders; `PLAN.md` is what is being built and why,
`measurements.md` what it costs, `design/GUIDELINES.md` how it looks. The interface is built on
[Light](https://github.com/alantriesagain/lightstart), checked out beside this repository
(`../light`); its own `AGENTS.md` covers it.

Notes about your own machines (hosts, paths, devices) go in `CLAUDE.local.md` at the repository's
root, which git ignores. Never put a password, a key, a token or a PIN in a file, a command or a
commit.

## The areas

| Area | Folder | Checked with |
|---|---|---|
| The interface (a Light app) | `shell/app/` | `pnpm test`, `pnpm typecheck`, `pnpm check`; `npx light serve` and `?backend=demo` for the page in a tab |
| The backend (Chromium, the system) | `shell/` | `pnpm test` (headless Chromium), `pnpm typecheck` |
| carlOS on a postmarketOS phone | `phone/` | `phone/build.sh`, then `phone/smoke.sh` on the phone (an ssh host alias named `phone`) |
| The website | `website/` | `pnpm test:e2e`; `scripts/deploy.sh` publishes it |
| The design | `design/` | `light design:build` from the root renders the canvases |
| Guides, phones, apps, the skill | `skills/carlos/`, `phones/`, `apps/` | `CONTRIBUTING.md` |

`DEVELOPMENT.md` has the commands for each area, and how the backend's services are built;
`ARCHITECTURE.md` how the shell, the backend, the apps and the system fit together;
`apps/README.md` the app record and how to add an app. `shell/app/CONVENTIONS.md` holds the interface's rules: logic in `src/lib/` with node tests, state and
behaviour in controllers, drawing in views with `html` templates, `lc-*` components where one fits.

## Building

- The interface and the backend build anywhere with Node and pnpm.
- The phone's backend cross-compiles for aarch64 with scriptc and zig; `phone/build.sh` runs that on
  a Mac (`CARLOS_MAC=user@host`), in a clone of its own.
- The packages and the phone and VM images build in an Alpine VM on a Mac (`scripts/pmb-vm`,
  `scripts/build-packages`, `scripts/phone-image-mac`).

## Changes

- Small commits, each named for its area: `shell/app: …`, `phone: …`, `website: …`,
  `phones: xiaomi-curtana, …`. Commit only the files you changed, by name.
- Measure before and after a change that claims to save something, and write the numbers in
  `measurements.md`.
- `ARCHITECTURE.md` describes carlOS as it is. A change to how the pieces fit together (a new
  service, slot, app kind, package, a moved responsibility, a step of its Next done or changed)
  updates it in the same commit; before committing, read the sections your change touches and fix
  what is no longer true.
- A subagent never commits, stashes, resets or checks out, and agents working at once get disjoint
  files.
