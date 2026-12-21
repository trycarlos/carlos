/**
 * @file The person's choices: the one `setting` row kept on the device (models/setting.js), read
 * as `saved` (null until it is written the first time; each field's default stands in) and written
 * through `save`. The appearance, the look, the lock screen, the home, onboarding and notifications
 * read their choices here and keep the meaning of each. On carlOS the backend keeps the row: in a
 * start that ran unlocked it is added if missing (seed.js's row there) and the choices the page kept
 * itself before are carried into it once (lib/carry-over.js), before any is read in that start.
 */
import { Controller } from "@lightstart/light/controller/class";
import { liveRows } from "@lightstart/light/model/binder";
import { computed, signal } from "@lightstart/light/signals";
import { backend, backendKeepsModels } from "../lib/backend/index.js";
import { carryOver } from "../lib/carry-over.js";
import { legacySettings } from "../lib/legacy.js";
import { savedAppKeys } from "../lib/app-ids.js";
import setting from "../models/setting.js";
import lock from "./lock.js";

/** @import { Setting } from "../models/setting.js" */

/** The row's id: there is one, the device's. */
export const SETTINGS_ID = "device";

class Preferences extends Controller {
  /** @type {import("@lightstart/light/model/binder").LiveRows<Setting>} */
  rows = liveRows(this, setting, () => ({ where: { id: SETTINGS_ID } }));

  /** @type {import("@lightstart/light/signals").Signal<boolean>} */
  carried = signal(!backendKeepsModels());

  /** @type {import("@lightstart/light/signals").Computed<Setting | null>} */
  saved = computed(() => {
    const row = this.carried.value && this.rows.value.length > 0 ? this.rows.value[0] : null;
    return row === null ? null : { ...row, gameTiles: savedAppKeys(row.gameTiles) };
  });

  constructor() {
    super("preferences");
  }

  connected() {
    this.carried.value = !backendKeepsModels();
    return null;
  }

  /**
   * Add the backend's row if missing and carry the page's old choices into it once, in a start that
   * ran unlocked (carlos-root hands the page's storage and says how the start ran); the row is read
   * only after. A locked start reads the row and writes nothing. A write a lock refused is left to
   * the restart at the next unlock; any other failure is logged and left to the next start. Nothing
   * to do where the backend does not keep it.
   * @param {import("../lib/carry-over.js").CarryStorage | null} storage
   * @param {IDBFactory | null} databases
   * @param {boolean} unlocked
   */
  carryFrom(storage, databases, unlocked) {
    if (this.carried.peek()) return;
    if (!unlocked) {
      this.carried.value = true;
      return;
    }
    void this._addRow(storage)
      .then(() => carryOver({ databases, storage, id: SETTINGS_ID, write: (fields) => this.save(fields) }))
      .catch((error) => {
        if (lock.locked.peek()) lock.restartAtUnlock();
        else void backend().log("warn", "preferences: " + String(error));
      })
      .finally(() => {
        this.carried.value = true;
      });
  }

  /**
   * @param {import("../lib/carry-over.js").CarryStorage | null} storage
   * @returns {Promise<void>}
   */
  async _addRow(storage) {
    if (!(await setting.exists({ id: SETTINGS_ID }))) await setting.add({ id: SETTINGS_ID, ...legacySettings(storage) });
  }

  /**
   * @param {Partial<Omit<Setting, "id">>} changes
   * @returns {Promise<void>}
   */
  async save(changes) {
    if (!(await setting.exists({ id: SETTINGS_ID }))) await setting.add({ id: SETTINGS_ID, ...changes });
    else await setting.edit(SETTINGS_ID, changes);
  }
}

export default new Preferences();
