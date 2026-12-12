/**
 * @file People: the `person`, `record` and `link` rows as live stores (the shell's inside carlOS, the
 * worker's memory stores and the demo seed in a tab), the pivots and the search, and the actions the
 * hub, a person, an edit, the sources and the settings take. Inside carlOS a create, an edit, a
 * favourite, a link and an unlink go through the `people.*` calls so the backend keeps its records
 * and links in step; a tab edits the demo stores directly.
 */
import { Controller } from "@lightstart/light/controller/class";
import { liveRows } from "@lightstart/light/model/binder";
import { computed, signal } from "@lightstart/light/signals";
import { env } from "@lightstart/light/env";
import { whenCarlos } from "@carlos/host";
import person from "../models/person.js";
import record from "../models/record.js";
import link from "../models/link.js";
import { buildPersonCard, contactsOf, filterPeople, recordsOf, searchPeople, sortPeople, vcardOf } from "../lib/people.js";

/** @import { Person, PersonCard, RecordRow, LinkRow } from "../lib/people.js" */
/** @typedef {{ request: (method: string, args?: unknown[]) => Promise<unknown>, ready: Promise<unknown> }} Carlos */
/** @typedef {{ id: string, name: string, url: string, username: string, lastSync: number, lastError: string }} CardDavAccount */

/**
 * The stand-in the app itself installed in a tab. carlOS never sets it.
 * @returns {boolean}
 */
const standalone = () => typeof globalThis !== "undefined" && Reflect.get(globalThis, "__dev") !== undefined;

/** @returns {string} */
const newId = () => "p-" + Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);

class People extends Controller {
  /** @type {import("@lightstart/light/model/binder").LiveRows<Person>} */
  rows = /** @type {import("@lightstart/light/model/binder").LiveRows<Person>} */ (/** @type {unknown} */ (liveRows(this, person, () => ({}))));
  /** @type {import("@lightstart/light/model/binder").LiveRows<RecordRow>} */
  records = /** @type {import("@lightstart/light/model/binder").LiveRows<RecordRow>} */ (/** @type {unknown} */ (liveRows(this, record, () => ({}))));
  /** @type {import("@lightstart/light/model/binder").LiveRows<LinkRow>} */
  links = /** @type {import("@lightstart/light/model/binder").LiveRows<LinkRow>} */ (/** @type {unknown} */ (liveRows(this, link, () => ({}))));

  /** @type {import("@lightstart/light/signals").Signal<string>} */
  filter = signal("all");
  /** @type {import("@lightstart/light/signals").Signal<string>} */
  query = signal("");
  /** @type {import("@lightstart/light/signals").Signal<string>} */
  notice = signal("");
  /** @type {import("@lightstart/light/signals").Signal<string>} */
  jump = signal("");
  /** @type {import("@lightstart/light/signals").Signal<CardDavAccount[]>} */
  carddavAccounts = signal(/** @type {CardDavAccount[]} */ ([]));
  ready = signal(false);
  /** @type {import("@lightstart/light/signals").Signal<number>} */
  width = signal(env.width);
  /** @type {import("@lightstart/light/signals").Computed<boolean>} */
  compact = computed(() => this.width.value < 600);

  /** @type {Carlos | null} */
  _carlos = null;
  /** @type {(() => void) | null} */
  _settle = null;
  /** @type {Promise<void> | null} */
  _ready = null;

  constructor() {
    super("people");
  }

  connected() {
    this.$own(env.subscribe((snapshot) => {
      this.width.value = snapshot.width;
    }));
    this._ready = new Promise((resolve) => {
      this._settle = resolve;
    });
    return (async () => {
      await Promise.all([this.rows.loaded(), this.records.loaded(), this.links.loaded()]).catch(() => {});
      this.ready.value = true;
      if (this._settle !== null) this._settle();
    })();
  }

  /** @returns {Promise<void>} */
  whenReady() {
    return this.ready.value ? Promise.resolve() : this._ready ?? Promise.resolve();
  }

  /**
   * carlOS's client, once it is on the page.
   * @returns {Promise<Carlos | null>}
   */
  async host() {
    if (this._carlos !== null) return this._carlos;
    const carlos = await whenCarlos();
    this._carlos = carlos === null ? null : /** @type {Carlos} */ (/** @type {unknown} */ (carlos));
    return this._carlos;
  }

  /** @param {string} value */
  setFilter(value) {
    this.filter.value = value;
  }

  /** @param {string} value */
  setQuery(value) {
    this.query.value = value;
  }

  /**
   * Ask the hub to open at a letter: clear the pivot and search first so its group is there.
   * @param {string} letter
   */
  jumpTo(letter) {
    this.filter.value = "all";
    this.query.value = "";
    this.jump.value = letter;
  }

  /** The letter the hub should scroll to, clearing it so it is taken once. @returns {string} */
  takeJump() {
    const letter = this.jump.value;
    this.jump.value = "";
    return letter;
  }

  /** @param {string} value */
  say(value) {
    this.notice.value = value;
  }

  clearNotice() {
    this.notice.value = "";
  }

  /** @param {string} id @returns {Person | null} */
  personFor(id) {
    return this.rows.value.find((row) => row.id === id) ?? null;
  }

  /** @param {string} id @returns {RecordRow[]} */
  recordsFor(id) {
    return recordsOf(id, this.records.value);
  }

  /** Whether a mail app can be reached here. @returns {boolean} */
  canMail() {
    return !standalone();
  }

  /** @param {string} handle @returns {Promise<void>} */
  async dial(handle) {
    const carlos = await this.host();
    if (carlos === null) {
      this.say("The call sheet opens inside carlOS.");
      return;
    }
    try {
      await carlos.request("calls.dial", [{ handle }]);
      this.clearNotice();
    } catch (error) {
      this.say(error instanceof Error ? error.message : String(error));
    }
  }

  /** @param {string} handle @returns {Promise<void>} */
  async compose(handle) {
    const carlos = await this.host();
    if (carlos === null) {
      this.say("The message composer opens inside carlOS.");
      return;
    }
    try {
      await carlos.request("messages.compose", [{ to: handle }]);
      this.clearNotice();
    } catch (error) {
      this.say(error instanceof Error ? error.message : String(error));
    }
  }

  /** @param {string} address @returns {Promise<void>} */
  async mail(address) {
    const carlos = await this.host();
    if (carlos === null) {
      this.say("Mail opens inside carlOS.");
      return;
    }
    try {
      await carlos.request("apps.open", ["mail", "mailto:" + address]);
      this.clearNotice();
    } catch (error) {
      this.say(error instanceof Error ? error.message : String(error));
    }
  }

  /** @param {string} id @param {string} recordId @returns {Promise<void>} */
  async unlink(id, recordId) {
    if (standalone()) {
      await record.edit(recordId, { person: "" });
      await this.refreshAll();
      this.say("Unlinked.");
      return;
    }
    const carlos = await this.host();
    if (carlos === null) return;
    try {
      await carlos.request("people.unlink", [{ person: id, record: recordId }]);
      await this.refreshAll();
      this.say("Unlinked.");
    } catch (error) {
      this.say(error instanceof Error ? error.message : String(error));
    }
  }

  /** @param {string} a @param {string} b @returns {Promise<string>} */
  async link(a, b) {
    if (standalone()) {
      for (const entry of this.recordsFor(b)) await record.edit(entry.id, { person: a });
      await person.remove(b);
      await this.refreshAll();
      this.say("Linked.");
      return a;
    }
    const carlos = await this.host();
    if (carlos === null) return a;
    try {
      const answer = /** @type {{ id?: unknown }} */ (await carlos.request("people.link", [{ a, b }]));
      await this.refreshAll();
      this.say("Linked.");
      return typeof answer?.id === "string" && answer.id.length > 0 ? answer.id : a;
    } catch (error) {
      this.say(error instanceof Error ? error.message : String(error));
      return a;
    }
  }

  /**
   * Create a person from a card; answers its id.
   * @param {PersonCard} card
   * @returns {Promise<string>}
   */
  async create(card) {
    if (standalone()) {
      const now = Date.now();
      const id = newId();
      const row = await person.add({ id, name: card.name, sortName: card.name, favorite: false, birthday: card.birthday, notes: card.notes, me: false, createdAt: now, updatedAt: now });
      await record.add({ id: "r-" + id, source: "app:people", sourceId: id, person: row.id, name: card.name, handles: card.tels.map((tel) => ({ kind: "tel", value: tel.value, label: tel.label })), emails: card.emails.map((email) => ({ value: email.value, label: email.label })), birthday: card.birthday, notes: card.notes, updatedAt: now });
      await this.refreshAll();
      return row.id;
    }
    const carlos = await this.host();
    if (carlos === null) return "";
    try {
      const answer = /** @type {{ id?: unknown }} */ (await carlos.request("people.create", [card]));
      await this.refreshAll();
      return typeof answer?.id === "string" ? answer.id : "";
    } catch (error) {
      this.say(error instanceof Error ? error.message : String(error));
      return "";
    }
  }

  /**
   * Save a card over an existing person.
   * @param {string} id
   * @param {PersonCard} card
   * @returns {Promise<boolean>}
   */
  async update(id, card) {
    if (standalone()) {
      await person.edit(id, { name: card.name, sortName: card.name, birthday: card.birthday, notes: card.notes, updatedAt: Date.now() });
      const existing = this.recordsFor(id).find((entry) => entry.source === "app:people") ?? this.recordsFor(id)[0];
      const now = Date.now();
      const rest = { handles: card.tels.map((tel) => ({ kind: "tel", value: tel.value, label: tel.label })), emails: card.emails.map((email) => ({ value: email.value, label: email.label })), birthday: card.birthday, notes: card.notes, name: card.name, updatedAt: now };
      if (existing === undefined) await record.add({ id: "r-" + id, source: "app:people", sourceId: id, person: id, ...rest });
      else await record.edit(existing.id, rest);
      await this.refreshAll();
      return true;
    }
    const carlos = await this.host();
    if (carlos === null) return false;
    try {
      await carlos.request("people.update", [{ id, ...card }]);
      await this.refreshAll();
      return true;
    } catch (error) {
      this.say(error instanceof Error ? error.message : String(error));
      return false;
    }
  }

  /** @param {string} id @param {boolean} on @returns {Promise<void>} */
  async favourite(id, on) {
    if (standalone()) {
      await person.edit(id, { favorite: on });
      await this.refreshAll();
      return;
    }
    const carlos = await this.host();
    if (carlos === null) return;
    try {
      await carlos.request("people.favorite", [{ id, on }]);
      await this.refreshAll();
    } catch (error) {
      this.say(error instanceof Error ? error.message : String(error));
    }
  }

  /**
   * A person's vCard: the backend's export inside carlOS, the demo rows in a tab.
   * @param {string} id
   * @returns {Promise<string>}
   */
  async exportVcf(id) {
    const row = this.personFor(id);
    if (standalone() || row === null) return row === null ? "" : vcardOf(row, this.records.value);
    const carlos = await this.host();
    if (carlos === null) return vcardOf(row, this.records.value);
    try {
      const answer = /** @type {{ vcard?: unknown }} */ (await carlos.request("people.export", [{ id }]));
      return typeof answer?.vcard === "string" && answer.vcard.length > 0 ? answer.vcard : vcardOf(row, this.records.value);
    } catch (error) {
      this.say(error instanceof Error ? error.message : String(error));
      return vcardOf(row, this.records.value);
    }
  }

  /**
   * Every person as one vCard file.
   * @returns {Promise<string>}
   */
  async exportAll() {
    if (standalone()) {
      const rows = sortPeople(this.rows.value);
      return rows.map((row) => vcardOf(row, this.records.value)).join("");
    }
    const carlos = await this.host();
    if (carlos === null) return "";
    const parts = [];
    for (const row of sortPeople(this.rows.value)) parts.push(await this.exportVcf(row.id));
    return parts.join("");
  }

  /**
   * Import a .vcf from a path under the home; answers how many were added, or -1 in a tab.
   * @param {string} path
   * @returns {Promise<number>}
   */
  async importVcf(path) {
    if (standalone()) return -1;
    const carlos = await this.host();
    if (carlos === null) return -1;
    try {
      const answer = /** @type {{ added?: unknown }} */ (await carlos.request("people.import", [{ path }]));
      await this.refreshAll();
      return typeof answer?.added === "number" ? answer.added : 0;
    } catch (error) {
      this.say(error instanceof Error ? error.message : String(error));
      return 0;
    }
  }

  /**
   * Import the SIM's phonebook; answers how many were added, or why not.
   * @returns {Promise<{ added: number, reason: string }>}
   */
  async importSim() {
    if (standalone()) return { added: 0, reason: "inside" };
    const carlos = await this.host();
    if (carlos === null) return { added: 0, reason: "inside" };
    try {
      const answer = /** @type {{ added?: unknown }} */ (await carlos.request("people.importSim", []));
      await this.refreshAll();
      const added = typeof answer?.added === "number" ? answer.added : 0;
      return { added, reason: added > 0 ? "" : "empty" };
    } catch (error) {
      return { added: 0, reason: error instanceof Error ? error.message : String(error) };
    }
  }

  async refreshAll() {
    await Promise.all([this.rows.refresh(), this.records.refresh(), this.links.refresh()]).catch(() => {});
  }

  /**
   * Read the CardDAV accounts into `carddavAccounts`.
   * @returns {Promise<CardDavAccount[]>}
   */
  async loadAccounts() {
    if (standalone()) return this.carddavAccounts.value;
    const carlos = await this.host();
    if (carlos === null) return this.carddavAccounts.value;
    try {
      const answer = await carlos.request("people.accounts", []);
      this.carddavAccounts.value = Array.isArray(answer) ? /** @type {CardDavAccount[]} */ (answer) : [];
    } catch (error) {
      this.say(error instanceof Error ? error.message : String(error));
    }
    return this.carddavAccounts.value;
  }

  /**
   * Add a CardDAV account; answers its id, or why the server could not be added.
   * @param {{ name: string, url: string, username: string, password: string }} input
   * @returns {Promise<{ id: string } | { error: string }>}
   */
  async addAccount(input) {
    if (standalone()) {
      const id = newId();
      this.carddavAccounts.value = [
        ...this.carddavAccounts.value,
        { id, name: input.name.length > 0 ? input.name : input.url, url: input.url, username: input.username, lastSync: Date.now(), lastError: "" },
      ];
      return { id };
    }
    const carlos = await this.host();
    if (carlos === null) return { error: "Accounts work inside carlOS." };
    try {
      const answer = await carlos.request("people.addAccount", [input]);
      const record = typeof answer === "object" && answer !== null ? /** @type {Record<string, unknown>} */ (answer) : {};
      const id = typeof record["id"] === "string" ? record["id"] : "";
      const problem = typeof record["error"] === "string" ? record["error"] : "";
      await this.loadAccounts();
      if (id.length > 0) return { id };
      return { error: problem.length > 0 ? problem : "The account could not be added." };
    } catch (error) {
      return { error: error instanceof Error ? error.message : String(error) };
    }
  }

  /**
   * Forget a CardDAV account and every record it brought.
   * @param {string} id
   * @returns {Promise<void>}
   */
  async removeAccount(id) {
    if (standalone()) {
      this.carddavAccounts.value = this.carddavAccounts.value.filter((account) => account.id !== id);
      await this.refreshAll();
      return;
    }
    const carlos = await this.host();
    if (carlos === null) return;
    try {
      await carlos.request("people.removeAccount", [{ id }]);
      await Promise.all([this.loadAccounts(), this.refreshAll()]);
    } catch (error) {
      this.say(error instanceof Error ? error.message : String(error));
    }
  }

  /**
   * Pull a CardDAV account now.
   * @param {string} id
   * @returns {Promise<{ added: number, removed: number } | { error: string }>}
   */
  async syncAccount(id) {
    if (standalone()) return { added: 0, removed: 0 };
    const carlos = await this.host();
    if (carlos === null) return { error: "Accounts work inside carlOS." };
    try {
      const answer = await carlos.request("people.syncAccount", [{ id }]);
      const record = typeof answer === "object" && answer !== null ? /** @type {Record<string, unknown>} */ (answer) : {};
      await Promise.all([this.loadAccounts(), this.refreshAll()]);
      const problem = typeof record["error"] === "string" ? record["error"] : "";
      if (problem.length > 0) return { error: problem };
      return { added: typeof record["added"] === "number" ? record["added"] : 0, removed: typeof record["removed"] === "number" ? record["removed"] : 0 };
    } catch (error) {
      await this.loadAccounts();
      return { error: error instanceof Error ? error.message : String(error) };
    }
  }

  /** @param {string} id @returns {Promise<void>} */
  async remove(id) {
    if (standalone()) {
      for (const entry of this.recordsFor(id)) await record.remove(entry.id);
      await person.remove(id);
      await this.refreshAll();
      return;
    }
    const carlos = await this.host();
    if (carlos === null) return;
    try {
      await carlos.request("people.remove", [{ id }]);
      await this.refreshAll();
    } catch (error) {
      this.say(error instanceof Error ? error.message : String(error));
    }
  }

  /** @param {string} id @returns {Promise<void>} */
  async setMe(id) {
    if (standalone()) {
      for (const row of this.rows.value) if (row.me && row.id !== id) await person.edit(row.id, { me: false });
      await person.edit(id, { me: true });
      await this.refreshAll();
      return;
    }
    const carlos = await this.host();
    if (carlos === null) return;
    try {
      await carlos.request("people.setMe", [{ id }]);
      await this.refreshAll();
    } catch (error) {
      this.say(error instanceof Error ? error.message : String(error));
    }
  }

  /**
   * The people the hub shows now: the pivot, then the search.
   * @returns {Person[]}
   */
  visible() {
    return searchPeople(filterPeople(this.rows.value, this.filter.value), this.query.value, this.records.value);
  }

  /** @param {string} id @returns {Promise<{ handles: import("../lib/people.js").Handle[], emails: import("../lib/people.js").Contact[] }>} */
  async contacts(id) {
    return contactsOf(id, this.records.value);
  }

  /** @param {PersonCard} card @returns {PersonCard} */
  card(card) {
    return buildPersonCard(card);
  }
}

export default new People();
