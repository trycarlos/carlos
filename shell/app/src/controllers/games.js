/**
 * @file Games' own state in its window: its places, the search, the game whose page is open, the
 * one preview the feed plays, and the game played last. The catalogue, installing and the install
 * sheet are the Store's.
 */
import { Controller } from "@lightstart/light/controller/class";
import { computed, signal } from "@lightstart/light/signals";
import apps from "./apps.js";
import preferences from "./preferences.js";
import store from "./store.js";
import windows from "./windows.js";
import { firstReplay, gamesOf, installedGames, playOrder } from "../lib/games.js";

/** @import { App, Installed } from "../../../contract.ts" */
/** @import { TileLive } from "../lib/home.js" */

/** @typedef {"play" | "discover"} GamesPlace */

class Games extends Controller {
  /** @type {import("@lightstart/light/signals").Signal<GamesPlace>} */
  place = signal(/** @type {GamesPlace} */ ("play"));
  query = signal("");
  /** @type {import("@lightstart/light/signals").Signal<App | null>} */
  app = signal(/** @type {App | null} */ (null));
  /** The game whose preview the feed plays, by id; at most one. @type {import("@lightstart/light/signals").Signal<string | null>} */
  preview = signal(/** @type {string | null} */ (null));
  /** The game opened last, which Play shows first and larger. @type {import("@lightstart/light/signals").Signal<string | null>} */
  lastPlayed = signal(/** @type {string | null} */ (null));
  /** The person's installed games, the one played last first. @type {import("@lightstart/light/signals").Computed<Installed[]>} */
  playGames = computed(() => playOrder(apps.installed.value, this.lastPlayed.value));
  /** The catalogue's games. @type {import("@lightstart/light/signals").Computed<App[]>} */
  catalogueGames = computed(() => gamesOf(store.catalogue.value?.apps ?? []));

  constructor() {
    super("games");
  }

  connected() {
    this.$own(windows.onHome("games", () => this.home()));
    return null;
  }

  home() {
    this.place.value = "play";
    this.query.value = "";
    this.app.value = null;
    this.preview.value = null;
  }

  async enter() {
    if (store.catalogue.value === null) await store.enter();
  }

  /** @param {GamesPlace} place */
  setPlace(place) {
    this.place.value = place;
    this.app.value = null;
  }

  /** @param {string} query */
  setQuery(query) {
    this.query.value = query;
  }

  /** @param {App} app */
  openApp(app) {
    this.app.value = app;
    this.preview.value = null;
  }

  closeApp() {
    this.app.value = null;
  }

  /** Back inside Games: the game's page, then the search, then Discover to Play when it is elsewhere. @returns {boolean} */
  back() {
    if (this.app.value !== null) {
      this.closeApp();
      return true;
    }
    if (this.query.value.trim().length > 0) {
      this.query.value = "";
      return true;
    }
    if (this.place.value !== "play") {
      this.setPlace("play");
      return true;
    }
    return false;
  }

  /** @param {string} id @returns {Installed | null} */
  installedFor(id) {
    return apps.byId(id);
  }

  /** @param {App} app @returns {TileLive | null} */
  liveOf(app) {
    const tiles = /** @type {Record<string, TileLive>} */ (preferences.saved.value?.gameTiles ?? {});
    return tiles[app.id] ?? null;
  }

  /** @param {App} app */
  play(app) {
    this.lastPlayed.value = app.id;
    this.preview.value = null;
    if (apps.byId(app.id) !== null) void apps.launch(app.id);
    else store.openSheet(app);
  }

  /** @param {App} app */
  install(app) {
    store.openSheet(app, apps.byId(app.id));
  }

  /** @param {App} app */
  openInGames(app) {
    windows.open("games");
    this.app.value = app;
    this.preview.value = null;
  }

  /** @param {string | null} id */
  setPreview(id) {
    if (this.preview.value !== id) this.preview.value = id;
  }

  /** @param {App} app @returns {boolean} */
  hasPreview(app) {
    return firstReplay(app).length > 0 && apps.byId(app.id) !== null;
  }

  /** @param {string} id @returns {Installed | null} */
  installedGame(id) {
    return installedGames(apps.installed.value).find((game) => game.id === id) ?? null;
  }
}

export default new Games();
