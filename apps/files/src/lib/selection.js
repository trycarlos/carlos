/**
 * @file The desktop's selection and naming arithmetic, kept pure for node tests: a rectangle from
 * two points, the items a marquee's rectangle touches, the range between a click and an anchor,
 * the part of a name before its extension, and the first free "name", "name (2)", "name (3)".
 */

/**
 * @typedef {{ left: number, top: number, right: number, bottom: number }} Box
 * @typedef {{ name: string, left: number, top: number, right: number, bottom: number }} HitBox
 */

/**
 * @param {number} ax
 * @param {number} ay
 * @param {number} bx
 * @param {number} by
 * @returns {Box}
 */
export const boxOf = (ax, ay, bx, by) => ({
  left: Math.min(ax, bx),
  top: Math.min(ay, by),
  right: Math.max(ax, bx),
  bottom: Math.max(ay, by),
});

/**
 * @param {Box} a
 * @param {Box} b
 * @returns {boolean}
 */
const touches = (a, b) => a.left <= b.right && a.right >= b.left && a.top <= b.bottom && a.bottom >= b.top;

/**
 * @param {Box} marquee
 * @param {HitBox[]} boxes
 * @returns {string[]}
 */
export const rectsTouched = (marquee, boxes) =>
  boxes.filter((box) => touches(marquee, box)).map((box) => box.name);

/**
 * @param {string[]} names
 * @param {string} anchor
 * @param {string} target
 * @returns {string[]}
 */
export const rangeSelection = (names, anchor, target) => {
  const from = names.indexOf(anchor);
  const to = names.indexOf(target);
  if (from < 0 || to < 0) return to < 0 ? [] : [target];
  const start = Math.min(from, to);
  const end = Math.max(from, to);
  return names.slice(start, end + 1);
};

/**
 * @param {string} name
 * @returns {string}
 */
export const baseName = (name) => {
  const dot = name.lastIndexOf(".");
  return dot > 0 ? name.slice(0, dot) : name;
};

/**
 * @param {string} name
 * @param {Iterable<string>} taken
 * @returns {string}
 */
export const nextFreeName = (name, taken) => {
  const used = new Set(taken);
  if (!used.has(name)) return name;
  const dot = name.lastIndexOf(".");
  const stem = dot > 0 ? name.slice(0, dot) : name;
  const extension = dot > 0 ? name.slice(dot) : "";
  for (let index = 2; ; index += 1) {
    const candidate = stem + " (" + index + ")" + extension;
    if (!used.has(candidate)) return candidate;
  }
};

/**
 * @param {number[]} sizes
 * @returns {number}
 */
export const totalSize = (sizes) => sizes.reduce((sum, size) => sum + Math.max(0, size), 0);
