import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { COMPONENTS, KEYBOARD_API, folderOf, installedOf, partitionOf, servesApi, sourceOf, speaks } from "../src/lib/components.js";
import { API_LEVEL } from "../src/lib/host-api.js";

/** @import { App } from "../../contract.ts" */

/** @param {Partial<App>} extra @returns {App} */
const record = (extra) => /** @type {App} */ ({ id: "look-one", kind: "lockscreen", name: "One", entry: "bundle/", ...extra });

describe("the components", () => {
  it("define the lock, the home and the keyboard, each with its kind, its folder and its time to draw", () => {
    assert.deepEqual(Object.values(COMPONENTS).map((one) => [one.name, one.kind, one.folder]), [["lock", "lockscreen", "locks"], ["home", "home", "homes"], ["keyboard", "keyboard", "keyboards"]]);
    assert.ok(Object.values(COMPONENTS).every((one) => one.shownWithin > 0));
  });

  it("refuse a keyboard that needs a contract carlOS does not serve, or names none", () => {
    assert.equal(speaks(record({ kind: "keyboard", keyboard: { api: 1, mode: "layout", layout: "layout.json", preview: "" } })), true);
    assert.equal(speaks(record({ kind: "keyboard", keyboard: { api: KEYBOARD_API + 1, mode: "layout", layout: "layout.json", preview: "" } })), false);
    assert.equal(speaks(record({ kind: "keyboard" })), false);
    assert.equal(speaks(record({})), true, "the lock and the home have one version");
  });

  it("refuse to open an app that needs a newer api than carlOS serves", () => {
    assert.equal(servesApi(record({ kind: "light" })), true, "no api names level 1");
    assert.equal(servesApi(record({ kind: "light", api: 1 })), true);
    assert.equal(servesApi(record({ kind: "light", api: API_LEVEL })), true);
    assert.equal(servesApi(record({ kind: "light", api: API_LEVEL + 1 })), false);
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
