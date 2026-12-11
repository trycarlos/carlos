import { Controller } from "@lightstart/light/controller/class";
import { liveRows } from "@lightstart/light/model/binder";
import { computed, signal } from "@lightstart/light/signals";
import { t } from "@lightstart/i18n";
import navigation, { LAYER } from "./navigation.js";
import notifications from "./notifications.js";
import start from "./start.js";
import store from "./store.js";
import system from "./system.js";
import windows from "./windows.js";
import apps from "./apps.js";
import { act } from "../lib/actions.js";
import { backend } from "../lib/backend/index.js";
import personModel from "../models/person.js";
import project from "../models/project.js";
import recordModel from "../models/record.js";
import { peopleResults, readTask } from "../lib/search.js";

/** @import { App } from "../../../contract.ts" */
/** @import { SearchContact, SearchPerson, SearchRecord } from "../lib/search.js" */

/** @typedef {{ id: string, name: string, color: string }} SearchProject */

class Search extends Controller {
  shown = signal(false);
  query = signal("");
  /** The project a new task goes to; null is the Inbox. @type {import("@lightstart/light/signals").Signal<string | null>} */
  selected = signal(/** @type {string | null} */ (null));
  /** @type {import("@lightstart/light/model/binder").LiveRows<import("../models/project.js").Project>} */
  projectRows = liveRows(this, project, () => ({ order: "created" }));
  /** @type {import("@lightstart/light/model/binder").LiveRows<SearchPerson>} */
  personRows = /** @type {import("@lightstart/light/model/binder").LiveRows<SearchPerson>} */ (/** @type {unknown} */ (liveRows(this, personModel, () => ({}))));
  /** @type {import("@lightstart/light/model/binder").LiveRows<SearchRecord>} */
  recordRows = /** @type {import("@lightstart/light/model/binder").LiveRows<SearchRecord>} */ (/** @type {unknown} */ (liveRows(this, recordModel, () => ({}))));
  /** @type {import("@lightstart/light/signals").Computed<SearchContact[]>} */
  people = computed(() => peopleResults(this.personRows.value, this.recordRows.value, this.query.value));
  /** @type {import("@lightstart/light/signals").Computed<SearchProject[]>} */
  projects = computed(() => this.projectRows.value.map((entry) => ({ id: String(entry.id), name: entry.name, color: entry.color })));
  /** @type {(() => void) | null} */
  _layer = null;

  constructor() {
    super("search");
  }

  connected() {
    this.$own(() => this._layer?.());
    return null;
  }

  open() {
    if (system.size.value !== "compact") return;
    this.query.value = "";
    this.selected.value = null;
    this.shown.value = true;
    this._layer?.();
    this._layer = navigation.layer({
      priority: LAYER.search,
      back: () => {
        if (!this.shown.value) return false;
        this.close();
        return true;
      },
      home: () => this.close(),
    });
    void store.enter();
  }

  close() {
    this.shown.value = false;
    this._layer?.();
    this._layer = null;
  }

  /** @param {string} text an address or words to search the web for */
  go(text) {
    const value = text.trim();
    if (value.length === 0) return;
    this.close();
    void start.openUrl(value);
  }

  /** @param {string} id */
  launch(id) {
    this.close();
    start.launch(id);
  }

  /** A person found by search: People opens on their page. @param {SearchContact} contact */
  openPerson(contact) {
    this.close();
    void apps.open("people", "/person/" + encodeURIComponent(contact.id));
  }

  /**
   * A catalogue app found by search: open the Store on its page with the install sheet raised.
   * @param {App} app
   */
  showInStore(app) {
    this.close();
    windows.open("store");
    store.openApp(app);
    store.openSheet(app);
  }

  /**
   * Adds the phrase as a task, to the chosen project or the Inbox, and says so.
   * @param {string} text
   */
  async addTask(text) {
    const phrase = text.trim();
    if (phrase.length === 0) return;
    const parsed = readTask(phrase);
    const chosen = this.projects.value.find((entry) => entry.id === this.selected.value) ?? null;
    this.close();
    try {
      await act("tasks.fromText", { text: phrase, project: chosen === null ? null : chosen.id });
    } catch (error) {
      void backend().log("warn", "task: " + String(error));
      return;
    }
    notifications.notify({ app: "tasks", appName: t("home.tile.tasks"), title: parsed.title, text: chosen === null ? t("home.search.addedInbox") : t("home.search.addedTo", { name: chosen.name }) });
  }
}

export default new Search();
