import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { CAPABILITIES } from "../shell/app/src/lib/host-api.js";
import { PERMISSIONS } from "../shell/app/src/lib/permissions.js";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const reference = readFileSync(join(root, "docs", "apps", "host-api.md"), "utf8");

test("the reference names every method of CAPABILITIES", () => {
  for (const method of Object.keys(CAPABILITIES)) {
    assert.ok(reference.includes("`" + method + "`"), "missing method " + method);
  }
});

test("the reference names every permission of PERMISSIONS", () => {
  for (const id of Object.keys(PERMISSIONS)) {
    assert.ok(reference.includes("`" + id + "`"), "missing permission " + id);
  }
});

test("--check passes on the file on disk", () => {
  execFileSync(process.execPath, [join(root, "scripts", "host-api-reference"), "--check"], {
    cwd: root,
    stdio: "pipe",
  });
});
