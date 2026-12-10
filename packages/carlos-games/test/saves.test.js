import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { createSaves, unwrapSave } from "../saves.js";

/** @returns {Storage & { data: Map<string, string> }} */
const memory = () => {
  const data = new Map();
  return {
    data,
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => data.set(key, String(value)),
    removeItem: (key) => data.delete(key),
    clear: () => data.clear(),
    key: () => null,
    get length() {
      return data.size;
    },
  };
};

/** @param {unknown} answer */
const carlosOf = (answer) => {
  const calls = [];
  return {
    calls,
    request: async (name, values) => {
      calls.push([name, values]);
      if (name === "games.load") return answer;
      return null;
    },
  };
};

describe("a save the host checked", () => {
  it("reads the bare value and the { data, intact } answer", () => {
    const bare = { seed: 5 };
    assert.deepEqual(unwrapSave(bare), { data: bare, intact: true });
    assert.deepEqual(unwrapSave({ data: bare, intact: false }), { data: bare, intact: false });
    assert.equal(unwrapSave(null), null);
  });

  it("loads both answer shapes from the host", async () => {
    const bare = createSaves(carlosOf({ seed: 5 }), {});
    assert.deepEqual(await bare.load(), { data: { seed: 5 }, intact: true });
    const checked = createSaves(carlosOf({ data: { seed: 6 }, intact: false }), {});
    assert.deepEqual(await checked.load(), { data: { seed: 6 }, intact: false });
  });

  it("falls back to the local copy when the host has none", async () => {
    const storage = memory();
    storage.setItem("toy", JSON.stringify({ seed: 9 }));
    const saves = createSaves(carlosOf(null), { key: "toy", storage });
    assert.deepEqual(await saves.load(), { data: { seed: 9 }, intact: true });
  });

  it("writes the local copy and calls games.save on flush", async () => {
    const storage = memory();
    const carlos = carlosOf(null);
    const saves = createSaves(carlos, { key: "toy", storage, debounceMs: 1000 });
    saves.save({ move: 1 });
    saves.flush();
    assert.deepEqual(JSON.parse(storage.getItem("toy") ?? "null"), { move: 1 });
    assert.deepEqual(carlos.calls.at(-1), ["games.save", [{ move: 1 }]]);
  });

  it("flushes on app.paused", () => {
    const storage = memory();
    let paused = null;
    const carlos = {
      request: async () => null,
      on: (name, handler) => {
        if (name === "app.paused") paused = handler;
        return () => {};
      },
    };
    const saves = createSaves(carlos, { key: "toy", storage, debounceMs: 100000 });
    saves.save({ move: 2 });
    assert.equal(storage.getItem("toy"), null);
    assert.notEqual(paused, null);
    paused?.();
    assert.deepEqual(JSON.parse(storage.getItem("toy") ?? "null"), { move: 2 });
  });
});
