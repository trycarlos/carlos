/** @file Finding people: who to offer for a new chat, and whom a search means. Pure. */

/** @typedef {{ id: string, name: string, number: string, picture: string }} Person */

const RECENT = 8;

/** @param {string} text @returns {string} without case or accents */
const plain = (text) => text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

/**
 * Whether a search means a person: each of its words starts a word of the name, or its digits are
 * in the number.
 * @param {{ name: string, number: string }} person
 * @param {string} query
 * @returns {boolean}
 */
export const means = (person, query) => {
  const asked = plain(query).split(/\s+/).filter((word) => word.length > 0);
  if (asked.length === 0) return true;
  const names = plain(person.name).split(/[^\p{L}\p{N}]+/u);
  if (asked.every((word) => names.some((name) => name.startsWith(word)))) return true;
  const digits = query.replace(/\D/g, "");
  return digits.length >= 3 && digits.length === query.replace(/[\s()+-]/g, "").length && person.number.includes(digits);
};

/**
 * Who to offer: those the person spoke with last, then everyone else saved, by name. A search looks
 * in both, and someone in both is offered once.
 * @param {readonly { id: string, name: string, group: boolean, picture: string }[]} chats the newest first
 * @param {readonly { id: string, name: string, number: string }[]} saved by name
 * @param {string} query
 * @returns {{ recent: Person[], others: Person[] }}
 */
export const offered = (chats, saved, query) => {
  const numbers = new Map(saved.map((one) => [one.id, one.number]));
  const spoken = chats.filter((one) => !one.group && one.name.length > 0).map((one) => ({ id: one.id, name: one.name, number: numbers.get(one.id) ?? "", picture: one.picture }));
  const pictures = new Map(spoken.map((one) => [one.id, one.picture]));
  const recent = query.trim().length > 0 ? spoken.filter((one) => means(one, query)) : spoken.slice(0, RECENT);
  const shown = new Set(recent.map((one) => one.id));
  const others = saved.filter((one) => !shown.has(one.id) && means(one, query)).map((one) => ({ id: one.id, name: one.name, number: one.number, picture: pictures.get(one.id) ?? "" }));
  return { recent, others };
};
