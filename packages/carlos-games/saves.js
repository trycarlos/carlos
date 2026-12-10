/**
 * @file The save glue: one debounced save through carlOS's `games.save`, a copy kept in the page's
 * own storage for the demo and the offline shell, and `load` reading `games.load` first and the
 * local copy when the host has none. It handles both answer shapes (`games.load` answers the bare
 * saved value of older hosts, or `{ data, intact }` from one that checked the file) and flushes on
 * `app.paused`, so leaving the game never waits out the debounce.
 */

/** @typedef {{ data: unknown, intact: boolean }} SaveAnswer */
/** @typedef {{ request: (name: string, values: unknown[]) => Promise<unknown>, on?: (name: string, handler: (value: unknown) => void) => (() => void) | undefined }} RequestClient */

/**
 * The save and whether it is intact, from either answer shape; null when there is no save.
 * @param {unknown} answer
 * @returns {SaveAnswer | null}
 */
export const unwrapSave = (answer) => {
  if (typeof answer !== "object" || answer === null) return null;
  const record = /** @type {Record<string, unknown>} */ (answer);
  if (Object.hasOwn(record, "intact") || Object.hasOwn(record, "data"))
    return { data: record.data ?? null, intact: record.intact !== false };
  return { data: answer, intact: true };
};

/**
 * A guarded call to carlOS: absent, refused or failed, it answers null and the game plays on.
 * @param {unknown} carlos
 * @param {string} method
 * @param {unknown[]} args
 * @returns {Promise<unknown>}
 */
export const call = async (carlos, method, args) => {
  const client = /** @type {RequestClient | null} */ (carlos);
  if (client === null || client === undefined || typeof client.request !== "function") return null;
  try {
    return await client.request(method, args);
  } catch {
    return null;
  }
};

/**
 * The save glue for one game. `save(data)` keeps `data` and writes it after `debounceMs` (and at
 * once on `app.paused`), `load()` reads the host's save or the local copy, and `attach(carlos)`
 * points it at a host that has just answered.
 * @param {unknown} [carlos]
 * @param {{ debounceMs?: number, key?: string | null, storage?: Storage | null, onPause?: (() => void) | null }} [options]
 */
export const createSaves = (carlos = null, { debounceMs = 300, key = null, storage = null, onPause = null } = {}) => {
  /** @type {RequestClient | null} */
  let client = /** @type {RequestClient | null} */ (carlos);
  /** @type {unknown} */
  let pending = undefined;
  /** @type {ReturnType<typeof setTimeout> | null} */
  let timer = null;
  /** @type {(() => void) | null} */
  let unsubscribe = null;

  /** @returns {Storage | null} */
  const store = () => storage ?? /** @type {Storage | null} */ (globalThis.localStorage ?? null);

  /** @param {unknown} data @returns {void} */
  const write = (data) => {
    if (key === null) return;
    try {
      store()?.setItem(key, JSON.stringify(data));
    } catch {}
  };

  /** @returns {void} */
  const flush = () => {
    if (timer !== null) {
      clearTimeout(timer);
      timer = null;
    }
    if (pending === undefined) return;
    write(pending);
    if (client !== null) void call(client, "games.save", [pending]);
  };

  /**
   * Keep `data` as the save and write it after the debounce.
   * @param {unknown} data
   * @returns {void}
   */
  const save = (data) => {
    pending = data;
    if (timer !== null) clearTimeout(timer);
    timer = setTimeout(() => {
      timer = null;
      flush();
    }, debounceMs);
  };

  /**
   * The host's save, or the local copy when the host has none; null when there is neither.
   * @returns {Promise<SaveAnswer | null>}
   */
  const load = async () => {
    const answer = client === null ? null : await call(client, "games.load", []);
    let result = unwrapSave(answer);
    if (result === null || result.data === null) {
      let local = null;
      if (key !== null) {
        try {
          const raw = store()?.getItem(key) ?? null;
          local = raw === null ? null : JSON.parse(raw);
        } catch {
          local = null;
        }
      }
      result = unwrapSave(local);
    }
    return result;
  };

  /** @param {unknown} next @returns {void} */
  const attach = (next) => {
    if (unsubscribe !== null) {
      unsubscribe();
      unsubscribe = null;
    }
    const received = /** @type {RequestClient | null} */ (next);
    client = received;
    if (received !== null && typeof received.on === "function") {
      const off = received.on("app.paused", () => {
        if (onPause !== null) onPause();
        flush();
      });
      if (typeof off === "function") unsubscribe = off;
    }
  };

  /** @returns {void} */
  const dispose = () => {
    if (timer !== null) {
      clearTimeout(timer);
      timer = null;
    }
    if (unsubscribe !== null) {
      unsubscribe();
      unsubscribe = null;
    }
  };

  if (carlos !== null) attach(carlos);
  return { save, flush, load, attach, dispose };
};
