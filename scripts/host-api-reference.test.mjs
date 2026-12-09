import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import * as api from "../shell/app/src/lib/host-api.js";
import * as permissions from "../shell/app/src/lib/permissions.js";
import * as hostRows from "../shell/app/src/lib/host-rows.js";

const require = createRequire(import.meta.url);
const { buildSurface, snapshotAt, snapshotProblems } = require("./host-api-reference");

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const reference = readFileSync(join(root, "docs", "api", "reference.md"), "utf8");
const surface = buildSurface(api, permissions, hostRows.MODEL_CAPS);

test("the reference names every method of CAPABILITIES", () => {
  for (const method of Object.keys(api.CAPABILITIES)) {
    assert.ok(reference.includes("`" + method + "`"), "missing method " + method);
  }
});

test("the reference names every permission of PERMISSIONS", () => {
  for (const id of Object.keys(permissions.PERMISSIONS)) {
    assert.ok(reference.includes("`" + id + "`"), "missing permission " + id);
  }
});

test("the reference names every event, mirrored value and model", () => {
  for (const name of Object.keys(surface.events)) assert.ok(reference.includes("`" + name + "`"), "missing event " + name);
  for (const name of Object.keys(surface.mirrors)) assert.ok(reference.includes("`" + name + "`"), "missing mirror " + name);
  for (const name of Object.keys(surface.models)) assert.ok(reference.includes("`" + name + "`"), "missing model " + name);
});

test("the level snapshots hold only the entries up to that level", () => {
  const first = snapshotAt(surface, 1);
  assert.ok(!("apps.open" in first.methods), "level 1 has no level 2 method");
  assert.ok("app.info" in first.methods, "level 1 has its own methods");
  assert.equal(first.API_LEVEL, 1);
});

test("a changed level-1 capability fails the freeze", () => {
  const saved = snapshotAt(surface, 1);
  const changed = structuredClone(surface);
  changed.methods["notify"].capability = "notifications:changed";
  assert.ok(snapshotProblems(changed, 1, saved).length > 0, "a level 1 change is named");
});

test("adding a level-2 method does not fail the level-1 freeze", () => {
  const saved = snapshotAt(surface, 1);
  const added = structuredClone(surface);
  added.methods["future.method"] = { capability: null, kinds: ["shell"], level: 2 };
  assert.deepEqual(snapshotProblems(added, 1, saved), []);
});

test("--check passes on the files on disk", () => {
  execFileSync(process.execPath, [join(root, "scripts", "host-api-reference"), "--check"], {
    cwd: root,
    stdio: "pipe",
  });
});
