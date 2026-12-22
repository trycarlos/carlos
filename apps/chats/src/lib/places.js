/** @file The app's addresses, and which chat one means. Pure. */

/** @param {string} chat @returns {string} */
export const chatPath = (chat) => `/chat/${encodeURIComponent(chat)}`;

/** @param {string} chat @param {string} message @returns {string} */
export const photoPath = (chat, message) => `${chatPath(chat)}/photo/${encodeURIComponent(message)}`;

/**
 * The chat an address names: by its own id, or by the id of a message in it (a notification about a
 * reaction gives that one: `false_<chat>_<message>`).
 * @param {string} param as it is in the address
 * @returns {string}
 */
export const chatIn = (param) => {
  const id = decodeURIComponent(param);
  return /^(?:true|false)_([^_]+@[^_]+)_/.exec(id)?.[1] ?? id;
};
