/** @file The demo's engine: invented people and messages, answered from memory. Nothing leaves the page. */
/** @import { Engine, EngineEvent, ToldChat, ToldMessage } from "./engine.js" */

const MINUTE = 60_000;

/** @returns {Engine} */
export const demoEngine = () => {
  const now = Date.now();
  /** @type {Set<(event: EngineEvent) => void>} */
  const listeners = new Set();
  /** @param {EngineEvent} event */
  const tell = (event) => listeners.forEach((listener) => listener(event));
  let made = 0;
  /** @param {string} chat @param {number} ago minutes @param {string} text @param {Partial<ToldMessage>} [given] @returns {ToldMessage} */
  const said = (chat, ago, text, given = {}) => ({ id: `${chat}-${made += 1}`, chat, at: now - ago * MINUTE, mine: false, author: chat, kind: "text", text, state: "", ...given });
  /** @param {string} chat @param {number} ago @param {string} text @param {string} [state] */
  const wrote = (chat, ago, text, state = "read") => said(chat, ago, text, { mine: true, author: "", state });

  const messages = [
    ...Array.from({ length: 140 }, (_, i) => i % 3 === 0 ? wrote("ana", 5000 - i * 9, `Earlier reply ${i + 1}`) : said("ana", 5000 - i * 9, `Earlier message ${i + 1}`)),
    said("ana", 64, "Oi! Are we still on for coffee today?"),
    said("ana", 63, "I can be there a little early."),
    wrote("ana", 60, "Yes, 4 at the usual place?"),
    said("ana", 57, "Perfect. Bring the book you mentioned, the one about the lighthouse keeper who writes letters to the ships."),
    wrote("ana", 12, "Already in my bag", "delivered"),
    said("trip", 300, "I booked the house for Friday", { author: "bruno" }),
    said("trip", 299, "It has a barbecue", { author: "bruno", reactions: { ana: "🔥", you: "👍" } }),
    said("trip", 280, "I'll bring the limes", { author: "camila" }),
    said("trip", 279, "", { author: "camila", kind: "image" }),
    wrote("trip", 270, "I have the music"),
    said("trip", 31, "Who is driving?", { author: "bruno" }),
    said("dentist", 2900, "Reminder: cleaning on Thursday at 16:00"),
  ];
  /** @param {string} id @param {string} name @param {Partial<ToldChat>} [given] @returns {ToldChat} */
  const talk = (id, name, given = {}) => {
    const last = messages.findLast((row) => row.chat === id);
    return { id, name, group: false, last: last?.text ?? "", lastKind: last?.kind ?? "", at: last?.at ?? 0, unread: 0, pinned: false, muted: false, archived: false, ...given };
  };

  return {
    ready: new Promise((resolve) => setTimeout(resolve, 600)),
    listen: (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    chats: async () => [talk("ana", "Ana Souza", { pinned: true }), talk("trip", "Beach trip", { group: true, unread: 3 }), talk("dentist", "Dentist", { muted: true })],
    contacts: async (ids) => [{ id: "ana", name: "Ana Souza" }, { id: "bruno", name: "Bruno" }, { id: "camila", name: "Camila" }].filter((one) => ids.includes(one.id)),
    messages: async (chat, { count, before }) => {
      const all = messages.filter((row) => row.chat === chat);
      const end = before === undefined ? all.length : all.findIndex((row) => row.id === before);
      return { messages: all.slice(Math.max(0, end - count), end), more: end > count };
    },
    preview: async () => "",
    seen: async () => {},
    newId: async (chat) => `${chat}-${made += 1}`,
    send: async (chat, id, text) => {
      messages.push({ ...wrote(chat, 0, text, "sent"), id, at: Date.now() });
      setTimeout(() => tell({ kind: "ack", ids: [id], ack: 3 }), 900);
      return { ack: 1 };
    },
  };
};
