/**
 * @file Fair deals: a game can deal from a list of seeds already proven fair (winnable or solvable
 * without a guess), or generate candidates until one is fair and say plainly when it fell back to
 * an unchecked one. Seeds are numbers; a list is an array or the compact delta-encoded string
 * `encodeSeeds` writes and `decodeSeeds` reads.
 */

/** @param {unknown} value @returns {value is number[]} */
const isSeedList = (value) => Array.isArray(value) && value.every((seed) => typeof seed === "number" && Number.isInteger(seed) && seed >= 0);

/**
 * A list of seeds as one compact string: the gaps between the sorted seeds, in base 36.
 * @param {number[]} seeds
 * @returns {string}
 */
export const encodeSeeds = (seeds) => {
  const sorted = [...new Set(seeds)].filter((seed) => Number.isInteger(seed) && seed >= 0).sort((a, b) => a - b);
  let previous = 0;
  const parts = [];
  for (const seed of sorted) {
    parts.push((seed - previous).toString(36));
    previous = seed;
  }
  return parts.join(".");
};

/**
 * The seeds a compact string, or a list already in that shape, carries.
 * @param {string | number[]} encoded
 * @returns {number[]}
 */
export const decodeSeeds = (encoded) => {
  if (isSeedList(encoded)) return [...encoded];
  if (typeof encoded !== "string" || encoded.length === 0) return [];
  const seeds = [];
  let previous = 0;
  for (const part of encoded.split(".")) {
    const delta = Number.parseInt(part, 36);
    if (!Number.isFinite(delta) || delta < 0) return [];
    previous += delta;
    seeds.push(previous);
  }
  return seeds;
};

/**
 * One seed from `seeds`, chosen uniformly with `random` (0 to 1). A list may be an array or the
 * compact string `encodeSeeds` writes; an empty list answers null.
 * @param {{ seeds: number[] | string, random?: () => number }} options
 * @returns {number | null}
 */
export const pickFair = ({ seeds, random = Math.random }) => {
  const list = decodeSeeds(seeds);
  if (list.length === 0) return null;
  const at = Math.min(list.length - 1, Math.max(0, Math.floor(random() * list.length)));
  return list[at];
};

/**
 * Generate candidates with `make(attempt)` until `isFair(candidate)` holds or the budget runs out
 * (at most `maxTries` of them). `tries` counts those made; when none was fair, `value` is the last
 * candidate so a game can still deal it and say it is unchecked.
 * @param {{ make: (attempt: number) => unknown, isFair: (candidate: unknown) => boolean, budgetMs?: number, maxTries?: number, now?: () => number }} options
 * @returns {{ value: unknown, fair: boolean, tries: number }}
 */
export const findFair = ({ make, isFair, budgetMs = 400, maxTries = Number.POSITIVE_INFINITY, now = Date.now }) => {
  const start = now();
  let value;
  let tries = 0;
  while (tries < maxTries && now() - start < budgetMs) {
    value = make(tries);
    tries += 1;
    if (isFair(value)) return { value, fair: true, tries };
  }
  return { value, fair: false, tries };
};
