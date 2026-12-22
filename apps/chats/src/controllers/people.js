/** @file People: the names of those who write, and everyone in the account's address book. */
import { Controller } from "@lightstart/light/controller/class";
import { liveRows } from "@lightstart/light/model/binder";
import { computed } from "@lightstart/light/signals";
import contact from "../models/contact.js";
import { write } from "../lib/store.js";
import whatsapp from "./whatsapp.js";

/** @import { Contact } from "../models/contact.js" */

class People extends Controller {
  /** @type {import("@lightstart/light/model/binder").LiveRows<Contact>} */
  rows = liveRows(this, contact, () => ({ order: "name" }));

  /** @type {import("@lightstart/light/signals").Computed<Map<string, Contact>>} the people held, by id */
  byId = computed(() => new Map(this.rows.value.map((row) => [row.id, row])));

  /** @type {import("@lightstart/light/signals").Computed<Contact[]>} those in the account's address book, by name */
  saved = computed(() => this.rows.value.filter((row) => row.saved).sort((a, b) => a.name.localeCompare(b.name)));

  constructor() {
    super("people");
  }

  /** @param {string} id @returns {string} */
  nameOf(id) {
    return this.byId.value.get(id)?.name ?? "";
  }

  /** The name for a narrow place: the first one, when it is known. @param {string} id @returns {string} */
  shortOf(id) {
    const row = this.byId.value.get(id);
    return row === undefined ? "" : row.short.length > 0 ? row.short : row.name;
  }

  /**
   * Keep the names of these people, those not held yet. Runs inside the queue.
   * @param {string[]} ids
   */
  async meet(ids) {
    const wanted = [...new Set(ids)].filter((id) => id.length > 0);
    const known = await Promise.all(wanted.map((id) => contact.get(id)));
    const unknown = wanted.filter((_, i) => !known[i]);
    if (unknown.length > 0) await contact.addMany(await whatsapp.current().contacts(unknown));
  }

  async refresh() {
    const told = await (await whatsapp.ready()).people();
    if (told.length === 0) return;
    await whatsapp.queue(async () => {
      const held = await contact.getAll();
      const saved = new Set(told.map((one) => one.id));
      await write(contact, held, told.map((one) => ({ ...one, saved: true })));
      for (const row of held) if (row.saved && !saved.has(row.id)) await contact.edit(row.id, { saved: false });
    });
  }
}

export default new People();
