/** @file An engine in memory for the tests: what it holds is what it answers, and `tell` is an event. */
/** @import { Engine, EngineEvent, ToldChat, ToldContact, ToldMessage } from "../src/lib/engine.js" */

/** @param {Partial<ToldChat> & { id: string }} given @returns {ToldChat} */
export const aChat = (given) => ({ name: given.id, group: false, last: "", at: 1, unread: 0, pinned: false, muted: false, archived: false, ...given });

/** @param {string} chat @param {number} n @param {Partial<ToldMessage>} [given] @returns {ToldMessage} */
export const aMessage = (chat, n, given = {}) => ({ id: `${chat}-${n}`, chat, at: n, mine: false, author: "", kind: "text", text: `message ${n}`, state: "", ...given });

export const fakeEngine = () => {
  /** @type {Set<(event: EngineEvent) => void>} */
  const listeners = new Set();
  /** @type {() => void} */
  let start = () => {};
  const state = {
    chats: /** @type {ToldChat[]} */ ([]),
    contacts: /** @type {ToldContact[]} */ ([]),
    messages: /** @type {ToldMessage[]} */ ([]),
    sent: /** @type {{ chat: string, id: string, text: string }[]} */ ([]),
    seen: /** @type {string[]} */ ([]),
    pictures: /** @type {string[]} */ ([]),
    files: /** @type {string[]} */ ([]),
    people: /** @type {import("../src/lib/engine.js").ToldPerson[]} */ ([]),
    found: /** @type {string[]} */ ([]),
    fail: false,
    start: () => start(),
    /** @param {EngineEvent} event */
    tell: (event) => listeners.forEach((listener) => listener(event)),
  };
  /** @type {Engine} */
  const engine = {
    ready: new Promise((resolve) => { start = () => resolve(); }),
    listen: (tell) => {
      listeners.add(tell);
      return () => listeners.delete(tell);
    },
    chats: async () => state.chats,
    contacts: async (ids) => state.contacts.filter((one) => ids.includes(one.id)),
    preview: async (id) => `data:,${id}`,
    picture: async (chat) => {
      state.pictures.push(chat);
      return `data:,${chat}`;
    },
    find: async (person) => {
      state.found.push(person);
      return aChat({ id: `${person}@chat`, name: state.people.find((one) => one.id === person)?.name ?? "", at: 0 });
    },
    people: async () => state.people,
    file: async (id, part) => {
      state.files.push(`${id}:${part}`);
      if (state.fail) throw new Error("no connection");
      return { type: "audio/ogg", parts: 2, data: ["QUJD", "REVG"][part] ?? "" };
    },
    seen: async (chat) => { state.seen.push(chat); },
    messages: async (chat, { count, before }) => {
      const all = state.messages.filter((row) => row.chat === chat).sort((a, b) => a.at - b.at);
      const end = before === undefined ? all.length : all.findIndex((row) => row.id === before);
      return { messages: all.slice(Math.max(0, end - count), end), more: end > count };
    },
    newId: async (chat) => `${chat}-new-${state.sent.length + 1}`,
    send: async (chat, id, text) => {
      if (state.fail) throw new Error("no connection");
      state.sent.push({ chat, id, text });
      state.tell({ kind: "message", message: aMessage(chat, Date.now(), { id, mine: true, text, state: "sending" }) });
      return { ack: 1 };
    },
  };
  return { engine, state };
};
