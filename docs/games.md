# Games: finding, installing and playing games on carlOS

**Status: proposal, for review (2026-12-09).** Nothing here is built. The design is
[`design/games`](../design/games/) (three concepts to choose from, and what the Games API gives a
game); this is the plan for building it on what carlOS already has: the Store, its catalogue, the
carlOS API and the window's sleep.

## Contents

- [What exists](#what-exists)
- [One app, two icons](#one-app-two-icons)
- [The decision first: which concept](#the-decision-first-which-concept)
- [Two kinds of game](#two-kinds-of-game)
- [Games in the catalogue](#games-in-the-catalogue)
- [The game layer, for every game](#the-game-layer-for-every-game)
- [The Games API](#the-games-api)
- [Previews: replays, not videos](#previews-replays-not-videos)
- [Building blocks: @carlos/games](#building-blocks-carlosgames)
- [The first game: Solitaire](#the-first-game-solitaire)
- [The order of the work](#the-order-of-the-work)
- [Still to measure](#still-to-measure)

## What exists

- **The Store is built**: its views (`carlos-app-store` and its parts: discover, categories,
  installed, an app's page, the install sheet, Add a site) and its backend (`shell/src/store.ts`):
  the catalogue from `apps/<id>/app.json`, installing a site, a PWA or a Light app. A game that is
  a site or a PWA can be installed today; nothing calls it a game.
- **Opening an app at a place**: `apps.open(id, route)` (the desktop opens Files at a folder this
  way).
- **The carlOS API** (`docs/api/`) has what a game would reach for in part: `notify` (level 1,
  install permission `notifications`) and the window's mode, size and input (`system.window`,
  level 3, not released). It has no live tile an app fills, no vibration, no folder of an app's own
  in the person's files, and no event that says the app was paused or resumed.
- **Windows sleep** when memory is short (`controllers/sleep.js`): the least recently used hidden
  app first, never the one in front. A frame may go full screen (`fullscreen` is always allowed,
  `lib/permissions.js`). The screenshot (`controllers/screenshot.js`) and Do not disturb exist.
- **Not checked yet**: whether the web's Gamepad API reaches a page in a controlled frame, and
  whether a frame can be frozen and thawed (rather than put to sleep and reloaded).

## One app, two icons

The Store and Games are **one app with two icons**. The code, the catalogue, the backend and the
install path are the Store's; Games is the same app opened at its games.

- **A shortcut** is a new kind of launcher entry: a name, a mark and a colour, and the app and the
  route it opens (`{ id: "games", name: "Games", color: "#e51400", glyph: "gamepad", opens:
  "store", route: "/games" }`). Start, All apps and search list it as they list an app; its tile is
  its own; it can be pinned or not like any app. It installs nothing and has no permissions of its
  own: it is a door.
- **Two windows**: each icon opens its own window of the Store, so Games and the Store each have
  their own card in the switcher, with their own name and mark, and each keeps its own place.
  Opening the Games icon again goes back to the Games window.
- **Each looks like its own app**: in the Games window, the Store shows only games, in Games' places
  (the chosen concept's), with Games' name in its eyebrow and its red as its accent. In the Store
  window, games are one category among the others, and a game's page there offers Open in Games.
- **One catalogue**: a game is listed in both, installed once, removed from either.

The Store is `kind: "shell"` today, and `docs/apps-split.md` moves it out of the page late; the
shortcut works the same for an app of its own (a route in its bundle), so this does not wait on
that.

## The decision first: which concept

`design/games` draws three ways to find and launch games, and a fourth band the three share:

- **A · The hub**: one Metro hub, pivots play, discover, friends; your games as live tiles. The most
  carlOS, the least spectacle.
- **B · The console**: the game's art filling the screen, for a thumb or a controller, in portrait,
  on its side or on a television; quick resume; a game bar over any game.
- **C · The feed**: the catalogue's games played where they are, one per screen, Play or Keep; thirty
  a week and then it ends. It costs data and battery and must not become a social feed.
- **D · Made for carlOS**: what the Games API gives a game, outside Games: Start, the install sheet,
  the touch controls.

The recommendation is **A as the structure, C's feed as its discover pivot, and B's game bar and
quick resume as the in-game layer**: they do not conflict, and each is the strongest part of its
concept. The choice is the person's and comes before Games' own places are built; the shortcut, the
catalogue, the game layer and the API do not depend on it.

Games' colour is red `#e51400`, new to the palette, since every other colour belongs to an app; it
goes into `design/system/tokens.mjs` with the choice.

## Two kinds of game

Every game in Games is vetted: it is in carlOS's catalogue, reviewed and tried on the phone. A game
is either a web game (a site or a PWA, which works because carlOS is the web) or made for carlOS (a
Light app that also speaks the Games API). Nothing is drawn for a web game that a site cannot back.

| | Web game (a site or a PWA) | Made for carlOS |
|---|---|---|
| Install as an app | Yes: a tile, a window, no address bar | Yes |
| Full screen, the bar hidden | Yes | Yes |
| The game bar | Screenshot, Do not disturb, quit | The same, with when it last saved |
| Controller | The web's Gamepad API (to verify) | The same, its buttons mapped by carlOS |
| Pause | Freezes the frame (to verify) | The game is told, and saves |
| Saves | The site's storage, on this phone | Files › Games, kept through a reinstall |
| Back after closing | From the start, unless the site saved | Where you were |
| Live tile | Its icon and name; an adapter may read a turn (Lichess) | What the game sends |
| Notifications | If the site asks, as a site | `notify`, as the game |
| Touch controls | The page's own | Drawn by carlOS |
| Vibration | The web's `navigator.vibrate`, if it reaches the motor | Named effects through feedbackd |
| Offline | If it is a PWA that caches | Always: a bundle of files |

## Games in the catalogue

A game is an `apps/<id>/app.json` like any other, in the category `play`, with a `game` block the
Store's other places ignore and Games reads:

- `players`: `1`, `2`, `2-4`, `online`; `daily` when a new one comes each day.
- `controls`: what it plays with: `touch`, `keyboard`, `controller`.
- `offline`: true when it works without the network.
- `tested`: the device, the date, what works, as for every app.

Its icon, colour and screenshots are the game's own, as for any app in the catalogue.

The first web games are tried on the Redmi before they go in, the ones the design uses as examples:
Lichess (its adapter exists), Wordle, 2048, Universal Paperclips, A Dark Room, TETR.IO, Little
Alchemy 2, Celeste Classic, Hextris. A game goes in only if it works with touch on the phone, or
says plainly what it needs (a keyboard, a controller). No gambling, no paid loot boxes; ads and
trackers are counted and said on its page (the Browser's blocker already counts them).

Search in Games finds games in the catalogue only, and says so when it finds none.

## The game layer, for every game

What the system gives any game in Games, a web one included:

- **Full screen**: an installed game opens full screen with the bar hidden; a swipe up from the
  edge brings the bar back. Built on the window's mode, not the page's own full screen.
- **The game bar**: down from the top edge, or a controller's home button: the game's mark and name,
  the time and the battery, and Resume, Screenshot (the existing screenshot), Do not disturb (the
  existing one), Controls (for a game made for carlOS), Quit.
- **Pause**: opening the bar holds the game: a game made for carlOS is told (`app.paused`); a web
  game's frame is frozen, if a controlled frame can be (to verify), else it is only covered.
- **Quick resume**: the sleep that exists, said in the switcher (its list already says Asleep).
  Games asks the sleep to keep the game last left awake longest.
- **Controller**: verify the Gamepad API inside a controlled frame on the phone with a Bluetooth pad;
  if it does not reach the frame, the shell reads the pad and relays it.

## The Games API

New methods for the carlOS API, at the level being added to (3, while it is unreleased, or the
next). What is useful to every app is named for every app, not for games:

| Method or event | What it does | Permission |
|---|---|---|
| `tile.set({ eyebrow, text, sub })` | The app's live tile on Start: what it says now (Today's deal, 12 won) | `tile`, install |
| `system.vibrate(effect)` | A named feedbackd effect (`tap`, `drop`, `win`) | `vibrate`, install |
| event `app.paused`, `app.resumed` | Sent when the window is covered, sleeps, or comes back | none |
| `games.save(data)`, `games.load()` | A save kept in Files › Games › the game, through a reinstall | `games:saves`, install |
| `games.progress({ done, total, names })` | What the game's page shows as progress | none |
| `games.controls([{ id, label }])` | Buttons carlOS draws over the game, sent to it as presses | none |

The install sheet lists each permission in words, as the design draws it. Each method gets its row
in the tables, `docs/api/` is generated again, and `@carlos/host` follows.

carlOS signs every save and progress file it writes with an HMAC-SHA256 keyed by a per-device secret
that only the backend uses, kept in carlOS's own state folder (`game.key`, mode 0600; on a phone
`~/.local/share/carlos`), not among the games' files and never given to a game. The signature covers
the app's id, the file's kind and the exact data, and is stored beside the data as
`{ "v": 1, "data": …, "mac": "…" }`, so a file edited by hand in Files is noticed (`games.load()`
answers it with `intact: false`, and `games.progressRead()` does the same for progress). It does not
catch someone who goes looking for the key in carlOS's state folder (the same user, or root) and
signs an edited file with it: it is a check against crude edits, not a lock. An edited save is always answered, never refused or
deleted: the person's files are theirs, and the game decides what an edited save means.

## Previews: replays, not videos

A preview in the feed, on a game's page or in a shared message is not a video: it is a **replay**, a
small script the game itself plays. A game made with the Games API ships its previews in its bundle
and plays them in a preview mode; carlOS never records the screen.

- **A replay** is JSON: the game's id and version, the seed of the deal or level, its settings, and
  the moves with when each happened (`{ "v": 1, "app": "solitaire", "version": "1.0.0", "seed":
  41712, "settings": { "draw": 3 }, "steps": [{ "at": 1200, "move": … }] }`). What a move is belongs
  to the game; carlOS only carries the file. A whole game of Solitaire is a few kilobytes.
- **The preview mode**: the game's own route `/preview?replay=<file or data>` plays the replay in a
  loop, without input. In that mode the host answers `app.info` with `preview: true` and refuses
  `games.save`, `tile.set`, `system.vibrate` and `notify`, so a preview changes nothing; it has no
  network, and its frame is the only one live in the feed at a time, paused when scrolled away.
- **In the record**: `game.preview: { "replays": ["previews/opening.json", "previews/finish.json"] }`
  names the replays in the bundle; the feed and the game's page take the first, a person can step
  through the rest. A game without replays shows its art, as a web game does.
- **Repeatable**: the same replay plays the same on every phone and in `apps/check`, which opens each
  replay headless and fails a game whose replay throws or does not end.
- **Shared**: a game may record a person's own play as a replay (Solitaire's "Share this win") and
  hand it to `games.share(replay)`, which sends it as a file (Messages, or saved to Files); opening
  one plays it in the game's preview mode, and Play deals the same seed.
- **Web games** cannot be replayed this way: they keep their icon and art, or an adapter's still,
  never a recording.

## Building blocks: @carlos/games

What games have in common is a package each game bundles (as apps bundle `@carlos/ui`), not the
carlOS API: drawing a card, shuffling or dragging a pile happens inside the game's own frame and
needs nothing from the system, and a look frozen into an API level could never change. The API
carries only what crosses the frame: saves, the tile, vibration, pause, and which theme the person
chose.

| Layer | What it gives | Games |
|---|---|---|
| `@carlos/games` | seeded random; the replay engine (seed, settings, timed moves, checked by the game's own rules); saves (debounced, on pause, an edited one not counted); statistics, the tile and progress; the game's chrome (the bar, the menu, statistics, How to play, the win panel); input (a drag with the pointer captured, a long press, a keyboard focus); sizing the board to the window | every game |
| `@carlos/games/cards` | the deck and its cards; faces and backs, in the page and on a canvas; card themes; piles, fans and dragging a run; the win cascade | Solitaire, FreeCell, Spider |
| `@carlos/games/grid` | cells and their coordinates, sizing, a focus cell, pressed, revealed and selected states, neighbours and flood fill | Minesweeper, puzzles |
| `@carlos/games/board`, on the grid | checkered squares and their theme; files and ranks; flipping the board; pieces from a piece set; a tap or a drag with the legal squares lit, the last move marked; captured pieces; a picker (a promotion); a clock for two | Chess, Checkers, Reversi, Go |

A game is then its rules and its layout: FreeCell is a rules module over `cards`, Checkers one over
`board`. A board game's replay is its moves, so its preview and sharing come with the engine, and
two people play by passing the device or, later, by sending moves as Messages (Friends).

**Fair deals**: a deal someone is given should be winnable by playing well. The package's `fair`
helpers answer that: `pickFair({ seeds, random })` deals from a list of seeds already proven fair
(an array, or the compact delta encoding `encodeSeeds` writes), and `findFair({ make, isFair,
budgetMs })` makes candidates until one passes the game's own check or the budget runs out, answering
`{ value, fair, tries }` so the game can deal the last candidate and say plainly that it is
unchecked. Solitaire ships seeds its deterministic solver has won, per draw mode, and deals from
them unless the person turns that off; Minesweeper searches for boards its logic solver can open
from the first click without a guess, and marks the rare board the search could not verify. The
record says which promise a game makes (`game.fair: "winnable"` or `"no-guess"`), and Games shows it
on the game's card.

**Themes**: card faces and backs, board squares and piece sets are themes in the package, with
carlOS's own as the default. Which one the person chose is a system preference, so every card game
and every board game looks alike: a mirrored value of the API (`games.look`: the card theme's and
the board theme's ids, at the level being added to) and a Games choice in Settings. A game that does
not know a theme draws the default. Themes may later be packages a person installs, as lock screens
are.

## The first game: Solitaire

carlOS's first game is **Solitaire** (Klondike), a Light app in the catalogue (`apps/solitaire`),
made for carlOS. It is a good first game for the API: one player, offline, no controls of its own
to draw, and every part of the API that matters to most games.

- **Play**: draw one or three, tap a card to send it where it goes, drag to move a run, undo,
  auto-finish when every card is face up. Square cards, carlOS's type, the theme's colours; on a
  phone in portrait, on a desktop in a window.
- **Saves** (`games.save`, `games.load`): the deal in progress survives closing, sleep and a
  reinstall; Back to it is where it was.
- **Its tile** (`tile.set`): the deal in progress (how many cards are home) or games won.
- **Vibration** (`system.vibrate`): a short tap on a card placed, a longer one on a win.
- **Pause** (`app.paused`): the clock, when it counts, stops while the game is covered.
- **Progress** (`games.progress`): games won and played, the best time, on its page in Games.
- **Replays**: its previews are recorded deals in its bundle, played in `/preview`; a won game can be
  shared as a replay.

## The order of the work

0. **Choose** the concept. Draw the chosen one at Medium and Expanded.
1. **The shortcut**: the launcher entry that opens an app at a route in a window of its own, its
   tile, its row in All apps and search; Games as the first one, opening the Store at `/games`.
2. **The catalogue**: the `game` block, the first web games tried on the phone and entered. The
   Store window's games category, with Open in Games.
3. **Games' places** in the Store, the chosen concept, phone first.
4. **The game layer**: full screen with the bar hidden, the game bar, the controller checked, pause
   by freezing if a frame can be frozen.
5. **The API**: `tile.set`, `system.vibrate`, `app.paused` and `app.resumed`, `games.save` and
   `games.load`, `games.progress`.
6. **Solitaire**, on the API, into the catalogue.
7. **Touch controls**: `games.controls`, for the first game that needs them.

## Still to measure

- A game's frame on the phone: memory and battery for an hour of play, against the same game in
  the Browser.
- Two windows of the Store: what the second costs.
- If the feed is built: the data and the battery a session of previews costs, with one preview live
  at a time.
- Freezing a frame against sleeping it: how fast each comes back.
