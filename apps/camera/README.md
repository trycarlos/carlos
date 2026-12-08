# Camera

Camera is carlOS's camera as a Light app of its own: the viewfinder fills the frame, the shutter
takes a photo, switching cameras goes to the next lens, and the last photo's thumbnail opens Photos.
It replaces, in a later step, the Camera drawn inside the shell's page.

It asks carlOS for the `camera` capability. `camera.list` gives the lenses and the one in use,
`camera.select` switches, `camera.viewfinder` is the camera page the shell's loopback server serves,
and `camera.take` answers `{ path, preview }`: the photo in Pictures and its last frame for the
thumbnail. A photo opens through `apps.open("photos", "/photo/<name>")`; while Photos is still the
shell's own app it refuses the route, and the app asks for Photos alone.

## The viewfinder

The in-page Camera drew the viewfinder in a `<controlledframe>` at `cameraUrl()`, the shell's
loopback `/camera/?k=<token>` page. A Light app is not an Isolated Web App, so it cannot create a
controlled frame; it embeds the same page in a plain `<iframe>`. The page sends neither
`X-Frame-Options` nor a CSP `frame-ancestors` rule, so it can be embedded from the app's own origin;
its stream request (`/camera/stream?k=<token>`) is same-origin to the page inside the frame, with
the token in the address the shell gave. The frame is removed while the app is not visible, which
stops the stream the way the in-page app's start/stop scripts did.

## Structure

| Path | What |
|---|---|
| `src/app.js` | The web host, the theme, the root view, the dev stand-in, and the resume key |
| `src/controllers/camera.js` | The lens list, the viewfinder, the shutter, switching and Photos |
| `src/views/camera-root.js` | The viewfinder iframe, the chip, the band's three controls and the messages |
| `src/lib/camera.js` | The labels, the next lens, the shapes, the Photos fallback and the thumbnail state |
| `src/locales/en.js`, `src/locales/pt.js` | The app's words, English and Portuguese |
| `src/styles.css` | The full-bleed viewfinder and the band above the navigation bar |
| `test/camera.test.js` | The labels, switching, the shapes, the Photos fallback and the thumbnail |
| `test/unavailable.browser.test.js` | The app in a tab, with no `camera.*` answer |
| `app.json` | The catalogue record: kind `light`, `system`, `uses: ["camera"]`, `api: 2` |
| `build.sh` | Builds with `light build`, writes `bundle/` and `files.json`, copies it into the page |

## Sleeping

The chosen lens is a controller prop bound with `sync: "resume"`. On start the app asks
`camera.list`; if the backend came back on another lens, it selects the remembered one. The
thumbnail is kept for the session only: a woken app shows the lens it was on, not the photo it took
before sleeping.

**A tab has no camera.** The dev stand-in answers `app.info` and nothing of `camera.*`, so the app
shows "No camera on this device." and draws no viewfinder.

## Build

The app links a Light checkout (see `package.json`), so install once with `pnpm install`, then:

```sh
sh build.sh
```

`build.sh` runs `light build`, replaces `bundle/` with the build's files and writes
`bundle/files.json`: the version from `app.json` and every file with its size, sorted by path. It
also copies the bundle and record into `shell/app/public/apps/camera/`. Raise `version` in
`app.json` on every change before rebuilding.
