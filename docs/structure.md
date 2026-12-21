# Repository structure

carlOS is one repository for the operating system's interface, backend and system glue, its build
and packaging, its phones and desktops, and its documentation. Two sibling checkouts hold the
interface toolkit and the devices; three more repositories live apart.

## The layout

```structure
AGENTS.md
apps
blueprints
.claude
CONTRIBUTING.md
design
distribution
docs
.github
.gitignore
LICENSE
LIGHT
package.json
packages
platforms
pnpm-lock.yaml
README.md
scripts
skills
system
```

| Top level | Holds | Does not hold |
|---|---|---|
| `system/backend/` | The backend (Chromium, the system, its services and the host contract), built with scriptc | The page's views and controllers |
| `system/shell/` | The page: the interface as a Light app (`src/`, `test/`, `icons/`, `public/`) | Backend services |
| `system/ai/` | The AI host (`host/`) and the task suite (`suite/`) | The shell's AI relay (that is in `system/backend/`) |
| `system/native/` | Native helpers and the `carlos-lock` Wayland client | APK recipes |
| `system/services/identity/` | Identity daemon, gateway launcher, lock supervision and C client | Lock rendering and compositor policy |
| `distribution/apk/carlos-sway/` | carlOS compositor recipe and lock admission patch | The system-wide Sway installation |
| `apps/` | App records and sources (`apps/<id>/app.json`, `bundle/`, `catalogue.json`, `.sig`) | The shell's own page, which is `system/shell/` |
| `packages/` | Shared JavaScript/TypeScript packages (`@carlos/*`) used by the page, backend, apps and AI | Standalone installable apps |
| `platforms/` | Platform-specific code and tools: `platforms/phone/` (session, install, smoke, dev, benches, checks) and `platforms/desktop/` (desktop image and disk writer) | Shared build or packaging scripts |
| `distribution/` | Packaging and release distribution: `apk/` recipes and files, `keys/`, `scripts/` (package build, publish, images, release, signing, drift), and `build.sh` (the phone/PC binaries build) | Platform session scripts |
| `docs/` | Project documentation, including `measurements.md`, `measurements/`, `api/`, `brand/`, `images/` and this file | Code or generated app bundles |
| `design/` | Design canvases, tokens, guidelines and assets; `design/system/` writes tokens into `system/shell/` | Product code |
| `blueprints/` | The architecture as one model (`blueprint.ts`, `model/*.ts`, `notes/`), built by `light blueprint` into the explorer (`site/`, ignored but for the README's boards) and `MODEL.md` | Diagrams drawn by hand, or a second model of the same thing |
| `scripts/` | Repository-wide developer scripts that stay at the root (`check`, `pin-light`, `host-api-reference`, `video`, `instagram-worker`) | Release, package, image or platform scripts (those are in `distribution/scripts/` or `platforms/`) |
| `skills/` | The carlOS skill, guides and phone helper scripts | Phone device folders or app sources |
| `.github/` | Issue forms and pull request template | CI workflows that run elsewhere |
| `.claude/` | Claude skill files kept in this repository | Machine-specific notes (`AGENTS.local.md`, ignored) |
| Root | `AGENTS.md`, `CONTRIBUTING.md`, `LICENSE`, `LIGHT`, `README.md`, `package.json`, `pnpm-lock.yaml`, `.gitignore` | Documentation that belongs in `docs/` |

## Where new things go

- **An app:** `apps/<id>/` with `app.json`, sources, a built bundle if it has one, then
  `light carlos:catalogue` (updates `apps/README.md`, `apps/catalogue.json` and the demo copy in
  `system/shell/public/demo/catalogue.json`).
- **A package:** a shared JS/TS package goes in `packages/<name>/`; an Alpine/apk recipe goes in
  `distribution/apk/<name>/` (or, if it belongs to one device, in the devices repository).
- **A device:** lives in the devices repository (github.com/trycarlos/devices): a folder
  `<vendor>-<codename>/` (`phone.json`, `README.md`, device files) and its packages in its
  `apk/<package>/`. It builds and publishes its own apk repository at
  packages.trycarlos.dev/alpine/v3.24/devices; carlOS never reads its checkout.
- **A platform:** `platforms/<name>/` with that platform's scripts and checks.
- **A doc:** `docs/`; measurements go in `docs/measurements.md` and data in `docs/measurements/`.
- **A script:** repository-wide checks and tooling go in `scripts/`; release, packaging, signing and
  image tooling go in `distribution/scripts/`; platform tooling goes in `platforms/<platform>/`.

## Sibling and separate repositories

- **Light** (`../light`) is the interface toolkit, checked out beside this repository; `LIGHT`
  pins the commit. `system/backend/light` is a symlink to it.
- **devices** is the devices repository at https://github.com/trycarlos/devices: one folder per
  phone (`<vendor>-<codename>/`, formerly `phones/`) and device APK packages under
  `apk/<package>/` (formerly the three device folders in `packaging/apk/`). It builds and publishes
  its own apk repository at packages.trycarlos.dev/alpine/v3.24/devices, with the same signing key,
  and carlOS never reads its checkout.
- **website** lives at https://github.com/trycarlos/website, apart from this repository.
- **The published package repository** is `trycarlos/packages`, served at packages.trycarlos.dev;
  `distribution/scripts/publish-packages` publishes it.
- The Store's app catalogue remains this repository's `apps/catalogue.json`, served from GitHub's
  `main` branch.
