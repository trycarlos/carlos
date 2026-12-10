/**
 * @file The phone's side of the pairing keys, kept in a small IndexedDB of its own: its static
 * X25519 key pair, made once with the private key unextractable, and the record of the computer it
 * was paired with. The keys are the page's, never the backend's; `@carlos/pair` uses the WebCrypto
 * key objects as they are, and IndexedDB stores them as they are. Node tests pass their own
 * storage, since a phone's page has IndexedDB and a test does not.
 */
import { generateKeyPair } from "@carlos/pair";

/** @import { KeyPair } from "@carlos/pair" */

/** @typedef {{ url: string, hostKey: string, hostName: string, phoneId: string, pairedAt: string }} PairingRecord */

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

/** The open database, once. @type {Promise<IDBDatabase> | null} */
let opening = null;

/** @returns {Promise<IDBDatabase>} */
const database = () => {
  if (opening !== null) return opening;
  opening = new Promise((resolve, reject) => {
    const request = globalThis.indexedDB.open(DATABASE, 1);
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains(STORE)) request.result.createObjectStore(STORE);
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

/** The page's storage: the `carlos-ai` database, its `keys` store. @returns {KeyStorage} */
const indexedStorage = () => ({
  async get(name) {
    const db = await database();
    const transaction = db.transaction(STORE, "readonly");
    return result(transaction.objectStore(STORE).get(name));
  },
  async set(name, value) {
    const db = await database();
    const transaction = db.transaction(STORE, "readwrite");
    await result(transaction.objectStore(STORE).put(value, name));
  },
  async remove(name) {
    const db = await database();
    const transaction = db.transaction(STORE, "readwrite");
    await result(transaction.objectStore(STORE).delete(name));
  },
});

/** The page's storage, made once. @type {KeyStorage | null} */
let fallback = null;

/** @returns {KeyStorage} */
const defaultStorage = () => {
  if (fallback === null) fallback = indexedStorage();
  return fallback;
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
 * The computer this phone was paired with, or null until one is.
 * @param {KeyStorage} [storage]
 * @returns {Promise<PairingRecord | null>}
 */
export const pairedComputer = async (storage = defaultStorage()) => {
  const stored = await storage.get("pairing");
  return isPairing(stored) ? /** @type {PairingRecord} */ (stored) : null;
};

/**
 * Keep the pairing the host accepted.
 * @param {PairingRecord} record
 * @param {KeyStorage} [storage]
 * @returns {Promise<void>}
 */
export const savePairing = (record, storage = defaultStorage()) => storage.set("pairing", record);

/**
 * Forget the computer; the phone's own key stays, for the next pairing.
 * @param {KeyStorage} [storage]
 * @returns {Promise<void>}
 */
export const forgetPairing = (storage = defaultStorage()) => storage.remove("pairing");
