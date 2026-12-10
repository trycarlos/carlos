import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { openPage } from "@lightstart/app/web/test";
import { demoStores } from "./fixtures/demo-worker.js";
import manifest from "../.light/app.js";
import lock from "../src/controllers/lock.js";
import system from "../src/controllers/system.js";
import windows from "../src/controllers/windows.js";

/** @type {Awaited<ReturnType<typeof openPage>> | null} */
let page = null;

const opened = () => {
  if (page === null) throw new Error("the page is not open");
  return page;
};

/** @param {string} id */
const frame = (id) => /** @type {HTMLElement | null} */ (document.querySelector('.fwin[data-app="' + id + '"]'));
/** @param {string} id */
const slot = (id) => /** @type {HTMLElement | null} */ (document.querySelector('.taskbar .slot[data-app="' + id + '"]'));

const closeAll = async () => {
  for (const win of [...windows.list.value]) windows.close(win.id);
  await opened().settle();
};

const reset = async () => {
  windows.setTiling(null);
  await closeAll();
  windows.switchWorkspace(1);
  await opened().settle();
};

describe("desktop workspaces and tiling", () => {
  before(async () => {
    page = await openPage(manifest, { args: { backend: "demo", setup: "skip", boot: "fast" }, stores: demoStores() });
    system.setModeChoice("desktop");
    system.width.value = 1440;
    lock.unlock();
    await opened().settle();
    windows.area.value = { width: 1200, height: 800 };
  });

  after(async () => {
    await page?.stop();
  });

  it("arranges four windows into a 2 by 2 grid", async () => {
    await reset();
    for (const id of ["messages", "settings", "store", "tasks"]) windows.open(id);
    await opened().settle();
    windows.arrange("grid");
    await opened().settle();
    const rects = windows.list.value.map((win) => ({ id: win.id, x: win.x, y: win.y, width: win.width, height: win.height }));
    assert.equal(rects.length, 4);
    assert.equal(new Set(rects.map((rect) => rect.x)).size, 2);
    assert.equal(new Set(rects.map((rect) => rect.y)).size, 2);
    const rows = new Map();
    for (const rect of rects) rows.set(rect.y, (rows.get(rect.y) ?? 0) + 1);
    assert.deepEqual([...rows.values()], [2, 2]);
  });

  it("keeps tiling when a fifth window opens", async () => {
    await reset();
    windows.area.value = { width: 1600, height: 900 };
    windows.setTiling("grid");
    await opened().settle();
    for (const id of ["messages", "settings", "store", "tasks"]) windows.open(id);
    windows.open("browser");
    await opened().settle();
    assert.equal(windows.tiling.value, "grid");
    const visible = windows.list.value.filter((win) => win.workspace === windows.workspace.value && !win.minimized);
    assert.equal(visible.length, 5);
    const rows = new Map();
    for (const win of visible) rows.set(win.y, (rows.get(win.y) ?? 0) + 1);
    assert.deepEqual([...rows.values()].sort(), [2, 3]);
    windows.setTiling(null);
    await closeAll();
  });

  it("hides the first workspace's windows on another one and keeps them alive", async () => {
    await reset();
    windows.open("messages");
    await opened().settle();
    assert.notEqual(frame("messages")?.style.display, "none");
    windows.switchWorkspace(2);
    await opened().settle();
    assert.equal(windows.workspace.value, 2);
    assert.equal(windows.front.value, null);
    assert.equal(frame("messages")?.style.display, "none");
    assert.notEqual(frame("messages"), null, "the frame stays mounted");
    windows.switchWorkspace(1);
    await opened().settle();
    assert.notEqual(frame("messages")?.style.display, "none");
  });

  it("moving a window to workspace 2 takes its running mark off workspace 1's taskbar", async () => {
    await reset();
    windows.open("messages");
    await opened().settle();
    assert.equal(slot("messages")?.classList.contains("run"), true);
    windows.moveToWorkspace("messages", 2);
    await opened().settle();
    assert.equal(windows.workspace.value, 1);
    assert.equal(slot("messages")?.classList.contains("run"), false, "a pinned app stays, without its running mark");
    windows.switchWorkspace(2);
    await opened().settle();
    assert.equal(slot("messages")?.classList.contains("run"), true);
    windows.moveToWorkspace("messages", 1, true);
    await opened().settle();
    await closeAll();
  });
});
