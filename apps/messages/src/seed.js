/**
 * @file Demo rows for a tab opened on its own and for the tests: `installDevCarlos` has put the
 * stand-in on the page (`window.__dev`), so the app keeps its rows in the worker's memory stores and
 * shows something at `light serve`. Inside carlOS the stand-in is not installed, so the group is
 * empty and the shell's own rows are read instead.
 */

const dev = typeof globalThis !== "undefined" ? Reflect.get(globalThis, "__dev") : undefined;

/** Whether this run uses the demo rows. */
export const demo = dev !== undefined && dev !== null;

/** @param {number} at @param {string} id @param {string} number @param {string} text @param {boolean} mine @param {string} state @returns {Record<string, unknown>} */
const message = (at, id, number, text, mine, state) => ({ id, number, text, at, mine, state, read: true, provider: number.startsWith("app:") ? "app:whatsapp" : "sms" });

/** @type {Record<string, unknown>[]} */
const messages = [
  message(1000, "m1", "+5511999990001", "Oi! Chegou o livro?", false, "received"),
  message(2000, "m2", "+5511999990001", "Chegou sim, comecei ontem.", true, "sent"),
  message(3000, "m3", "+5511999990001", "Que bom. Depois me conta o que achou.", false, "received"),
  message(4000, "m4", "+5511999990001", "Combinado!", true, "sent"),
  message(5000, "m5", "app:whatsapp:tel:+5511999990002", "Você vem na sexta?", false, "received"),
  message(6000, "m6", "app:whatsapp:tel:+5511999990002", "Vou sim, levo o bolo.", true, "sent"),
  message(7000, "m7", "+5511999990003", "Bom dia! A reunião é às nove.", false, "received"),
  message(8000, "m8", "+5511999990003", "Até lá.", true, "failed"),
];

const now = Date.now();
const demoMessages = messages.map((row, at) => ({ ...row, at: now - (60 - at) * 60000 }));

/** @type {Record<string, unknown>[]} */
const conversations = [
  {
    id: "+5511999990001",
    number: "+5511999990001",
    name: "Ana Souza",
    last: "Combinado!",
    at: Date.now() - 4 * 60000,
    unread: 2,
    provider: "sms",
    handle: "tel:+5511999990001",
    person: "p1",
    draft: "",
  },
  {
    id: "app:whatsapp:tel:+5511999990002",
    number: "app:whatsapp:tel:+5511999990002",
    name: "João Lima",
    last: "Vou sim, levo o bolo.",
    at: Date.now() - 42 * 60000,
    unread: 0,
    provider: "app:whatsapp",
    handle: "tel:+5511999990002",
    person: "p2",
    draft: "Levo também os copos",
  },
  {
    id: "+5511999990003",
    number: "+5511999990003",
    name: "",
    last: "Até lá.",
    at: Date.now() - 26 * 3600000,
    unread: 0,
    provider: "sms",
    handle: "tel:+5511999990003",
    person: "",
    draft: "",
  },
];

const personRows = [
  { id: "p1", name: "Ana Souza", me: false },
  { id: "p2", name: "João Lima", me: false },
];

const recordRows = [
  { id: "r1", person: "p1", name: "Ana Souza", handles: [{ kind: "tel", value: "tel:+5511999990001" }] },
  { id: "r2", person: "p2", name: "João Lima", handles: [{ kind: "tel", value: "tel:+5511999990002" }] },
];

/** @type {Readonly<Record<string, readonly Record<string, unknown>[]>>} */
const seed = demo
  ? {
      conversation: conversations,
      message: demoMessages,
      person: personRows,
      record: recordRows,
    }
  : {};

export default seed;
