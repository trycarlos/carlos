import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { openPage } from "@lightstart/app/web/test";
import { demoStores } from "./fixtures/demo-worker.js";
import manifest from "../.light/app.js";
import lock from "../src/controllers/lock.js";
import shortcuts from "../src/controllers/shortcuts.js";
import system from "../src/controllers/system.js";
import windows from "../src/controllers/windows.js";

/** @type {Awaited<ReturnType<typeof openPage>> | null} */
let page = null;

const opened = () => {
  if (page === null) throw new Error("the page is not open");
  return page;
};

describe("desktop windows", () => {
  before(async () => {
    page = await openPage(manifest, { args: { backend: "demo", setup: "skip", boot: "fast", tiles: "dark" }, stores: demoStores() });
    system.width.value = 1440;
    lock.unlock();
    await opened().settle();
  });

  after(async () => {
    await page?.stop();
  });

  it("opens two windows and keeps them in most-recently-used order", async () => {
    assert.equal(windows.open("tasks"), true);
    assert.equal(windows.open("settings"), true);
    await opened().settle();
    assert.equal(windows.focused.value, "settings");
    assert.deepEqual(windows.mru.value.slice(0, 2), ["settings", "tasks"]);
  });

  it("opens the switcher on the second window and commits to it", async () => {
    shortcuts.switchNext();
    await opened().settle();
    assert.equal(shortcuts.switching.value, true);
    assert.deepEqual(shortcuts.targets.value.slice(0, 2).map((win) => win.id), ["settings", "tasks"]);
    assert.equal(shortcuts.index.value, 1);
    shortcuts.switchCommit();
    await opened().settle();
    assert.equal(shortcuts.switching.value, false);
    assert.equal(windows.focused.value, "tasks");
    assert.deepEqual(windows.mru.value.slice(0, 2), ["tasks", "settings"]);
  });

  it("raises a window's route counter on each explicit open with a route", async () => {
    windows.close("tasks");
    windows.open("tasks");
    const entry = { name: "Tasks", width: 800, height: 600, route: "/today" };
    const win = () => windows.list.value.find((item) => item.id === "tasks");
    assert.equal(win()?.routed, 0);
    windows.open("tasks", entry);
    assert.equal(win()?.route, "/today");
    assert.equal(win()?.routed, 1);
    windows.focus("tasks");
    windows.minimize("tasks");
    windows.unminimize("tasks");
    assert.equal(win()?.routed, 1);
    windows.open("tasks", entry);
    assert.equal(win()?.routed, 2);
    windows.close("tasks");
  });

  it("snaps a window to a half and restores the rectangle it had", async () => {
    windows.area.value = { width: 1440, height: 800 };
    const before = windows.list.value.find((win) => win.id === "settings");
    assert.ok(before !== undefined);
    windows.snap("settings", "left");
    const snapped = windows.list.value.find((win) => win.id === "settings");
    assert.ok(snapped !== undefined);
    assert.deepEqual({ x: snapped.x, y: snapped.y, width: snapped.width, height: snapped.height }, { x: 0, y: 0, width: 720, height: 800 });
    assert.equal(snapped.snapped, "left");
    windows.restore("settings");
    const restored = windows.list.value.find((win) => win.id === "settings");
    assert.ok(restored !== undefined);
    assert.deepEqual({ x: restored.x, y: restored.y, width: restored.width, height: restored.height }, { x: before.x, y: before.y, width: before.width, height: before.height });
    assert.equal(restored.snapped, null);
  });
});
