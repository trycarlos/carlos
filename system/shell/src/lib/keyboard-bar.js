/**
 * @file What the keyboard's bar shows above the keys (ARCHITECTURE.md, "The keyboard"): the extra
 * keys, the tools, the saved logins or the words offered, and which tools there are. Pure.
 */

/** @typedef {"extra" | "tools" | "logins" | "words"} Bar */
/** @typedef {"translate" | "carlos" | "paste" | "emoji" | "keys"} Tool */
/** @typedef {{ id: Tool, icon: string, on: boolean }} ToolPart */

/** Each tool's icon. @type {Record<Tool, string>} */
export const TOOL_ICONS = { translate: "os-translate", carlos: "os-nav-mustache", paste: "os-paste", emoji: "os-emoji", keys: "os-keys" };

/**
 * What the bar shows: the extra keys when they are on; else the tools when the person asked for
 * them; else the logins a login field offers; else the words, and the tools when no word is offered.
 * @param {{ extra: boolean, picked: boolean, logins: boolean, words: boolean }} state
 * @returns {Bar}
 */
export const barOf = ({ extra, picked, logins, words }) => {
  if (extra) return "extra";
  if (picked) return "tools";
  if (logins) return "logins";
  return words ? "words" : "tools";
};

/**
 * The tools, in the order they are drawn: translation and Carlos only where a model can be asked
 * (`assist`), then Paste, emoji and the extra keys. Translation is lit while it is on.
 * @param {{ assist: boolean, translating: boolean }} state
 * @returns {ToolPart[]}
 */
export const toolsFor = ({ assist, translating }) => {
  /** @type {Tool[]} */
  const ids = assist ? ["translate", "carlos", "paste", "emoji", "keys"] : ["paste", "emoji", "keys"];
  return ids.map((id) => ({ id, icon: TOOL_ICONS[id], on: id === "translate" && translating }));
};
