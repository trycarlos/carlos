import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { CAPABILITIES } from "../../../shell/app/src/lib/host-api.js";

const types = readFileSync(new URL("../api.d.ts", import.meta.url), "utf8");
const current = JSON.parse(readFileSync(new URL("../../../docs/api/current.json", import.meta.url), "utf8"));

const namesIn = (name) => {
  const start = types.indexOf("export interface " + name + " {");
  assert.ok(start >= 0, "api.d.ts has " + name);
  const end = types.indexOf("\n}", start);
  const block = types.slice(start, end);
  return [...block.matchAll(/^\s*"([^"]+)":/gm)].map((match) => match[1]).sort();
};

test("the request names are the methods of CAPABILITIES", () => {
  assert.deepEqual(namesIn("CarlosRequest"), Object.keys(CAPABILITIES).sort());
});

test("the event names are the relayed events in current.json", () => {
  assert.deepEqual(namesIn("CarlosEvent"), Object.keys(current.events).sort());
});
