/**
 * @file The shape `games.load` answers: the bare saved value of older hosts, or `{ data, intact }`
 * from a host that checked the file. `intact` is false when the save was changed outside the game.
 */

/** @typedef {{ data: unknown, intact: boolean }} SaveAnswer */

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
