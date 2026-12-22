import test from "node:test";
import assert from "node:assert/strict";
import { CARRIED_KEY, carriedFields, carryOver } from "../src/lib/carry-over.js";

/** @param {Record<string, string>} [entries] */
const storageOf = (entries = {}) => {
  const items = new Map(Object.entries(entries));
  return {
    items,
    /** @param {string} key */
    getItem: (key) => items.get(key) ?? null,
    /** @param {string} key @param {string} value */
    setItem: (key, value) => void items.set(key, value),
  };
};

test("the old row's choices are carried, the backend's own fields stay the backend's", () => {
  const fields = carriedFields({ id: "device", tiles: "glass", onboarded: true, homeOptions: { clock: "big" }, blocking: false, screenOffSeconds: 30, screenOffAuto: false }, null);
  assert.deepEqual(fields, { tiles: "glass", onboarded: true, homeOptions: { clock: "big" } });
});

test("with no old row, the old shell's keys are carried when it left some", () => {
  assert.equal(carriedFields(null, storageOf()), null);
  assert.equal(carriedFields(null, null), null);
  const fields = carriedFields(null, storageOf({ "carlos.onboarded": "1", "carlos.dnd": "on" }));
  assert.equal(fields?.["onboarded"], true);
  assert.equal(fields?.["quiet"], true);
});

test("the choices are carried once, and a failed write leaves them to the next start", async () => {
  const storage = storageOf({ "carlos.onboarded": "1" });
  /** @type {Record<string, unknown>[]} */
  const written = [];
  const write = async (/** @type {Record<string, unknown>} */ fields) => void written.push(fields);
  await carryOver({ databases: null, storage, id: "device", write });
  await carryOver({ databases: null, storage, id: "device", write });
  assert.equal(written.length, 1);
  assert.equal(storage.items.get(CARRIED_KEY), "1");

  const failing = storageOf({ "carlos.onboarded": "1" });
  await assert.rejects(carryOver({ databases: null, storage: failing, id: "device", write: () => Promise.reject(new Error("offline")) }));
  assert.equal(failing.items.get(CARRIED_KEY), undefined);
});
