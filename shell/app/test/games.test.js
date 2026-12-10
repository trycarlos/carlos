import { test } from "node:test";
import assert from "node:assert/strict";
import { factsOf, firstReplay, isGame, matchGames, playOrder, playersLabel } from "../src/lib/games.js";
import { GAMES, SHORTCUTS, shortcutApp } from "../src/lib/shortcuts.js";

/** @typedef {import("../../contract.ts").App} App */
/** @typedef {import("../../contract.ts").Installed} Installed */

/** @param {Partial<App>} changes @returns {App} */
const app = (changes) => ({
  id: "app",
  kind: "site",
  name: "App",
  description: "",
  icon: { name: "", url: "", file: "", text: "", ink: false },
  color: "#128c4a",
  categories: [],
  layouts: ["phone", "desktop"],
  entry: "https://example.com/",
  window: null,
  adapter: null,
  uses: [],
  version: "",
  lock: null,
  home: null,
  source: "catalogue",
  tested: [],
  ...changes,
});

const solitaire = app({
  id: "solitaire",
  kind: "light",
  name: "Solitaire",
  categories: ["Play"],
  game: {
    players: "1",
    controls: ["touch", "keyboard"],
    offline: true,
    fair: "winnable",
    preview: { replays: ["previews/opening.json", "previews/finish.json"] },
  },
});

test("a game is an app in Play or one with a game block", () => {
  assert.equal(isGame(solitaire), true);
  assert.equal(isGame(app({ categories: ["Play"] })), true);
  assert.equal(isGame(app({ game: { players: "2", controls: [], offline: true } })), true);
  assert.equal(isGame(app({ categories: ["Productivity"] })), false);
});

test("a game's first replay and facts read as its card needs", () => {
  assert.equal(firstReplay(solitaire), "previews/opening.json");
  assert.equal(firstReplay(app({})), "");
  assert.equal(playersLabel("1"), "1 player");
  assert.equal(playersLabel("2-4"), "2–4 players");
  const game = solitaire.game;
  assert.ok(game !== undefined);
  assert.deepEqual(factsOf(game), ["1 player", "touch · keyboard", "Works offline", "Every deal can be won"]);
});

test("a game says its deals are fair", () => {
  const winnable = solitaire.game;
  assert.ok(winnable !== undefined);
  assert.ok(factsOf({ ...winnable, fair: "winnable" }).includes("Every deal can be won"));
  assert.ok(factsOf({ ...winnable, fair: "no-guess" }).includes("No guessing"));
  assert.deepEqual(factsOf({ ...winnable, fair: undefined }), ["1 player", "touch · keyboard", "Works offline"]);
});

test("matching in Games finds games only", () => {
  const notes = app({ id: "notes", name: "Notes", categories: ["Make"] });
  assert.deepEqual(matchGames("sol", [solitaire, notes]).map((entry) => entry.id), ["solitaire"]);
  assert.deepEqual(matchGames("notes", [solitaire, notes]), []);
});

/** @param {Partial<Installed>} changes @returns {Installed} */
const installedApp = (changes) => ({
  ...solitaire,
  granted: [],
  refused: [],
  start: false,
  notifications: false,
  addedAt: 0,
  updatedAt: 0,
  ...changes,
});

test("Play puts the game played last first", () => {
  const chess = installedApp({ id: "chess", name: "Chess", addedAt: 2 });
  const cards = installedApp({ id: "cards", name: "Cards", addedAt: 1 });
  assert.deepEqual(playOrder([cards, chess], null).map((entry) => entry.id), ["cards", "chess"]);
  assert.deepEqual(playOrder([cards, chess], "chess").map((entry) => entry.id), ["chess", "cards"]);
});

test("the Games shortcut opens the Store at Games and is listed by its own name", () => {
  assert.deepEqual(SHORTCUTS, [GAMES]);
  const record = shortcutApp(GAMES);
  assert.equal(record.id, "games");
  assert.equal(record.name, "Games");
  assert.equal(record.color, "#e51400");
  assert.equal(record.icon.name, "app-games");
  assert.equal(record.categories.includes("Play"), true);
});
