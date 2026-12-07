/**
 * @file The Mustache home's pure parts: the greeting as the face writes it, the apps cut into
 * blocks, where a line leads, and colour contrast for the presets (carlOS's, shared).
 */

import { t } from "./words.js";

export { contrast } from "@carlos/ui/theme/colour.js";

/** How many apps a block holds: two columns of five. */
export const BLOCK = 10;

/** How many words a page of the Words layout holds. */
export const WORDS = 8;

/**
 * The greeting in the clock's place: the hour's, to the person's first name when there is one.
 * @param {Date} date
 * @param {string} name
 * @param {"en" | "pt"} [language]
 * @returns {string}
 */
export const greeting = (date, name, language = "en") => {
  const hour = date.getHours();
  const key = hour < 5 ? "greeting.evening" : hour < 12 ? "greeting.morning" : hour < 18 ? "greeting.afternoon" : "greeting.evening";
  const words = t(language, key);
  const first = name.trim().split(/\s+/)[0] ?? "";
  return first.length > 0 ? t(language, "greeting.to", { greeting: words, name: first }) : words;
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
const LINE_WORDS = Object.freeze({ messages: "word.messages", next: "word.next", playing: "word.playing", weather: "word.weather", battery: "word.battery" });

/**
 * A line as the Words layout says it: the word, and the line as its caption.
 * @param {{ kind: string, label: string, text: string, detail: string }} line
 * @param {"en" | "pt"} [language]
 * @returns {{ word: string, caption: string, app: string }}
 */
export const lineWord = (line, language = "en") => {
  const key = LINE_WORDS[line.kind];
  return {
    word: key === undefined ? line.label : t(language, key),
    caption: line.detail.length > 0 ? line.text + " · " + line.detail : line.text,
    app: lineApp(line.kind),
  };
};
