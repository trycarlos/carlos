/** @file The demo's engine: invented people and messages, answered from memory. Nothing leaves the page. */
/** @import { Engine, EngineEvent, ToldChat, ToldMessage } from "./engine.js" */

const MINUTE = 60_000;
const BEACH = "<svg xmlns='http://www.w3.org/2000/svg' width='800' height='800' viewBox='0 0 8 8'><path fill='#7fb7d6' d='M0 0h8v5H0z'/><path fill='#e6cf9a' d='M0 5h8v3H0z'/><circle cx='6' cy='2' r='1' fill='#fff'/></svg>";
const PEOPLE = [["ana", "Ana Souza"], ["bruno", "Bruno Reis"], ["camila", "Camila Prado"], ["dentist", "Dentist"], ["elisa", "Élisa Moreau"], ["joao", "João Dias"]].map(([id = "", name = ""], i) => ({ id, name, short: name.split(" ")[0] ?? "", number: `55000000000${i}` }));

/** A soft tone as the bytes of a WAV. @param {number} seconds */
const tone = (seconds) => {
  const rate = 8000;
  const size = seconds * rate;
  const four = (/** @type {number} */ n) => String.fromCharCode(n & 255, (n >> 8) & 255, (n >> 16) & 255, (n >> 24) & 255);
  const two = (/** @type {number} */ n) => String.fromCharCode(n & 255, (n >> 8) & 255);
  const samples = Array.from({ length: size }, (_, i) => String.fromCharCode(128 + Math.round(12 * Math.sin((i * 2 * Math.PI * 330) / rate))));
  return `RIFF${four(36 + size)}WAVEfmt ${four(16)}${two(1)}${two(1)}${four(rate)}${four(rate)}${two(1)}${two(8)}data${four(size)}${samples.join("")}`;
};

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
    said("trip", 200, "", { author: "camila", kind: "voice", seconds: 2, levels: [5, 20, 44, 60, 71, 50, 30, 42, 66, 79, 40, 18, 8] }),
    said("trip", 31, "Who is driving?", { author: "bruno" }),
    said("dentist", 2900, "Reminder: cleaning on Thursday at 16:00"),
  ];
  /** @param {string} id @param {string} name @param {Partial<ToldChat>} [given] @returns {ToldChat} */
  const talk = (id, name, given = {}) => {
    const last = messages.findLast((row) => row.chat === id);
    return { id, name, group: false, last: last?.text ?? "", lastKind: last?.kind ?? "", lastAuthor: last?.author ?? "", lastMine: last?.mine ?? false, at: last?.at ?? 0, unread: 0, pinned: false, muted: false, archived: false, ...given };
  };

  return {
    ready: new Promise((resolve) => setTimeout(resolve, 600)),
    listen: (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    chats: async () => [talk("ana", "Ana Souza", { pinned: true }), talk("trip", "Beach trip", { group: true, unread: 3 }), talk("dentist", "Dentist", { muted: true })],
    contacts: async (ids) => PEOPLE.filter((one) => ids.includes(one.id)).map(({ id, name, short }) => ({ id, name, short })),
    messages: async (chat, { count, before }) => {
      const all = messages.filter((row) => row.chat === chat);
      const end = before === undefined ? all.length : all.findIndex((row) => row.id === before);
      return { messages: all.slice(Math.max(0, end - count), end), more: end > count };
    },
    find: async (person) => talk(person, PEOPLE.find((one) => one.id === person)?.name ?? "", { at: 0 }),
    people: async () => PEOPLE,
    preview: async () => `data:image/svg+xml;base64,${btoa(BEACH)}`,
    picture: async (chat) => chat === "trip" ? `data:image/svg+xml;base64,${btoa(BEACH)}` : "",
    file: async (id) => messages.find((row) => row.id === id)?.kind === "image" ? { type: "image/svg+xml", parts: 1, data: btoa(BEACH) } : { type: "audio/wav", parts: 1, data: btoa(tone(2)) },
    seen: async () => {},
    newId: async (chat) => `${chat}-${made += 1}`,
    send: async (chat, id, text) => {
      messages.push({ ...wrote(chat, 0, text, "sent"), id, at: Date.now() });
      setTimeout(() => tell({ kind: "ack", ids: [id], ack: 3 }), 900);
      return { ack: 1 };
    },
  };
};
