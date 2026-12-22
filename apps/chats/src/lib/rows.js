/**
 * @file What to write when the engine says something the store may already hold. The store refuses
 * a repeated id and a refused row cancels its whole batch, so rows are compared first and only the
 * differences are written. Pure: no store, no DOM.
 */

/** @typedef {{ id: string, [field: string]: unknown }} Row */
/** @typedef {"" | "sending" | "sent" | "delivered" | "read" | "failed"} State */

/** How far a sent message has got; a late report never takes one back. */
const REACHED = ["", "failed", "sending", "sent", "delivered", "read"];

/** The id of a message written before the engine could name it. */
export const LOCAL = "local:";

/**
 * The state WhatsApp's ack number means.
 * @param {number} ack
 * @returns {State}
 */
export const stateOf = (ack) => ack < 0 ? "failed" : ack === 0 ? "sending" : ack === 1 ? "sent" : ack === 2 ? "delivered" : "read";

/**
 * The further of two states.
 * @param {string} held
 * @param {string} told
 * @returns {string}
 */
export const further = (held, told) => REACHED.indexOf(told) > REACHED.indexOf(held) ? told : held;

/** @param {unknown} a @param {unknown} b @returns {boolean} */
const same = (a, b) => a === b || (typeof a === "object" && typeof b === "object" && JSON.stringify(a) === JSON.stringify(b));

/**
 * The fields of `told` that differ from `held`, or null when none do.
 * @param {Row} held
 * @param {Row} told
 * @returns {Record<string, unknown> | null}
 */
export const changesTo = (held, told) => {
  /** @type {Record<string, unknown>} */
  const patch = {};
  for (const [field, value] of Object.entries(told)) {
    if (field === "id" || value === undefined) continue;
    const next = field === "state" ? further(String(held.state ?? ""), String(value)) : value;
    if (!same(held[field], next)) patch[field] = next;
  }
  return Object.keys(patch).length > 0 ? patch : null;
};

/**
 * What brings `held` up to `told`: the rows to add, and the changes by id. A row told twice counts
 * once, the last one.
 * @template {Row} R
 * @param {Row[]} held
 * @param {R[]} told
 * @returns {{ add: R[], edit: { id: string, patch: Record<string, unknown> }[] }}
 */
export const difference = (held, told) => {
  const byId = new Map(held.map((row) => [row.id, row]));
  /** @type {R[]} */
  const add = [];
  /** @type {{ id: string, patch: Record<string, unknown> }[]} */
  const edit = [];
  for (const row of new Map(told.map((one) => [one.id, one])).values()) {
    const before = byId.get(row.id);
    if (before === undefined) {
      add.push(row);
      continue;
    }
    const patch = changesTo(before, row);
    if (patch !== null) edit.push({ id: row.id, patch });
  }
  return { add, edit };
};

/**
 * Whether messages are missing between what is held and the latest page: nothing in the page is
 * held, though older messages are. A message not sent yet does not count as held.
 * @param {{ id: string, at: number }[]} held
 * @param {{ id: string, at: number }[]} page oldest first
 * @returns {boolean}
 */
export const hasGap = (held, page) => {
  const first = page[0];
  if (first === undefined) return false;
  const known = held.filter((row) => !row.id.startsWith(LOCAL));
  const ids = new Set(known.map((row) => row.id));
  return known.some((row) => row.at < first.at) && !page.some((row) => ids.has(row.id));
};

/** @param {number} a @param {number} b @returns {boolean} */
const sameSecond = (a, b) => Math.floor(a / 1000) === Math.floor(b / 1000);

/**
 * Messages with a time of their own each. WhatsApp's times are whole seconds, so those of one
 * second take a millisecond more than the one before, and one already held keeps the time it has.
 * @template {{ id: string, at: number }} R
 * @param {R[]} told oldest first
 * @param {{ id: string, at: number }[]} held
 * @param {number} [before] the time of the message before the first
 * @returns {R[]}
 */
export const inOrder = (told, held, before = 0) => {
  const times = new Map(held.map((row) => [row.id, row.at]));
  let last = before;
  return told.map((row) => {
    const mine = times.get(row.id);
    const at = mine !== undefined && sameSecond(mine, row.at) ? mine : last >= row.at && sameSecond(last, row.at) ? last + 1 : row.at;
    last = Math.max(last, at);
    return { ...row, at };
  });
};
