/**
 * @file The Mustache home's pure parts: the greeting as the face writes it, the apps cut into
 * blocks, where a line leads, and colour contrast for the presets (carlOS's, shared).
 */

export { contrast } from "@carlos/ui/theme/colour.js";

/** How many apps a block holds: two columns of five. */
export const BLOCK = 10;

/** How many words a page of the Words layout holds. */
export const WORDS = 8;

/**
 * The greeting in the clock's place: the hour's, to the person's first name when there is one.
 * @param {Date} date
 * @param {string} name
 * @returns {string}
 */
export const greeting = (date, name) => {
  const hour = date.getHours();
  const words = hour < 5 ? "Good evening" : hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
  const first = name.trim().split(/\s+/)[0] ?? "";
  return first.length > 0 ? words + ", " + first : words;
};

/**
 * Lists cut into blocks: the first list is the first block (the person's own, at most `size`),
 * the rest follow in blocks of `size`.
 * @template T
 * @param {readonly T[]} first
 * @param {readonly T[]} rest
 * @param {number} size
 * @returns {T[][]}
 */
export const blocksOf = (first, rest, size) => {
  /** @type {T[][]} */
  const blocks = [];
  if (first.length > 0) blocks.push(first.slice(0, size));
  const after = [...first.slice(size), ...rest];
  for (let at = 0; at < after.length; at += size) blocks.push(after.slice(at, at + size));
  return blocks;
};

/**
 * The apps in blocks: the person's pinned ones first, the others straight after them, cut in
 * blocks of `size`, so no block is left with holes where the pinned ones end.
 * @template T
 * @param {readonly T[]} pinned
 * @param {readonly T[]} others
 * @param {number} size
 * @returns {T[][]}
 */
export const appBlocks = (pinned, others, size) => blocksOf([], [...pinned, ...others], size);

/** @type {Readonly<Record<string, string>>} */
const LINE_APPS = Object.freeze({ messages: "messages", next: "tasks", playing: "music", battery: "settings" });

/**
 * The app a line opens, "" when it opens none (the weather).
 * @param {string} kind
 * @returns {string}
 */
export const lineApp = (kind) => LINE_APPS[kind] ?? "";

/** @type {Readonly<Record<string, string>>} */
const LINE_WORDS = Object.freeze({ messages: "Messages", next: "Today", playing: "Music", weather: "Weather", battery: "Battery" });

/**
 * A line as the Words layout says it: the word, and the line as its caption.
 * @param {{ kind: string, label: string, text: string, detail: string }} line
 * @returns {{ word: string, caption: string, app: string }}
 */
export const lineWord = (line) => ({
  word: LINE_WORDS[line.kind] ?? line.label,
  caption: line.detail.length > 0 ? line.text + " · " + line.detail : line.text,
  app: lineApp(line.kind),
});
