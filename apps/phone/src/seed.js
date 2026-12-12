/**
 * @file Demo rows for a tab opened on its own. The build seeds the generated worker's memory stores
 * with these, so `light serve` shows recents, people and the keypad's matches. Inside carlOS the
 * shell serves the real `call`, `person` and `record` rows instead, and this file is not used.
 */

/** The stand-in the app installs in a tab opened on its own; carlOS never sets it. */
const dev = typeof globalThis !== "undefined" ? Reflect.get(globalThis, "__dev") : undefined;

/** Whether this run uses the demo rows. */
const demo = dev !== undefined && dev !== null;

const now = Date.now();
const minute = 60 * 1000;
const hour = 60 * minute;
const day = 24 * hour;

/** @param {number} offset */
const at = (offset) => now - offset;

/** @param {string} id @param {string} name @param {string} sortName @param {boolean} favorite */
const person = (id, name, sortName, favorite) => ({ id, name, sortName, favorite, picture: "", birthday: "", notes: "", me: false, createdAt: at(day * 30), updatedAt: at(day * 30) });

/** @param {string} id @param {string} person @param {string} name @param {string} value @param {string} label */
const record = (id, person, name, value, label) => ({
  id,
  source: "phone",
  sourceId: id,
  person,
  name,
  handles: [{ kind: "tel", value, label }],
  emails: [],
  picture: "",
  birthday: "",
  notes: "",
  etag: "",
  updatedAt: at(day * 30),
});

/** @param {string} id @param {Partial<import("./lib/phone.js").CallEntry>} patch */
const call = (id, patch) => ({
  id,
  provider: "modem",
  handle: "tel:",
  person: "",
  number: "",
  name: "",
  direction: "out",
  missed: false,
  at: now,
  seconds: 0,
  ...patch,
});

const people = [
  person("person-ana", "Ana Souza", "ana souza", true),
  person("person-mae", "Mãe", "mae", true),
  person("person-bruno", "Bruno Lima", "bruno lima", false),
  person("person-camila", "Camila Rocha", "camila rocha", false),
  person("person-dentist", "Dentist", "dentist", false),
  person("person-elena", "Elena Martins", "elena martins", false),
];

const records = [
  record("record-ana", "person-ana", "Ana Souza", "+552155500142", "mobile"),
  record("record-mae", "person-mae", "Mãe", "+552155500101", "home"),
  record("record-bruno", "person-bruno", "Bruno Lima", "+552155500200", "mobile"),
  record("record-camila", "person-camila", "Camila Rocha", "+552155500300", "mobile"),
  record("record-dentist", "person-dentist", "Dentist", "+552155500400", "work"),
  record("record-elena", "person-elena", "Elena Martins", "+552155500500", "mobile"),
];

const calls = [
  call("call-ana-1", { handle: "tel:+552155500142", person: "person-ana", number: "+55 21 5550-0142", name: "Ana Souza", direction: "out", at: at(minute * 12) }),
  call("call-ana-2", { handle: "tel:+552155500142", person: "person-ana", number: "+55 21 5550-0142", name: "Ana Souza", direction: "out", at: at(minute * 22), seconds: 84 }),
  call("call-ana-3", { handle: "tel:+552155500142", person: "person-ana", number: "+55 21 5550-0142", name: "Ana Souza", direction: "out", at: at(minute * 32), seconds: 21 }),
  call("call-unknown-1", { handle: "tel:+552155500164", number: "+55 21 5550-0164", direction: "in", missed: true, at: at(hour * 2 + minute * 30) }),
  call("call-unknown-2", { handle: "tel:+552155500164", number: "+55 21 5550-0164", direction: "in", missed: true, at: at(hour * 2 + minute * 44) }),
  call("call-unknown-3", { handle: "tel:+552155500164", number: "+55 21 5550-0164", direction: "in", missed: true, at: at(hour * 2 + minute * 51) }),
  call("call-mae-1", { provider: "whatsapp", handle: "tel:+552155500101", person: "person-mae", number: "+55 21 5550-0101", name: "Mãe", direction: "out", at: at(hour * 5), seconds: 372 }),
  call("call-dentist-1", { handle: "tel:+552155500400", person: "person-dentist", number: "+55 21 5550-0400", name: "Dentist", direction: "in", at: at(day + hour * 6), seconds: 47 }),
  call("call-bruno-1", { handle: "tel:+552155500200", person: "person-bruno", number: "+55 21 5550-0200", name: "Bruno Lima", direction: "out", at: at(day + hour * 9), seconds: 133 }),
  call("call-camila-1", { handle: "tel:+552155500300", person: "person-camila", number: "+55 21 5550-0300", name: "Camila Rocha", direction: "in", missed: true, at: at(day + hour * 14) }),
  call("call-elena-1", { handle: "tel:+552155500500", person: "person-elena", number: "+55 21 5550-0500", name: "Elena Martins", direction: "in", at: at(day * 2 + hour * 4), seconds: 58 }),
];

/** @type {Readonly<Record<string, readonly Record<string, unknown>[]>>} */
const seed = { call: calls, person: people, record: records };

/** @type {Readonly<Record<string, readonly Record<string, unknown>[]>>} */
const demoSeed = demo ? seed : {};

export default demoSeed;
