/**
 * @file The phone's home: the home packages there are, the one shown (the layout's, unless the
 * person picked another, or the shell's own tiles) and its own settings. Its colours and typeface
 * are the system theme's (controllers/look.js). The address bar tries a home or a setting without
 * saving it (`home`, `homeOptions`).
 */
import { Controller } from "@lightstart/light/controller/class";
import { resource } from "@lightstart/light/controller/resource";
import { computed, signal } from "@lightstart/light/signals";
import app from "../app.js";
import look from "./look.js";
import preferences from "./preferences.js";
import safeMode from "./safe-mode.js";
import { backend } from "../lib/backend/index.js";
import { argOptionsOf, homeOf, homeOptionsOf, savedOptionsOf } from "../lib/home-look.js";
import { TILES, partOf } from "../lib/layouts.js";

/** @import { App } from "../../../contract.ts" */

class HomeLook extends Controller {
  homeLooks = resource(() => backend().call.homeLooks(), { name: "home-look.homes", ready: false });
  /** @type {import("@lightstart/light/signals").Computed<App[]>} */
  homes = computed(() => this.homeLooks.value.value ?? []);
  /** The home package whose first frame is drawn ("" until one says so). @type {import("@lightstart/light/signals").Signal<string>} */
  shownId = signal("");
  /** The home package that did not draw in time: the tiles stand in for it until another is chosen. @type {import("@lightstart/light/signals").Signal<string>} */
  failedId = signal("");

  /** The home package to show, or null for the tiles (and in safe mode, so carlOS's own stands in). @type {import("@lightstart/light/signals").Computed<App | null>} */
  home = computed(() => (safeMode.on.value ? null : homeOf(this.homes.value, app.args.string("home") ?? partOf(look.layout.value, "home", preferences.saved.value?.homeLook))));

  /** The home Start shows: the chosen package, unless it failed to draw; null for the tiles. @type {import("@lightstart/light/signals").Computed<App | null>} */
  shown = computed(() => {
    const home = this.home.value;
    return home !== null && home.id !== this.failedId.value ? home : null;
  });

  /** The home's id, "tiles" for the shell's own. @type {import("@lightstart/light/signals").Computed<string>} */
  chosenId = computed(() => this.home.value?.id ?? TILES);

  options = computed(() => homeOptionsOf(this.home.value, savedOptionsOf(preferences.saved.value?.homeOptions), argOptionsOf(app.args.string("homeOptions"))));

  constructor() {
    super("home-look");
  }

  connected() {
    this.$own(backend().on("installed", () => void this.load()));
    return this.load();
  }

  async load() {
    await this.homeLooks.refresh().catch(() => undefined);
  }

  /** A home package drew its first frame. @param {string} id */
  drawn(id) {
    this.shownId.value = id;
  }

  /** A home package did not draw in time. @param {string} id */
  failed(id) {
    if (this.shownId.value !== id) this.failedId.value = id;
  }

  /** @param {string} id a home package's id, "tiles", or "" for the layout's */
  setHome(id) {
    return preferences.save({ homeLook: id });
  }

  /** @param {string} option @param {string} choice */
  setOption(option, choice) {
    return preferences.save({ homeOptions: { ...savedOptionsOf(preferences.saved.value?.homeOptions), [option]: choice } });
  }
}

export default new HomeLook();
