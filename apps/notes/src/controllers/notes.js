import { Controller } from "@lightstart/light/controller/class";
import { liveRows } from "@lightstart/light/model/binder";
import { computed, signal } from "@lightstart/light/signals";
import { env } from "@lightstart/light/env";
import note from "../models/note.js";

/** @import { Note } from "../models/note.js" */

class Notes extends Controller {
  /** @type {import("@lightstart/light/model/binder").LiveRows<Note>} */
  rows = liveRows(this, note, () => ({ order: "-updated" }));

  ready = signal(false);

  /** @type {import("@lightstart/light/signals").Signal<number>} */
  width = signal(env.width);
  /** @type {import("@lightstart/light/signals").Computed<boolean>} */
  compact = computed(() => this.width.value < 600);

  constructor() {
    super("notes");
  }

  connected() {
    this.$own(env.subscribe((snapshot) => {
      this.width.value = snapshot.width;
    }));
    return this.rows.loaded().then(() => {
      this.ready.value = true;
    });
  }

  /**
   * The note with `id`, or null when it is not here.
   * @param {string} id
   * @returns {Note | null}
   */
  find(id) {
    return this.rows.peek().find((row) => row.id === id) ?? null;
  }

  /**
   * A note's title: its first line, or a placeholder while it is empty.
   * @param {Note} row
   * @returns {string}
   */
  titleOf(row) {
    const line = row.text.split("\n")[0].trim();
    return line.length > 0 ? line : "New note";
  }

  /**
   * A new, empty note; answers its id.
   * @returns {Promise<string>}
   */
  async create() {
    const now = Date.now();
    const row = await note.add({ text: "", created: now, updated: now });
    await this.rows.refresh();
    return row.id;
  }

  /**
   * Save what the editor holds.
   * @param {string} id
   * @param {string} text
   * @returns {Promise<void>}
   */
  async save(id, text) {
    await note.edit(id, { text, updated: Date.now() });
  }

  /**
   * Delete a note.
   * @param {string} id
   * @returns {Promise<void>}
   */
  async remove(id) {
    await note.remove(id);
    await this.rows.refresh();
  }
}

export default new Notes();
