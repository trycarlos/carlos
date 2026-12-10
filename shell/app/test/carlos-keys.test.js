import assert from "node:assert/strict";
import test from "node:test";
import { forgetPairing, pairedComputer, phoneKey, savePairing } from "../src/lib/carlos-keys.js";

const memory = () => {
  const rows = new Map();
  return {
    rows,
    /** @param {string} name */
    async get(name) {
      return rows.get(name);
    },
    /** @param {string} name @param {unknown} value */
    async set(name, value) {
      rows.set(name, value);
    },
    /** @param {string} name */
    async remove(name) {
      rows.delete(name);
    },
  };
};

test("the phone's key is made once and kept", async () => {
  const storage = memory();
  const first = await phoneKey(storage);
  const second = await phoneKey(storage);
  assert.equal(first, second, "the same key pair comes back");
  assert.equal(storage.rows.get("phoneKey"), first);
  assert.equal(first.privateKey.extractable, false, "the private key cannot be exported");
});

test("a pairing is saved, read back and forgotten", async () => {
  const storage = memory();
  assert.equal(await pairedComputer(storage), null);

  const record = {
    url: "http://192.168.15.57:8765",
    hostKey: "aG9zdA==",
    hostName: "Studio",
    phoneId: "phone-1",
    pairedAt: "2026-12-10T12:00:00.000Z",
  };
  await savePairing(record, storage);
  assert.deepEqual(await pairedComputer(storage), record);

  await forgetPairing(storage);
  assert.equal(await pairedComputer(storage), null);
});
