/**
 * @file A game's statistics, per key (one key for a one-board game, one per level for a game with
 * levels): played, won, best time and the current win streak. Plain data the game keeps in its save
 * with `toJSON` and reads back with `load`.
 */

/** @typedef {{ played: number, won: number, best: number, streak: number }} StatsEntry */

/** @param {unknown} value @returns {value is Record<string, unknown>} */
const isRecord = (value) => typeof value === "object" && value !== null && !Array.isArray(value);

/** @param {unknown} value @returns {number} */
const countOf = (value) => (Number.isFinite(Number(value)) ? Math.max(0, Math.floor(Number(value))) : 0);

/** A fresh entry with nothing played. @returns {StatsEntry} */
export const emptyEntry = () => ({ played: 0, won: 0, best: 0, streak: 0 });

/** @param {unknown} value @returns {StatsEntry} */
const normalize = (value) => {
  if (!isRecord(value)) return emptyEntry();
  return {
    played: countOf(value.played),
    won: countOf(value.won),
    best: countOf(value.best),
    streak: countOf(value.streak),
  };
};

/**
 * A statistics store over one or more keys.
 * @param {{ keys?: string[], initial?: unknown }} [options]
 */
export const createStats = ({ keys = ["default"], initial = null } = {}) => {
  /** @type {Record<string, StatsEntry>} */
  const data = {};
  for (const key of keys) data[key] = emptyEntry();

  /**
   * Read a saved statistics object, keeping the keys it names and the defaults for the rest.
   * @param {unknown} value
   * @returns {void}
   */
  const load = (value) => {
    if (!isRecord(value)) return;
    for (const [key, entry] of Object.entries(value)) data[key] = normalize(entry);
  };

  /** @param {string} key @returns {StatsEntry} */
  const ensure = (key) => {
    data[key] ??= emptyEntry();
    return data[key];
  };

  /**
   * A finished game for `key`: played always rises, won and the streak when it was won, and the best
   * time only when it was beaten (0 means no best yet).
   * @param {string} key
   * @param {{ won: boolean, elapsed: number }} result
   * @returns {StatsEntry}
   */
  const finish = (key, { won, elapsed }) => {
    const entry = ensure(key);
    entry.played += 1;
    if (won) {
      entry.won += 1;
      entry.streak += 1;
      const time = Math.max(0, Math.floor(elapsed));
      if (entry.best === 0 || time < entry.best) entry.best = time;
    } else {
      entry.streak = 0;
    }
    return { ...entry };
  };

  /** @param {string} key @returns {StatsEntry} */
  const entry = (key) => ({ ...ensure(key) });

  /** Every key's entry as plain data. @returns {Record<string, StatsEntry>} */
  const snapshot = () => Object.fromEntries(Object.entries(data).map(([key, value]) => [key, { ...value }]));

  if (initial !== null) load(initial);

  return { entry, snapshot, load, finish, toJSON: snapshot };
};
