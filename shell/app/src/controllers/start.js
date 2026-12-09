import { Controller } from "@lightstart/light/controller/class";
import { keyedResource } from "@lightstart/light/controller/resource";
import { liveRows } from "@lightstart/light/model/binder";
import { computed, signal } from "@lightstart/light/signals";
import navigation, { LAYER } from "./navigation.js";
import windows from "./windows.js";
import apps from "./apps.js";
import { backend } from "../lib/backend/index.js";
import { HOME } from "../lib/home.js";
import { fillStartTiles } from "../lib/installed.js";
import call from "../models/call.js";
import preferences from "./preferences.js";
import photo from "../models/photo.js";

/** @import { HomeRuns, HomeSuggestion, Installed } from "../../../contract.ts" */

/** An entry in All apps: an app or an installed app. @typedef {{ name: string, app?: string, installed?: Installed }} ListEntry */

class Start extends Controller {
  listShown = signal(false);
  /** @type {import("@lightstart/light/signals").Signal<HomeSuggestion | null>} */
  suggested = signal(/** @type {HomeSuggestion | null} */ (null));
  /** @type {import("@lightstart/light/signals").Signal<HomeRuns | null>} */
  runs = signal(/** @type {HomeRuns | null} */ (null));
  workshop = signal(false);
  /** @type {import("@lightstart/light/model/binder").LiveRows<import("../../../contract.ts").CallLogEntry>} */
  missedRows = /** @type {import("@lightstart/light/model/binder").LiveRows<import("../../../contract.ts").CallLogEntry>} */ (/** @type {unknown} */ (liveRows(this, call, () => ({ where: { missed: true } }))));
  /** The calls missed since Phone was last opened. @type {import("@lightstart/light/signals").Computed<number>} */
  missedCalls = computed(() => {
    const seen = preferences.saved.value?.callsSeenAt ?? 0;
    return this.missedRows.value.filter((entry) => entry.at > seen).length;
  });
  /** @type {import("@lightstart/light/model/binder").LiveRows<import("../../../contract.ts").PhotoEntry>} */
  newestPhoto = /** @type {import("@lightstart/light/model/binder").LiveRows<import("../../../contract.ts").PhotoEntry>} */ (/** @type {unknown} */ (liveRows(this, photo, () => ({ order: "-takenAt", limit: 1 }))));
  thumbs = keyedResource((name) => backend().call.photoThumbs([name]).then(([thumb]) => (thumb !== undefined && typeof thumb.data === "string" ? thumb.data : "")), { name: "start.thumb", ready: false, eager: true });
  /** The newest picture's thumbnail, for the Photos tile; "" without one. @type {import("@lightstart/light/signals").Computed<string>} */
  latestPhoto = computed(() => {
    const newest = this.newestPhoto.value[0];
    return newest === undefined ? "" : this.thumbs.get(newest.name).value.value ?? "";
  });
  /** @type {import("@lightstart/light/signals").Signal<{ unit: number, step: number, out: number }>} */
  grid = signal({ unit: 0, step: 0, out: 0 });
  tiles = computed(() => fillStartTiles(HOME, apps.installed.value, /** @type {Record<string, import("../lib/home.js").TileLive>} */ (preferences.saved.value?.gameTiles ?? {})));

  constructor() {
    super("start");
  }

  connected() {
    const on = backend().on;
    this.$own(on("suggested", (value) => {
      this.suggested.value = value !== null && typeof value.offer === "string" ? value : null;
    }));
    this.$own(on("runs", (value) => {
      this.runs.value = value !== null && typeof value.distance === "number" ? value : null;
    }));
    this.$own(on("workshop", (value) => {
      this.workshop.value = value === true;
    }));
    this.$own(navigation.layer({
      priority: LAYER.start,
      back: () => {
        if (!this.listShown.value) return false;
        this.listShown.value = false;
        return true;
      },
      home: () => {
        this.listShown.value = false;
      },
    }));
    return null;
  }

  listEntries() {
    return /** @type {ListEntry[]} */ (apps.list.value);
  }

  showList() {
    this.listShown.value = true;
  }

  showTiles() {
    this.listShown.value = false;
  }

  /** @param {string} id */
  launch(id) {
    if (apps.byId(id) !== null) void apps.open(id);
    else windows.open(id);
  }

  /** @param {string} url */
  async openUrl(url) {
    windows.open("browser");
    const { default: browser } = await import("./browser.js");
    browser.openUrl(url);
  }

  async search() {
    const { default: search } = await import("./search.js");
    search.open();
  }
}

export default new Start();
