/** What keeps a new feature from being half made: the engine's calls, their budgets and the engines agree. */
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { describe, it } from "node:test";
import { guard } from "../src/engine/guard.js";
import { BUDGETS, ENGINE_SOURCE } from "../src/engine/page.js";
import { demoEngine } from "../src/lib/demo-engine.js";
import { CALLS } from "../src/lib/engine.js";
import { fakeEngine } from "./fake-engine.js";

const src = new URL("../src/", import.meta.url);
const files = readdirSync(src, { recursive: true }).map(String).filter((path) => path.endsWith(".js"));
/** @param {string} path */
const read = (path) => readFileSync(new URL(path, src), "utf8");
/** @param {object} engine */
const callsOf = (engine) => Object.keys(engine).filter((name) => name !== "ready" && name !== "listen").sort();
const memory = { getItem: () => null, setItem: () => {} };

describe("the app's structure", () => {
  it("has every call in each engine, and a budget for each but the send, which the guard counts", () => {
    const wanted = [...CALLS].sort();
    const page = (0, eval)(ENGINE_SOURCE)({}, { memory });
    assert.deepEqual(callsOf(page), wanted);
    assert.deepEqual(callsOf(demoEngine()), wanted);
    assert.deepEqual(callsOf(fakeEngine().engine), wanted);
    assert.deepEqual([...Object.keys(BUDGETS), "send"].sort(), wanted);
  });

  it("refuses an engine with a call nobody gave a budget", () => {
    const { engine } = fakeEngine();
    assert.throws(() => guard(/** @type {any} */ ({ ...engine, everything: async () => {} }), BUDGETS, { memory }), /everything has no budget/);
  });

  it("speaks to wa-js only in src/engine, which the app never imports", () => {
    const naming = files.filter((path) => /\bWPP\b/.test(read(path)));
    assert.deepEqual(naming.filter((path) => !path.startsWith("engine/")), []);
    const importing = files.filter((path) => !path.startsWith("engine/") && /^import .*\/engine\/(?!\.)/m.test(read(path)));
    assert.deepEqual(importing, []);
  });

  it("keeps the views to controllers, never the models or the engine", () => {
    const reaching = files.filter((path) => /^(views|kinds)\//.test(path) && /^import .*(models\/|lib\/(page|demo)-engine|lib\/engine)/m.test(read(path)));
    assert.deepEqual(reaching, []);
  });
});
