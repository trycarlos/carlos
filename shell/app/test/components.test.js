import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { COMPONENTS, folderOf, installedOf, partitionOf, sourceOf } from "../src/lib/components.js";

/** @import { App } from "../../contract.ts" */

/** @param {Partial<App>} extra @returns {App} */
const record = (extra) => /** @type {App} */ ({ id: "look-one", kind: "lockscreen", name: "One", entry: "bundle/", ...extra });

describe("the components", () => {
  it("define the lock and the home, each with its kind, its folder and its time to draw", () => {
    assert.deepEqual(Object.values(COMPONENTS).map((one) => [one.name, one.kind, one.folder]), [["lock", "lockscreen", "locks"], ["home", "home", "homes"]]);
    assert.ok(COMPONENTS.lock.shownWithin > 0 && COMPONENTS.home.shownWithin > 0);
  });

  it("load a package in a tab from the page's own copy of its bundle, or an absolute entry as given", () => {
    assert.equal(sourceOf(COMPONENTS.lock, record({})), "/locks/look-one/index.html");
    assert.equal(sourceOf(COMPONENTS.home, record({ entry: "/test/fixtures/home/index.html" })), "/test/fixtures/home/index.html");
    assert.equal(folderOf("/locks/look-one/index.html"), "/locks/look-one/");
  });

  it("keep each package's storage apart, as before (persist:lock-<id>, persist:home-<id>)", () => {
    assert.equal(partitionOf(COMPONENTS.lock, record({})), "persist:lock-look-one");
    assert.equal(partitionOf(COMPONENTS.home, record({ id: "home-two" })), "persist:home-home-two");
  });

  it("see a package as an installed app with no grant", () => {
    const installed = installedOf(record({}));
    assert.deepEqual(installed.granted, []);
    assert.equal(installed.start, false);
  });
});
