/**
 * @file The person's choices, carried once from where the page kept them to the backend's `setting`
 * row: the page's own IndexedDB (`carlos-os`, its `setting` row), or before it the old shell's
 * localStorage keys (lib/legacy.js). The backend keeps blocking, the screen's timeouts and the
 * mode, so those stay its own. Done once, marked in localStorage; the old database stays.
 */
import { legacySettings } from "./legacy.js";

/** The localStorage key marking the choices carried. */
export const CARRIED_KEY = "carlos.carried";

/** @type {string} */
const OLD_DATABASE = "carlos-os";

/** @type {Set<string>} */
const BACKEND_FIELDS = new Set(["id", "blocking", "screenOffSeconds", "sleepAfterSeconds", "screenOffAuto", "mode"]);

/** @typedef {{ getItem: (key: string) => string | null, setItem: (key: string, value: string) => void }} CarryStorage */

/**
 * The fields to write into the backend's row: the old row's but the backend's own, or the old
 * shell's keys when there is no old row and the old shell left some; null when there is nothing.
 * @param {Record<string, unknown> | null} oldRow
 * @param {CarryStorage | null} storage
 * @returns {Record<string, unknown> | null}
 */
export const carriedFields = (oldRow, storage) => {
  if (oldRow !== null) {
    /** @type {Record<string, unknown>} */
    const fields = {};
    for (const key of Object.keys(oldRow)) if (!BACKEND_FIELDS.has(key)) fields[key] = oldRow[key];
    return Object.keys(fields).length > 0 ? fields : null;
  }
  if (storage === null || storage.getItem("carlos.onboarded") === null) return null;
  return legacySettings(storage);
};

/**
 * The old database's `setting` row by id, null when the database, its store or the row is absent.
 * The database is opened without a version, so nothing in it changes.
 * @param {IDBFactory} databases
 * @param {string} id
 * @returns {Promise<Record<string, unknown> | null>}
 */
export const readOldRow = async (databases, id) => {
  const known = typeof databases.databases === "function" ? await databases.databases() : [];
  if (!known.some((entry) => entry.name === OLD_DATABASE)) return null;
  /** @type {IDBDatabase} */
  const db = await new Promise((resolve, reject) => {
    const request = databases.open(OLD_DATABASE);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error("could not open " + OLD_DATABASE));
  });
  try {
    if (!db.objectStoreNames.contains("setting")) return null;
    const row = await new Promise((resolve, reject) => {
      const request = db.transaction("setting", "readonly").objectStore("setting").get(id);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error ?? new Error("could not read the old setting"));
    });
    return typeof row === "object" && row !== null ? /** @type {Record<string, unknown>} */ (row) : null;
  } finally {
    db.close();
  }
};

/**
 * Carry the choices once: read the old row (or keys), write them with `write`, then mark them
 * carried. A failure leaves them unmarked, to try again at the next start.
 * @param {{ databases: IDBFactory | null, storage: CarryStorage | null, id: string, write: (fields: Record<string, unknown>) => Promise<void> }} options
 * @returns {Promise<void>}
 */
export const carryOver = async ({ databases, storage, id, write }) => {
  if (storage === null || storage.getItem(CARRIED_KEY) === "1") return;
  const oldRow = databases === null ? null : await readOldRow(databases, id);
  const fields = carriedFields(oldRow, storage);
  if (fields !== null) await write(fields);
  storage.setItem(CARRIED_KEY, "1");
};
