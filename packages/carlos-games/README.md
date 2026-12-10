# @carlos/games

What carlOS's games share. A game keeps its own rules and its own layout; everything around them —
the seed, the replay, the save, the statistics, the clock, the chrome, the cards and the input — is
here, bundled by the game the way apps bundle `@carlos/ui`. Plain JavaScript, typed with JSDoc, no
build step.

## `@carlos/games`

The core, outside any one board.

- **Seed** — `seededRandom(seed)` (mulberry32) and `randomSeed()`, so a deal or a level can be named
  and made again.
- **Fair deals** — `pickFair({ seeds, random })` deals from a list of proven seeds (an array or the
  compact `encodeSeeds`/`decodeSeeds` string), and `findFair({ make, isFair, budgetMs, maxTries,
  now })` tries candidates until one is fair or the budget runs out, answering `{ value, fair,
  tries }` so a game can deal the last one and say it was unchecked.
- **Replay** — `createReplayEngine({ app, version, deal, apply, isWon, legal, isSettings })` answers
  `createReplay`, `record`, `forget`, `validate`, `stateAt`, `frames`, `toBase64` and `fromBase64`.
  `deal(seed, settings)` makes the start, `apply(state, move, settings)` plays a move, `isWon(state)`
  says whether the last move won, and `legal` optionally refuses a move first. The replay is plain
  JSON: `{ v: 1, app, version, seed, settings, steps: [{ at, move }] }`.
- **Saves** — `createSaves(carlos, { debounceMs, key })` answers `save(data)`, `flush()`,
  `load()` (the host's answer or the local copy, as `{ data, intact }`), `attach(carlos)` and
  `dispose()`. It handles both `games.load` answer shapes and flushes on `app.paused`.
- **Statistics** — `createStats({ keys, initial })` keeps `{ played, won, best, streak }` per key;
  `finish(key, { won, elapsed })` counts a game, `load(value)` reads a save back, `toJSON()` writes
  it. The game keeps that JSON in its save.
- **Clock** — `createClock({ carlos, onTick })` counts whole seconds from `start()`, stops with
  `stop()`, pauses and resumes on the host's `app.paused` and `app.resumed`, and puts a saved time
  back with `set(seconds)`. `elapsedMs()` is there for finer time.
- **Tile, progress and vibration** — `tile(carlos, value)`, `progress(carlos, value)` and
  `vibrate(carlos, effect)`, each guarded so a missing call never interrupts play.
- **Sizing** — `fitBoard({ width, height, cols, rows, gap, aspect, min, max, pad })` answers the
  largest cell, its height and the spacing that fit the window.
- **Input** — `pointerDrag(element, handlers)` (capture and a threshold), `longPress(element,
  handlers)` and `createFocusCursor(targets, initial)`.
- **Words** — `formatClock(seconds)` as `m:ss`.

## `@carlos/games/cards`

The deck and its cards.

- The model: `SUITS`, `RANKS`, `GLYPHS`, `codeOf`, `suitOf`, `rankOf`, `labelOf`, `glyphOf`,
  `colourOf`, `freshDeck`, `shuffledDeck(seed)`. A card is a code, `"S01"` the ace of spades.
- `<games-card>` draws a face or a back at `--card-w` by `--card-h` (the board sets them on its
  root), with a `theme` prop (`"carlos"` by default, or the page's chosen theme). Theme colours are
  custom properties on the card host: `--games-card-face`, `--games-card-ink`,
  `--games-card-red`, `--games-card-back`, and the rest in `cards.css`.
- `cards/themes.js` is the theme registry: `carlos` draws its faces; `classic` shows the generated
  SVG deck (`cards/themes/classic/`) as an `<img>` at the card size. The 12 court faces are frames
  with indices, the ochre portrait frame and a suit pip in two opposite corners; one shared figure
  per rank (`court-J.svg`, `court-Q.svg`, `court-K.svg`) is layered over them in the portrait box
  `CLASSIC_COURT_BOX`, so all four suits reuse it. It also holds the page's chosen theme
  (`cardTheme`, `setCardTheme`), the URL of each face and figure (`cardFaceUrl`, `classicFigureUrl`)
  and a shared image cache (`classicImage`, `classicFigureImage`, `preloadTheme`). An app serves the
  SVGs under `cards/classic/` in its public files; Solitaire's `build.sh` copies them there.
  Regenerate the 52 faces and 3 figures with `node cards/themes/classic/build.mjs` (Node, no
  dependencies); the court originals live in `cards/themes/classic/source/`.
- `cards.css` also draws `.games-slot` (an empty pile), and the cascade's canvas.
- `<games-cascade>` (`active`, `anchors` as the four foundation elements, `cardWidth`, `cardHeight`,
  `seed`, `theme`) plays the win cascade and answers `finished`. Its physics is `cards/cascade.js`
  (`createCascade`, `step`, `activeCard`, `launchOrder`) and its faces are drawn by
  `cards/cascade-face.js`, matching `<games-card>`; the classic theme draws its loaded images.

## `@carlos/games/grid`

The pure part of a grid for Minesweeper and puzzles: `coordsOf`, `indexOf`, `inGrid`,
`neighboursOf`, `floodFill`, `createFocusGrid` (a focus cell the arrows walk) and `fitGrid` (cell
sizing). A board draws its own cells on it.

## The chrome

The views are Light tags registered from `tags.json`; `chrome.css` styles them. They carry no words
of their own: the game passes them, so the package has no locale.

- `<games-bar>` — `name`, `stat`, `clock`, `undo`, `undoEnabled`, and `newLabel`, `undoLabel`,
  `menuLabel`. Answers `command` with `{ id }` (`new`, `undo`, `menu`).
- `<games-menu>` — `open`, `title`, `items` (`{ id, label, checked? }`). Answers `pick` and `close`.
- `<games-stats>` — `open`, `title`, `figures` (`[{ label, value }]`), `closeLabel`. Answers `close`.
- `<games-win>` — `open`, `title`, `subtitle`, `figures`, `actions` (`{ id, label, primary? }`),
  `note`. Answers `action` with `{ id }`.
- `<games-help>` — `open`, `title`, `steps`, `closeLabel`. Answers `close`.

The dialogs and the win panel use the shell's `.on-layer` tokens, so they take the system's second
colour.

## How a game uses it

1. Depend on `"@carlos/games": "link:../../packages/carlos-games"` and let `light.tags` register the
   tags; write the tags the game uses.
2. Keep the rules and the layout in the game. Build a replay engine with its `deal`, `apply` and
   `isWon`, keep its state in a save built with `createSaves`, and pass the saved statistics to
   `createStats`.
3. Draw the board with `<games-card>` and `.games-slot`, size it with `fitBoard` or `fitGrid`, and
   put `<games-bar>`, `<games-menu>`, `<games-stats>`, `<games-help>` and `<games-win>` around it.
