/**
 * @file The Store's state and behaviour: the catalogue (loaded when the Store opens, refreshed on
 * request), the place it shows, the app whose page is open, the install sheet (and Add a site's
 * field), and the installed list's menu. Its actions call the backend and keep the message a
 * failed install gives, without dressing it up.
 */
import { Controller } from "@lightstart/light/controller/class";
import { t } from "@lightstart/i18n";
import { computed, signal } from "@lightstart/light/signals";
import navigation, { LAYER } from "./navigation.js";
import apps from "./apps.js";
import { act } from "../lib/actions.js";
import { installGrants } from "../lib/permissions.js";
import { backend } from "../lib/backend/index.js";
import { meetsNeeds, shownApps, updateOf, updatesFor } from "../lib/store.js";
import device from "./device.js";
import system from "./system.js";
import windows from "./windows.js";

/** @import { App, Catalogue, InstallChoice, Installed } from "../../../backend/contract.ts" */

/** @typedef {"discover" | "categories" | "installed"} StorePlace */

/**
 * The install sheet's state: the app, the installed app it replaces (when updating), what the
 * person chose, and the message a refused install gave.
 * @typedef {{ app: App, existing: Installed | null, granted: string[], refused: string[], start: boolean, notifications: boolean, phone: boolean, error: string }} StoreSheet
 */

/** @param {unknown} error @returns {string} */
const messageOf = (error) => {
  if (error instanceof Error && error.message.length > 0) return error.message;
  const text = String(error);
  if (text === "[object Object]") return t("store.error");
  return text;
};

class Store extends Controller {
  /** @type {import("@lightstart/light/signals").Signal<Catalogue | null>} */
  catalogue = signal(/** @type {Catalogue | null} */ (null));
  /** The apps the Store shows: the catalogue's, then carlOS's own installed Light apps. @type {import("@lightstart/light/signals").Computed<App[]>} */
  shown = computed(() => shownApps(this.catalogue.value?.apps ?? [], apps.installed.value));
  /** @type {import("@lightstart/light/signals").Signal<StorePlace>} */
  place = signal(/** @type {StorePlace} */ ("discover"));
  /** @type {import("@lightstart/light/signals").Signal<string | null>} */
  category = signal(/** @type {string | null} */ (null));
  /** @type {import("@lightstart/light/signals").Signal<string>} */
  query = signal("");
  /** @type {import("@lightstart/light/signals").Signal<App | null>} */
  app = signal(/** @type {App | null} */ (null));
  /** @type {import("@lightstart/light/signals").Signal<StoreSheet | null>} */
  sheet = signal(/** @type {StoreSheet | null} */ (null));
  /** @type {import("@lightstart/light/signals").Signal<Installed | null>} */
  menu = signal(/** @type {Installed | null} */ (null));
  /** The installed app the Remove sheet is confirming, if any. @type {import("@lightstart/light/signals").Signal<Installed | null>} */
  remove = signal(/** @type {Installed | null} */ (null));
  addSiteOpen = signal(false);
  addSiteText = signal("");
  error = signal("");
  loading = signal(false);
  /** The apps being updated right now, for each row's busy state. @type {import("@lightstart/light/signals").Signal<string[]>} */
  updating = signal(/** @type {string[]} */ ([]));
  /** The apps being installed right now, for the app page's busy state. @type {import("@lightstart/light/signals").Signal<string[]>} */
  installing = signal(/** @type {string[]} */ ([]));

  /** The home controller, loaded once the Store starts so the two do not import each other in a cycle. @type {typeof import("./home.js").default | null} */
  _home = null;
  _loading = false;
  /** @type {Set<string>} */
  _updating = new Set();
  /** @type {Set<string>} */
  _installing = new Set();
  _updatingAll = false;

  constructor() {
    super("store");
  }

  connected() {
    void this._homeReady();
    this.$own(navigation.layer({
      priority: LAYER.sheet,
      back: () => {
        if (this.sheet.value !== null) {
          this.closeSheet();
          return true;
        }
        if (this.addSiteOpen.value) {
          this.closeAddSite();
          return true;
        }
        if (this.remove.value !== null) {
          this.cancelRemove();
          return true;
        }
        if (this.menu.value !== null) {
          this.closeMenu();
          return true;
        }
        return false;
      },
      home: () => {
        this.sheet.value = null;
        this.addSiteOpen.value = false;
        this.menu.value = null;
        this.remove.value = null;
      },
    }));
    this.$own(windows.onHome("store", () => this.home()));
    return null;
  }

  /** The home controller, imported on first use. @returns {Promise<typeof import("./home.js").default>} */
  async _homeReady() {
    if (this._home === null) {
      const { default: home } = await import("./home.js");
      this._home = home;
    }
    return this._home;
  }

  home() {
    this.setPlace("discover");
    this.sheet.value = null;
    this.addSiteOpen.value = false;
    this.addSiteText.value = "";
    this.menu.value = null;
    this.remove.value = null;
    this.error.value = "";
  }

  async enter() {
    if (this.catalogue.value === null) await this.loadCatalogue(false);
  }

  /** @returns {Promise<import("../lib/store.js").Hardware>} */
  async _hardware() {
    const cameras = await backend().call.cameras().then((found) => found.cameras.length > 0, () => false);
    const input = system.input.value;
    return { camera: cameras, modem: device.now("modem")?.present === true, touch: input.touch, keyboard: input.keyboard };
  }

  /** @param {boolean} refresh */
  async loadCatalogue(refresh) {
    if (this._loading) return;
    this._loading = true;
    this.loading.value = true;
    this.error.value = "";
    try {
      const [catalogue, have] = await Promise.all([backend().call.storeCatalogue(refresh), this._hardware()]);
      this.catalogue.value = { ...catalogue, apps: catalogue.apps.filter((app) => app.kind !== "lockscreen" && app.kind !== "keyboard" && meetsNeeds(app, have)) };
    } catch (error) {
      this.error.value = messageOf(error);
    } finally {
      this._loading = false;
      this.loading.value = false;
    }
  }

  async refresh() {
    await this.loadCatalogue(true);
  }

  /** @param {StorePlace} place */
  setPlace(place) {
    this.place.value = place;
    this.category.value = null;
    this.query.value = "";
    this.app.value = null;
    this.menu.value = null;
  }

  /** @param {string | null} category */
  setCategory(category) {
    this.place.value = "categories";
    this.category.value = category;
    this.app.value = null;
  }

  /** @param {string} query */
  setQuery(query) {
    this.query.value = query;
    if (query.trim().length > 0) this.place.value = "discover";
  }

  /** @param {App} app */
  openApp(app) {
    this.app.value = app;
    this.menu.value = null;
    this.error.value = "";
  }

  closeApp() {
    this.app.value = null;
  }

  /** Back inside the Store: the sheet, then the app page, then discover. @returns {boolean} */
  back() {
    if (this.sheet.value !== null) {
      this.closeSheet();
      return true;
    }
    if (this.addSiteOpen.value) {
      this.closeAddSite();
      return true;
    }
    if (this.remove.value !== null) {
      this.cancelRemove();
      return true;
    }
    if (this.menu.value !== null) {
      this.closeMenu();
      return true;
    }
    if (this.app.value !== null) {
      this.closeApp();
      return true;
    }
    if (this.place.value !== "discover") {
      this.setPlace("discover");
      return true;
    }
    return false;
  }

  /** @param {string} id @returns {Installed | null} */
  installedFor(id) {
    return apps.installed.value.find((entry) => entry.id === id) ?? null;
  }

  /** Every installed app the catalogue has a newer version of. @returns {{ entry: Installed, app: App }[]} */
  updates() {
    const catalogue = this.catalogue.value;
    return catalogue === null ? [] : updatesFor(apps.installed.value, catalogue);
  }

  /** @param {string} id @returns {App | null} */
  updateFor(id) {
    const entry = this.installedFor(id);
    const catalogue = this.catalogue.value;
    if (entry === null || catalogue === null) return null;
    return updateOf(entry, catalogue);
  }

  /** @param {string} id @returns {boolean} */
  isUpdating(id) {
    return this.updating.value.includes(id);
  }

  /** @param {string} id @returns {boolean} */
  isInstalling(id) {
    return this.installing.value.includes(id);
  }

  /** @param {string} id */
  async upgrade(id) {
    if (this._updating.has(id)) return;
    this._updating.add(id);
    this.updating.value = [...this._updating];
    this.error.value = "";
    try {
      await act("apps.upgrade", { id });
    } catch (error) {
      const message = messageOf(error);
      this.error.value = message;
      void backend().log("warn", "store: " + message);
    } finally {
      this._updating.delete(id);
      this.updating.value = [...this._updating];
    }
  }

  /** Update every app with a newer version, one after another. */
  async upgradeAll() {
    if (this._updatingAll) return;
    this._updatingAll = true;
    try {
      for (const update of this.updates()) await this.upgrade(update.entry.id);
    } finally {
      this._updatingAll = false;
    }
  }

  /**
   * The install sheet for a catalogue app, or for an installed one (an update).
   * @param {App} app
   * @param {Installed | null} [existing]
   */
  openSheet(app, existing = null) {
    const granted = existing === null ? installGrants(app.uses) : [...existing.granted];
    this.error.value = "";
    this.sheet.value = {
      app,
      existing,
      granted,
      refused: existing === null ? [] : [...existing.refused],
      start: existing === null ? true : this._home !== null && this._home.arrangement.value !== null ? this._home.holds(app.id) : existing.start,
      notifications: existing === null ? app.uses.includes("notifications") : existing.notifications,
      phone: app.adapter !== null,
      error: "",
    };
  }

  closeSheet() {
    const sheet = this.sheet.value;
    if (sheet !== null && (this._installing.has(sheet.app.id) || this._updating.has(sheet.app.id))) return;
    this.sheet.value = null;
  }

  /** @param {"start" | "notifications" | "phone"} field @param {boolean} on */
  setSheetToggle(field, on) {
    const sheet = this.sheet.value;
    if (sheet === null) return;
    this.sheet.value = { ...sheet, [field]: on };
  }

  /** @param {string} use @param {boolean} on */
  setSheetUse(use, on) {
    const sheet = this.sheet.value;
    if (sheet === null) return;
    const granted = new Set(sheet.granted);
    if (on) granted.add(use);
    else granted.delete(use);
    this.sheet.value = { ...sheet, granted: [...granted] };
  }

  /** @param {StoreSheet} sheet @returns {InstallChoice} */
  _choice(sheet) {
    const granted = new Set(sheet.granted);
    if (sheet.notifications) granted.add("notifications");
    else granted.delete("notifications");
    return { granted: [...granted], refused: [...sheet.refused], start: sheet.start, notifications: sheet.notifications };
  }

  async confirmSheet() {
    const sheet = this.sheet.value;
    if (sheet === null) return;
    if (this._installing.has(sheet.app.id) || this._updating.has(sheet.app.id)) return;
    const app = sheet.phone ? sheet.app : { ...sheet.app, adapter: null };
    const choice = this._choice(sheet);
    if (sheet.existing !== null) await this.update(sheet.existing.id, choice);
    else await this.install(app, choice);
  }

  /** @param {App} app @param {InstallChoice} choice */
  async install(app, choice) {
    if (this._installing.has(app.id) || this._updating.has(app.id)) return;
    const fresh = this.installedFor(app.id) === null;
    this._installing.add(app.id);
    this.installing.value = [...this._installing];
    try {
      await act("apps.install", { app: /** @type {Record<string, unknown>} */ (/** @type {unknown} */ (app)), choice: /** @type {Record<string, unknown>} */ (/** @type {unknown} */ (choice)) });
      if (fresh && choice.start === true) await this._arrange(async () => (await this._homeReady()).installed(app.id));
      const sheet = this.sheet.value;
      if (sheet === null || sheet.app.id === app.id) this.sheet.value = null;
    } catch (error) {
      const message = messageOf(error);
      this.error.value = message;
      const sheet = this.sheet.value;
      if (sheet !== null && sheet.app.id === app.id) this.sheet.value = { ...sheet, error: message };
      void backend().log("warn", "store: " + message);
    } finally {
      this._installing.delete(app.id);
      this.installing.value = [...this._installing];
    }
  }

  /** @param {string} id @param {InstallChoice} choice */
  async update(id, choice) {
    if (this._updating.has(id) || this._installing.has(id)) return;
    this._updating.add(id);
    this.updating.value = [...this._updating];
    try {
      await act("apps.update", { id, choice: /** @type {Record<string, unknown>} */ (/** @type {unknown} */ (choice)) });
      await this._arrange(async () => {
        const home = await this._homeReady();
        if (home.arrangement.value !== null && choice.start !== home.holds(id)) await this.setStart(id, choice.start);
      });
      const sheet = this.sheet.value;
      if (sheet !== null && sheet.app.id === id) this.sheet.value = null;
    } catch (error) {
      const message = messageOf(error);
      this.error.value = message;
      void backend().log("warn", "store: " + message);
    } finally {
      this._updating.delete(id);
      this.updating.value = [...this._updating];
    }
  }

  /** @param {string} id The Remove sheet's two-step ask: the app's data on this phone goes with it. */
  askRemove(id) {
    this.remove.value = this.installedFor(id);
  }

  cancelRemove() {
    this.remove.value = null;
  }

  async confirmRemove() {
    const entry = this.remove.value;
    this.remove.value = null;
    if (entry !== null) await this.uninstall(entry.id);
  }

  /** @param {string} id */
  async uninstall(id) {
    const entry = this.installedFor(id);
    const keeps = entry !== null && entry.system === true && entry.source === "catalogue";
    try {
      await act("apps.uninstall", { id });
      if (!keeps) await this._arrange(async () => (await this._homeReady()).uninstalled(id));
      this.menu.value = null;
    } catch (error) {
      const message = messageOf(error);
      this.error.value = message;
      void backend().log("warn", "store: " + message);
    }
  }

  /** Put an app on Start's pages or take it off, using its folder when it has one. @param {string} id @param {boolean} on */
  async setStart(id, on) {
    await this._arrange(async () => {
      const home = await this._homeReady();
      const unit = home.unitOf(id);
      const separate = home.items.value.some((page) => page.some((item) => item.id === id));
      const target = on ? unit : separate ? id : unit;
      await home.change({ do: on ? "add" : "remove", id: target });
    });
  }

  /** A home change that must never fail the Store's own action. @param {() => Promise<unknown>} run */
  async _arrange(run) {
    try {
      await run();
    } catch (error) {
      const message = messageOf(error);
      this.error.value = message;
      void backend().log("warn", "store: " + message);
    }
  }

  /** @param {Installed} entry */
  async toggleNotifications(entry) {
    await this.update(entry.id, { granted: entry.granted, start: entry.start, notifications: !entry.notifications });
  }

  /** @param {string} id */
  openMenu(id) {
    this.menu.value = this.installedFor(id);
  }

  closeMenu() {
    this.menu.value = null;
  }

  /** @param {string} id */
  openInstalled(id) {
    this.menu.value = null;
    void apps.launch(id);
  }

  /**
   * Open Store › Installed with an installed app's permissions menu open.
   * @param {string} id
   */
  openPermissions(id) {
    windows.open("store");
    this.setPlace("installed");
    this.openMenu(id);
  }

  openAddSite() {
    this.addSiteText.value = "";
    this.error.value = "";
    this.addSiteOpen.value = true;
  }

  closeAddSite() {
    this.addSiteOpen.value = false;
  }

  /** @param {string} text */
  setAddSiteText(text) {
    this.addSiteText.value = text;
  }

  /** @param {string} url */
  async addSite(url) {
    const value = url.trim();
    if (value.length === 0) return;
    this.error.value = "";
    try {
      const app = await backend().call.inspectSite(value);
      this.addSiteOpen.value = false;
      this.openApp(app);
      this.openSheet(app);
    } catch (error) {
      this.error.value = messageOf(error);
    }
  }
}

export default new Store();
