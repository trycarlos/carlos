# Music

Music is carlOS's music as a Light app of its own: the collection of albums, an album's tracks, and
now playing as a remote for the system's player. It replaces, in a later step, the Music drawn
inside the shell's page.

It asks carlOS for `music:read` and `media`. The `album` and `track` rows come over the host API's
channel as Light's own stores (`@carlos/host/stores`), so `liveRows` and the models work exactly as
they do in the shell. `music.scan` reads the library, `music.covers` answers up to 60 albums' covers
per call, and the player is the shell's: `media.play`, `media.toggle`, `media.next`,
`media.previous`, `media.seek`, `media.shuffle` and `media.repeat`. What plays arrives as the
mirrored value `media.now`, followed into a signal; the app advances the shown time by its own clock
while the track plays, because `media.now` carries the position as of `at`.

**Playback is not the app's to keep.** Songs play on with the app closed or asleep; the app only
asks and follows, so a woken app learns what plays from `media.now`.

## Routes

The route is the state. `/` is the collection; `/album/:id` is an album's tracks; `/now` is now
playing. Tapping an album opens its route; tapping a track calls `media.play(the album's track ids,
its index)` and goes to `/now`; the mini player in the collection shows `media.now` and opens `/now`.

## Sleeping

The collection's scroll is a prop bound to the `resume` adapter, so an app carlOS puts to sleep comes
back with its collection where it was. The route carries the rest, and `media.now` tells the app on
waking what plays. `setResumeKey(info.window)` runs before the controllers bind, and a window that is
not a resume (`info.resumed` is false) clears its stale keys.

**A tab has no music.** The host API's stand-in serves no `album`/`track` rows and no `music.*` or
`media.*`, so the app keeps its rows in the generated worker's memory stores and shows "No music
yet." The one exception is the sleep check, which sets `window.__carlosDev`: `src/seed.js` then
answers demo albums and tracks so the check can scroll the collection and open an album.

## Structure

| Path | What |
|---|---|
| `src/app.js` | The web host, the theme, the root view, the dev stand-in, and the resume key |
| `src/connect.js` | The shell's stores in carlOS, the worker's memory stores in a tab |
| `src/controllers/music.js` | The rows (`liveRows`), the covers, `media.now`, and the player's calls |
| `src/controllers/music-state.js` | The collection's scroll, bound to `resume` |
| `src/views/music-collection.js` | The album grid, the empty state and the mini player |
| `src/views/music-album.js` | An album's cover, name and tracks |
| `src/views/music-now.js` | The cover, title, scrubber and controls |
| `src/lib/music.js` | Time and year text, track order, the shown position, cover batches and routes |
| `src/locales/en.js`, `src/locales/pt.js` | The app's words, English and Portuguese |
| `check/sleep.json` | Scrolls the collection, opens an album, for `apps/check --sleep` |
| `test/music.test.js` | Time, year, track order, the shown position, covers and routes |
| `test/empty.browser.test.js` | The app in a tab, with no rows and no `music.*` |
| `app.json` | The catalogue record: kind `light`, `system`, `uses: ["music:read", "media"]`, `api: 2` |
| `build.sh` | Builds with `light build`, writes `bundle/` and `files.json`, copies it into the page |

## Build

The app links a Light checkout (see `package.json`), so install once with `pnpm install`, then:

```sh
sh build.sh
```

`build.sh` runs `light build`, replaces `bundle/` with the build's files and writes
`bundle/files.json`: the version from `app.json` and every file with its size, sorted by path. It
also copies the bundle and record into `shell/app/public/apps/music/`. Raise `version` in `app.json`
on every change before rebuilding.
