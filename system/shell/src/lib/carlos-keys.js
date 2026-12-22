/**
 * @file The phone's side of the pairing keys, kept in a small IndexedDB of its own: its static
 * X25519 key pair, made once with the private key unextractable, and the record of the computer it
 * was paired with; the paired computer's last good tasks, links and cover answers sit in a store
 * of the same database, apart from the keys. The keys are the page's, never the backend's;
 * `@carlos/pair` uses the WebCrypto key objects as they are, and IndexedDB stores them as they
 * are. Node tests pass their own storage, since a phone's page has IndexedDB and a test does not.
 */
import { generateKeyPair } from "@carlos/pair";

/** @import { KeyPair } from "@carlos/pair" */
/** @import { HostProject, HostRequest, HostRow, HostSessionLimit, HostSessionSummary, HostTask } from "@carlos/ai" */
/** @import { HostLink } from "./links.js" */

/** @typedef {{ home: string, internet: string, lastHomeMs: number, lastInternetMs: number }} PairingEndpoints */
/** @typedef {{ id: string, url: string, hostKey: string, hostName: string, phoneId: string, pairedAt: string, endpoints?: PairingEndpoints }} PairingRecord */
/** @typedef {{ projects: HostProject[], tasks: HostTask[], syncedAt: number }} ComputerTasksCache */
/** @typedef {{ links: HostLink[], syncedAt: number }} ComputerLinksCache */
/** @typedef {Record<string, Blob>} ComputerCoversCache */
/** @typedef {{ pairingId: string, sessions: HostSessionSummary[], requests: HostRequest[], limits: HostSessionLimit[], lastSeenMs: number, syncedAt: number }} ComputerSessionsCache */
/** @typedef {{ revision: number, seq: number, rows: HostRow[], hasMore: boolean, lastRowId: string, syncedAt: number }} ComputerRowsWindow */
/** @typedef {Record<string, ComputerRowsWindow>} ComputerRowsCache */
/** @typedef {Record<string, ComputerSessionsCache>} ComputerSessionsMap */
/** @typedef {Record<string, ComputerRowsCache>} ComputerRowsMap */

/**
 * A store of the two records, `phoneKey` and `pairing`; the page's is IndexedDB, a test's is memory.
 * @typedef {{
 *   get: (name: string) => Promise<unknown>,
 *   set: (name: string, value: unknown) => Promise<void>,
 *   remove: (name: string) => Promise<void>,
 * }} KeyStorage
 */

const DATABASE = "carlos-ai";
const STORE = "keys";
const TASKS_STORE = "tasks";
const VERSION = 2;

/** The open database, once. @type {Promise<IDBDatabase> | null} */
let opening = null;

/** @returns {Promise<IDBDatabase>} */
const database = () => {
  if (opening !== null) return opening;
  opening = new Promise((resolve, reject) => {
    const request = globalThis.indexedDB.open(DATABASE, VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE);
      if (!db.objectStoreNames.contains(TASKS_STORE)) db.createObjectStore(TASKS_STORE);
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error("The phone's keys could not be opened."));
  });
  return opening;
};

/**
 * @template T
 * @param {IDBRequest<T>} request
 * @returns {Promise<T>}
 */
const result = (request) =>
  new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error("The phone's keys could not be read."));
  });

/**
 * The page's storage in one object store of the `carlos-ai` database.
 * @param {string} store
 * @returns {KeyStorage}
 */
const indexedStorage = (store) => ({
  async get(name) {
    const db = await database();
    const transaction = db.transaction(store, "readonly");
    return result(transaction.objectStore(store).get(name));
  },
  async set(name, value) {
    const db = await database();
    const transaction = db.transaction(store, "readwrite");
    await result(transaction.objectStore(store).put(value, name));
  },
  async remove(name) {
    const db = await database();
    const transaction = db.transaction(store, "readwrite");
    await result(transaction.objectStore(store).delete(name));
  },
});

/** The page's key storage, made once. @type {KeyStorage | null} */
let fallback = null;

/** @returns {KeyStorage} */
const defaultStorage = () => {
  if (fallback === null) fallback = indexedStorage(STORE);
  return fallback;
};

/** The page's tasks cache storage, made once. @type {KeyStorage | null} */
let taskFallback = null;

/** @returns {KeyStorage} */
const defaultTaskStorage = () => {
  if (taskFallback === null) taskFallback = indexedStorage(TASKS_STORE);
  return taskFallback;
};

/** The key pair is made once per storage, even when two callers ask together. @type {WeakMap<KeyStorage, Promise<KeyPair>>} */
const making = new WeakMap();

/** Whether a stored value already is a key pair. @param {unknown} value */
const isKeyPair = (value) =>
  typeof value === "object" && value !== null && "publicKey" in value && "privateKey" in value;

/** Whether a stored value is a pairing record. @param {unknown} value */
const isPairing = (value) =>
  typeof value === "object" &&
  value !== null &&
  typeof Reflect.get(value, "url") === "string" &&
  typeof Reflect.get(value, "hostKey") === "string";

/** The most rows kept in a cached transcript for one session. */
export const MAX_CACHED_ROWS = 200;
/** The most sessions whose transcript rows are kept for one computer. */
export const MAX_CACHED_SESSIONS = 8;

/** A deterministic, non-reversible id for a pairing, from its host key and name. @param {string} text @returns {string} */
const hashId = (text) => {
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < text.length; i += 1) {
    const code = text.charCodeAt(i);
    h1 = Math.imul(h1 ^ code, 0x01000193) >>> 0;
    h2 = Math.imul(h2 ^ code, 0x85ebca6b) >>> 0;
  }
  return "c" + h1.toString(16).padStart(8, "0") + h2.toString(16).padStart(8, "0");
};

/**
 * The stable id a pairing record is known by to apps and the shell's caches, derived from its
 * host key and host name; never the address or the key itself.
 * @param {{ id?: string, hostKey: string, hostName?: string }} record
 * @returns {Promise<string>}
 */
export const pairingIdOf = async (record) => {
  if (typeof record.id === "string" && record.id.length > 0) return record.id;
  const text = record.hostKey + "\n" + (record.hostName ?? "");
  try {
    const subtle = globalThis.crypto?.subtle;
    if (subtle !== undefined) {
      const bytes = new Uint8Array(await subtle.digest("SHA-256", new TextEncoder().encode(text)));
      return "c" + Array.from(bytes.slice(0, 12), (byte) => byte.toString(16).padStart(2, "0")).join("");
    }
  } catch {}
  return hashId(text);
};

/** @param {unknown} value @param {string} home @returns {import("./carlos-keys.js").PairingEndpoints} */
export const normalizeEndpoints = (value, home) => {
  const record = typeof value === "object" && value !== null && !Array.isArray(value)
    ? /** @type {Record<string, unknown>} */ (value)
    : {};
  const number = (/** @type {unknown} */ entry) =>
    typeof entry === "number" && Number.isFinite(entry) && entry >= 0 ? entry : 0;
  return {
    home: typeof record["home"] === "string" && record["home"].length > 0 ? record["home"] : home,
    internet: typeof record["internet"] === "string" ? record["internet"] : "",
    lastHomeMs: number(record["lastHomeMs"]),
    lastInternetMs: number(record["lastInternetMs"]),
  };
};

/** @param {unknown} value @returns {Promise<PairingRecord | null>} */
const normalizePairing = async (value) => {
  if (!isPairing(value)) return null;
  const record = /** @type {Record<string, unknown>} */ (value);
  const id = typeof record["id"] === "string" && record["id"].length > 0
    ? record["id"]
    : await pairingIdOf({
        hostKey: String(record["hostKey"]),
        hostName: typeof record["hostName"] === "string" ? record["hostName"] : "",
      });
  const url = String(record["url"]);
  return {
    id,
    url,
    hostKey: String(record["hostKey"]),
    hostName: typeof record["hostName"] === "string" ? record["hostName"] : "",
    phoneId: typeof record["phoneId"] === "string" ? record["phoneId"] : "",
    pairedAt: typeof record["pairedAt"] === "string" ? record["pairedAt"] : "",
    endpoints: normalizeEndpoints(record["endpoints"], url),
  };
};

/** @type {WeakMap<KeyStorage, Promise<PairingRecord[]>>} */
const readingPairings = new WeakMap();

/**
 * The stored list of pairings, migrating the old single `pairing` record once.
 * @param {KeyStorage} storage
 * @returns {Promise<PairingRecord[]>}
 */
const readPairings = (storage) => {
  const known = readingPairings.get(storage);
  if (known !== undefined) return known;
  const read = (async () => {
    const stored = await storage.get("pairings");
    if (Array.isArray(stored)) {
      const list = [];
      for (const entry of stored) {
        const record = await normalizePairing(entry);
        if (record !== null) list.push(record);
      }
      return list;
    }
    const old = await storage.get("pairing");
    const record = await normalizePairing(old);
    if (record === null) return [];
    await storage.set("pairings", [record]);
    await storage.remove("pairing");
    return [record];
  })();
  readingPairings.set(storage, read);
  read.catch(() => readingPairings.delete(storage));
  return read;
};

/** @param {KeyStorage} storage @param {PairingRecord[]} list @returns {Promise<void>} */
const writePairings = async (storage, list) => {
  readingPairings.set(storage, Promise.resolve(list));
  await storage.set("pairings", list);
};

/**
 * The phone's static X25519 key pair, made once and kept; the private key cannot be exported.
 * @param {KeyStorage} [storage]
 * @returns {Promise<KeyPair>}
 */
export const phoneKey = (storage = defaultStorage()) => {
  const known = making.get(storage);
  if (known !== undefined) return known;
  const made = (async () => {
    const stored = await storage.get("phoneKey");
    if (isKeyPair(stored)) return /** @type {KeyPair} */ (stored);
    const pair = await generateKeyPair(false);
    await storage.set("phoneKey", pair);
    return pair;
  })();
  making.set(storage, made);
  made.catch(() => making.delete(storage));
  return made;
};

/**
 * The list of paired computers the phone keeps, oldest first; an old single `pairing` record is
 * migrated into it on first read.
 * @param {KeyStorage} [storage]
 * @returns {Promise<PairingRecord[]>}
 */
export const pairedComputers = async (storage = defaultStorage()) => {
  const list = await readPairings(storage);
  return list.map((record) => ({ ...record }));
};

/**
 * The computer this phone was paired with first, or null until one is. Existing Tasks and Links
 * use it until they gain a computer picker.
 * @param {KeyStorage} [storage]
 * @returns {Promise<PairingRecord | null>}
 */
export const pairedComputer = async (storage = defaultStorage()) => {
  const [first] = await readPairings(storage);
  return first === undefined ? null : { ...first };
};

/**
 * Add or replace one pairing record, keeping every other computer's records, and clear only that
 * computer's cached sessions. Other computers' caches stay.
 * @param {Partial<PairingRecord> & { url: string, hostKey: string, hostName: string, phoneId: string, pairedAt: string, id?: string }} record
 * @param {KeyStorage} [storage]
 * @param {KeyStorage} [cacheStorage]
 * @returns {Promise<PairingRecord>}
 */
export const savePairingRecord = async (record, storage = defaultStorage(), cacheStorage) => {
  const cache = cacheStorage ?? storage ?? defaultTaskStorage();
  const normalized = await normalizePairing(record);
  if (normalized === null) throw new Error("The pairing record has no address or host key.");
  const list = await readPairings(storage);
  const at = list.findIndex((entry) => entry.id === normalized.id);
  const next = at >= 0 ? list.map((entry, index) => (index === at ? normalized : entry)) : [...list, normalized];
  await writePairings(storage, next);
  await forgetComputerSessions(normalized.id, cache);
  return { ...normalized };
};

/**
 * Merge learned route fields into one stored pairing record without touching its caches.
 * @param {string} id
 * @param {Partial<import("./carlos-keys.js").PairingEndpoints>} patch
 * @param {KeyStorage} [storage]
 * @returns {Promise<PairingRecord | null>}
 */
export const updatePairingEndpoints = async (id, patch, storage = defaultStorage()) => {
  const list = await readPairings(storage);
  const at = list.findIndex((entry) => entry.id === id);
  if (at < 0) return null;
  const current = list[at];
  if (current === undefined) return null;
  const endpoints = normalizeEndpoints({ ...current.endpoints, ...patch }, current.url);
  const updated = { ...current, endpoints };
  const next = list.map((entry, index) => (index === at ? updated : entry));
  await writePairings(storage, next);
  return { ...updated };
};

/**
 * Keep a pairing the host accepted: adds or replaces the matching computer, clears only that
 * computer's cached sessions and answers the stored record. Tasks and Links caches are cleared
 * only when the active (first) pairing changed, so pairing another computer leaves them alone.
 * @param {Partial<PairingRecord> & { url: string, hostKey: string, hostName: string, phoneId: string, pairedAt: string, id?: string }} record
 * @param {KeyStorage} [storage]
 * @param {KeyStorage} [cacheStorage]
 * @returns {Promise<PairingRecord>}
 */
export const savePairing = async (record, storage, cacheStorage) => {
  const cache = cacheStorage ?? storage ?? defaultTaskStorage();
  const before = await pairedComputer(storage);
  const saved = await savePairingRecord(record, storage ?? defaultStorage(), cache);
  const activeChanged =
    before === null ||
    before.id !== saved.id ||
    before.url !== saved.url ||
    before.hostKey !== saved.hostKey ||
    before.phoneId !== saved.phoneId;
  if (activeChanged) {
    await forgetComputerTasks(cache);
    await forgetComputerLinks(cache);
    await forgetComputerCovers(cache);
  }
  return saved;
};

/**
 * Forget one paired computer and its cached sessions and rows; if it was the active pairing, or
 * no computer remains, the single-computer Tasks and Links caches go too. The phone's own key
 * stays, for the next pairing.
 * @param {string} id
 * @param {KeyStorage} [storage]
 * @param {KeyStorage} [cacheStorage]
 * @returns {Promise<void>}
 */
export const forgetPairingRecord = async (id, storage = defaultStorage(), cacheStorage) => {
  const cache = cacheStorage ?? storage ?? defaultTaskStorage();
  const list = await readPairings(storage);
  const active = list[0];
  const next = list.filter((entry) => entry.id !== id);
  if (next.length !== list.length) await writePairings(storage, next);
  await forgetComputerSessions(id, cache);
  if (active?.id === id || next.length === 0) {
    await forgetComputerTasks(cache);
    await forgetComputerLinks(cache);
    await forgetComputerCovers(cache);
  }
};

/**
 * Forget every paired computer and their caches; the phone's own key stays, for the next pairing.
 * @param {KeyStorage} [storage]
 * @param {KeyStorage} [cacheStorage]
 * @returns {Promise<void>}
 */
export const forgetPairing = async (storage, cacheStorage) => {
  const cache = cacheStorage ?? storage ?? defaultTaskStorage();
  const list = await readPairings(storage ?? defaultStorage());
  await writePairings(storage ?? defaultStorage(), []);
  await (storage ?? defaultStorage()).remove("pairing");
  for (const record of list) await forgetComputerSessions(record.id, cache);
  await forgetComputerTasks(cache);
  await forgetComputerLinks(cache);
  await forgetComputerCovers(cache);
};

/**
 * Drop the paired computer's cached tasks.
 * @param {KeyStorage} [storage]
 * @returns {Promise<void>}
 */
export const forgetComputerTasks = (storage = defaultTaskStorage()) => storage.remove("computerTasks");

/**
 * Drop the paired computer's cached links.
 * @param {KeyStorage} [storage]
 * @returns {Promise<void>}
 */
export const forgetComputerLinks = (storage = defaultTaskStorage()) => storage.remove("computerLinks");

/**
 * Drop the paired computer's cached link covers.
 * @param {KeyStorage} [storage]
 * @returns {Promise<void>}
 */
export const forgetComputerCovers = (storage = defaultTaskStorage()) => storage.remove("computerCovers");

/**
 * The last good answer from the paired computer's tasks, or null until one is kept.
 * @param {KeyStorage} [storage]
 * @returns {Promise<ComputerTasksCache | null>}
 */
export const cachedComputerTasks = async (storage = defaultTaskStorage()) => {
  const stored = await storage.get("computerTasks");
  if (typeof stored !== "object" || stored === null) return null;
  const projects = Reflect.get(stored, "projects");
  const tasks = Reflect.get(stored, "tasks");
  const syncedAt = Reflect.get(stored, "syncedAt");
  if (!Array.isArray(projects) || !Array.isArray(tasks) || typeof syncedAt !== "number" || !Number.isFinite(syncedAt)) return null;
  return /** @type {ComputerTasksCache} */ (stored);
};

/**
 * Keep the last good answer from the paired computer's tasks and when it came.
 * @param {ComputerTasksCache} value
 * @param {KeyStorage} [storage]
 * @returns {Promise<void>}
 */
export const saveComputerTasks = (value, storage = defaultTaskStorage()) => storage.set("computerTasks", value);

/**
 * The last good answer from the paired computer's links, or null until one is kept.
 * @param {KeyStorage} [storage]
 * @returns {Promise<ComputerLinksCache | null>}
 */
export const cachedComputerLinks = async (storage = defaultTaskStorage()) => {
  const stored = await storage.get("computerLinks");
  if (typeof stored !== "object" || stored === null) return null;
  const links = Reflect.get(stored, "links");
  const syncedAt = Reflect.get(stored, "syncedAt");
  if (!Array.isArray(links) || typeof syncedAt !== "number" || !Number.isFinite(syncedAt)) return null;
  return /** @type {ComputerLinksCache} */ (stored);
};

/**
 * Keep the last good answer from the paired computer's links and when it came.
 * @param {ComputerLinksCache} value
 * @param {KeyStorage} [storage]
 * @returns {Promise<void>}
 */
export const saveComputerLinks = (value, storage = defaultTaskStorage()) => storage.set("computerLinks", value);

/**
 * The paired computer's cached link covers, by link id, or null until one is kept.
 * @param {KeyStorage} [storage]
 * @returns {Promise<ComputerCoversCache | null>}
 */
export const cachedComputerCovers = async (storage = defaultTaskStorage()) => {
  const stored = await storage.get("computerCovers");
  if (typeof stored !== "object" || stored === null || Array.isArray(stored)) return null;
  return /** @type {ComputerCoversCache} */ (stored);
};

/**
 * Keep the paired computer's cached link covers.
 * @param {ComputerCoversCache} value
 * @param {KeyStorage} [storage]
 * @returns {Promise<void>}
 */
export const saveComputerCovers = (value, storage = defaultTaskStorage()) => storage.set("computerCovers", value);

/** Whether a value looks like a sessions cache entry. @param {unknown} value */
const isSessionsCache = (value) => {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return false;
  const record = /** @type {Record<string, unknown>} */ (value);
  return (
    typeof record["pairingId"] === "string" &&
    Array.isArray(record["sessions"]) &&
    Array.isArray(record["requests"]) &&
    typeof record["lastSeenMs"] === "number" &&
    Number.isFinite(record["lastSeenMs"]) &&
    typeof record["syncedAt"] === "number" &&
    Number.isFinite(record["syncedAt"])
  );
};

/** @param {KeyStorage} storage @returns {Promise<ComputerSessionsMap>} */
const readSessionsMap = async (storage) => {
  const stored = await storage.get("computerSessions");
  if (typeof stored !== "object" || stored === null || Array.isArray(stored)) return {};
  /** @type {ComputerSessionsMap} */
  const map = {};
  for (const [id, value] of Object.entries(/** @type {Record<string, unknown>} */ (stored)))
    if (isSessionsCache(value)) map[id] = /** @type {ComputerSessionsCache} */ (value);
  return map;
};

/** @param {KeyStorage} storage @returns {Promise<ComputerRowsMap>} */
const readRowsMap = async (storage) => {
  const stored = await storage.get("computerSessionRows");
  if (typeof stored !== "object" || stored === null || Array.isArray(stored)) return {};
  /** @type {ComputerRowsMap} */
  const map = {};
  for (const [id, value] of Object.entries(/** @type {Record<string, unknown>} */ (stored)))
    if (typeof value === "object" && value !== null && !Array.isArray(value)) map[id] = /** @type {ComputerRowsCache} */ (value);
  return map;
};

/**
 * The cached sessions and requests of one paired computer, or null until one is kept.
 * @param {string} id
 * @param {KeyStorage} [storage]
 * @returns {Promise<ComputerSessionsCache | null>}
 */
export const cachedComputerSessions = async (id, storage = defaultTaskStorage()) => {
  const map = await readSessionsMap(storage);
  const entry = map[id];
  return entry === undefined
    ? null
    : {
        ...entry,
        sessions: [...entry.sessions],
        requests: [...entry.requests],
        limits: Array.isArray(entry.limits) ? [...entry.limits] : [],
      };
};

/**
 * Keep one computer's cached sessions, requests and when they were last seen and synced in one
 * write; an unchanged poll folds lastSeenMs in here once a minute rather than touching separately.
 * @param {ComputerSessionsCache} value
 * @param {KeyStorage} [storage]
 * @returns {Promise<void>}
 */
export const saveComputerSessions = async (value, storage = defaultTaskStorage()) => {
  const map = await readSessionsMap(storage);
  map[value.pairingId] = value;
  await storage.set("computerSessions", map);
};

/**
 * Update when a computer was last counted as seen, creating its empty cache entry when needed.
 * @param {string} id
 * @param {number} ms
 * @param {KeyStorage} [storage]
 * @returns {Promise<void>}
 */
export const touchComputer = async (id, ms, storage = defaultTaskStorage()) => {
  const map = await readSessionsMap(storage);
  const current = map[id] ?? { pairingId: id, sessions: [], requests: [], limits: [], lastSeenMs: 0, syncedAt: 0 };
  map[id] = { ...current, lastSeenMs: ms };
  await storage.set("computerSessions", map);
};

/**
 * Drop one computer's cached sessions and transcript rows.
 * @param {string} id
 * @param {KeyStorage} [storage]
 * @returns {Promise<void>}
 */
export const forgetComputerSessions = async (id, storage = defaultTaskStorage()) => {
  const sessions = await readSessionsMap(storage);
  if (id in sessions) {
    delete sessions[id];
    await storage.set("computerSessions", sessions);
  }
  const rows = await readRowsMap(storage);
  if (id in rows) {
    delete rows[id];
    await storage.set("computerSessionRows", rows);
  }
};

/**
 * The cached transcript rows of one computer, by session target, or null until one is kept.
 * @param {string} id
 * @param {KeyStorage} [storage]
 * @returns {Promise<ComputerRowsCache | null>}
 */
export const cachedComputerSessionRows = async (id, storage = defaultTaskStorage()) => {
  const map = await readRowsMap(storage);
  const entry = map[id];
  return entry === undefined ? null : { ...entry };
};

/**
 * Keep one computer's cached transcript rows, bounded to the last `MAX_CACHED_ROWS` rows of at
 * most `MAX_CACHED_SESSIONS` most recently synced sessions.
 * @param {string} id
 * @param {ComputerRowsCache} rows
 * @param {KeyStorage} [storage]
 * @returns {Promise<void>}
 */
export const saveComputerSessionRows = async (id, rows, storage = defaultTaskStorage()) => {
  /** @type {ComputerRowsCache} */
  const bounded = {};
  const entries = Object.entries(rows)
    .filter(([, value]) => typeof value === "object" && value !== null && Array.isArray(value.rows))
    .sort(([, a], [, b]) => (Number(b.syncedAt) || 0) - (Number(a.syncedAt) || 0))
    .slice(0, MAX_CACHED_SESSIONS);
  for (const [target, value] of entries)
    bounded[target] = {
      ...value,
      rows: value.rows.slice(Math.max(0, value.rows.length - MAX_CACHED_ROWS)),
    };
  const map = await readRowsMap(storage);
  map[id] = bounded;
  await storage.set("computerSessionRows", map);
};
