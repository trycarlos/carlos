/**
 * @file Games' pure parts: what counts as a game, how a game's players and controls read, the
 * facts a card shows, the first replay in its bundle, and matching what a person typed.
 */

import { t } from "@lightstart/i18n";

/** @import { App, Game, Installed } from "../../../contract.ts" */

/** Games' colour, its own in the palette, and the glyph of its shortcut. */
export const GAMES_COLOR = "#e51400";
export const GAMES_GLYPH = "app-games";

/**
 * A game: an app in the Play category, or one whose record has a game block.
 * @param {{ categories?: ReadonlyArray<string>, game?: Game }} app
 * @returns {boolean}
 */
export const isGame = (app) =>
  (Array.isArray(app.categories) && app.categories.some((category) => category.toLowerCase() === "play")) || app.game !== undefined;

/**
 * @param {ReadonlyArray<App>} apps
 * @returns {App[]}
 */
export const gamesOf = (apps) => apps.filter(isGame);

/**
 * @param {ReadonlyArray<Installed>} installed
 * @returns {Installed[]}
 */
export const installedGames = (installed) => installed.filter(isGame);

/**
 * The first replay a game's preview plays, or "" when it names none.
 * @param {App} app
 * @returns {string}
 */
export const firstReplay = (app) => app.game?.preview?.replays[0] ?? "";

/**
 * A game's players, in the page's words.
 * @param {Game["players"]} players
 * @returns {string}
 */
export const playersLabel = (players) => {
  const key = players === "2-4" ? "twoFour" : players === "1" ? "one" : players === "2" ? "two" : players;
  const fallback = players === "2-4" ? "2–4 players" : players === "1" ? "1 player" : players === "2" ? "2 players" : players;
  const value = t("games.players." + key);
  return value === "games.players." + key ? fallback : value;
};

/**
 * A game's controls, in the page's words and its order.
 * @param {ReadonlyArray<Game["controls"][number]>} controls
 * @returns {string[]}
 */
export const controlsLabels = (controls) =>
  controls.map((control) => {
    const value = t("games.controls." + control);
    return value === "games.controls." + control ? control : value;
  });

/**
 * What a game's card says: its players, controls, whether it works offline, and its size when the
 * record names one.
 * @param {Game} game
 * @returns {string[]}
 */
export const factsOf = (game) => {
  const controls = controlsLabels(game.controls);
  const offline = t("games.facts.offline");
  const online = t("games.facts.online");
  const winnable = t("games.facts.winnable");
  const noGuess = t("games.facts.noGuess");
  let fairness = "";
  if (game.fair === "winnable") fairness = winnable === "games.facts.winnable" ? "Every deal can be won" : winnable;
  else if (game.fair === "no-guess") fairness = noGuess === "games.facts.noGuess" ? "No guessing" : noGuess;
  const size = /** @type {{ size?: unknown }} */ (game).size;
  return [
    playersLabel(game.players),
    controls.length === 0 ? "" : controls.join(" · "),
    game.offline ? (offline === "games.facts.offline" ? "Works offline" : offline) : online === "games.facts.online" ? "Online" : online,
    fairness,
    typeof size === "string" && size.length > 0 ? size : "",
  ].filter((part) => part.length > 0);
};

/**
 * The games among the catalogue's apps that match what was typed, by name, id or category.
 * @param {string} query
 * @param {ReadonlyArray<App>} apps
 * @returns {App[]}
 */
export const matchGames = (query, apps) => {
  const value = query.trim().toLowerCase();
  if (value.length === 0) return [];
  return gamesOf(apps).filter((app) => [app.name, app.id, ...app.categories].join(" ").toLowerCase().includes(value));
};

/**
 * Games in the order Play shows them: the one played last first, then the rest as they were
 * installed.
 * @param {ReadonlyArray<Installed>} installed
 * @param {string | null} last
 * @returns {Installed[]}
 */
export const playOrder = (installed, last) => {
  const games = installedGames(installed);
  if (last === null) return games;
  const at = games.findIndex((game) => game.id === last);
  if (at <= 0) return games;
  return [games[at], ...games.slice(0, at), ...games.slice(at + 1)];
};
