# Photos

Photos is carlOS's pictures as a Light app of its own: the grid by day with its thumbnails, the
empty state when there are none, and a viewer that opens a photo, swipes to its neighbours, shows
its Info and deletes it. It replaces, in a later step, the Photos drawn inside the shell's page.

It asks carlOS for `photos:read` and `photos:write`. `photos.scan` indexes Pictures into the
`photo` model, `photos.thumbs` answers up to 60 names per call, `photos.view` gives a photo at
screen size, and `photos.delete` removes it from Pictures and the rows. The rows themselves come
over the host API's channel as Light's own stores (`@carlos/host/stores`), so `liveRows` and the
`photo` model work exactly as they do in the shell.

## Routes

The route is the state. `/` is the grid; `/photo/:name` is the viewer on that photo, with the grid
kept under it so the scroll is still there. A tap on a cell navigates to the photo's route, closing
goes back to `/`, and the Camera opens `/photo/<encoded file name>` after a shot. Swiping to the
next or previous photo navigates to its route.

## Sleeping

The grid's scroll position and the open sheet are props bound to the `resume` adapter, so an app
carlOS puts to sleep comes back with its grid where it was and its sheet still open. The photo is
in the route, which the shell keeps with the window. `setResumeKey(info.window)` runs before the
controllers bind, and a window that is not a resume (`info.resumed` is false) clears its stale keys.

**A tab has no photos.** The host API's stand-in serves no `photos.*` and no store frames, so the
app keeps its rows in the generated worker's memory stores and shows "No photos yet." The one
exception is the sleep check, which sets `window.__carlosDev`: `src/seed.js` then answers a few
demo rows so the check can scroll the grid and open a photo.

## Structure

| Path | What |
|---|---|
| `src/app.js` | The web host, the theme, the root view, the dev stand-in, and the resume key |
| `src/connect.js` | The shell's stores in carlOS, the worker's memory stores in a tab |
| `src/controllers/photos.js` | The rows (`liveRows`), the thumbnails and views, the calls |
| `src/controllers/photos-state.js` | The scroll and the sheet, bound to `resume` |
| `src/views/photos-grid.js` | The heading, the days, the cells and the empty state |
| `src/views/photos-viewer.js` | The photo on black, its band, its sheet, swipe and zoom |
| `src/lib/photos.js` | The days, the labels, the route mapping and the thumbnail batches |
| `src/locales/en.js`, `src/locales/pt.js` | The app's words, English and Portuguese |
| `check/sleep.json` | Scrolls the grid, opens a photo, for `apps/check --sleep` |
| `test/photos.test.js` | The days, the route mapping and the batches |
| `test/empty.browser.test.js` | The app in a tab, with no rows and no `photos.*` |
| `app.json` | The catalogue record: kind `light`, `system`, `uses: ["photos:read", "photos:write"]`, `api: 2` |
| `build.sh` | Builds with `light build`, writes `bundle/` and `files.json`, copies it into the page |

## Build

The app links a Light checkout (see `package.json`), so install once with `pnpm install`, then:

```sh
sh build.sh
```

`build.sh` runs `light build`, replaces `bundle/` with the build's files and writes
`bundle/files.json`: the version from `app.json` and every file with its size, sorted by path. It
also copies the bundle and record into `shell/app/public/apps/photos/`. Raise `version` in
`app.json` on every change before rebuilding.
