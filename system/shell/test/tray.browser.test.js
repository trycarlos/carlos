import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { openPage } from "@lightstart/app/web/test";
import { demoStores } from "./fixtures/demo-worker.js";
import manifest from "../.light/app.js";
import lock from "../src/controllers/lock.js";
import notifications from "../src/controllers/notifications.js";
import quick from "../src/controllers/quick.js";
import system from "../src/controllers/system.js";

/** @type {Awaited<ReturnType<typeof openPage>> | null} */
let page = null;

const opened = () => {
  if (page === null) throw new Error("the page is not open");
  return page;
};

/**
 * @param {() => boolean} check
 * @param {number} [timeout]
 * @returns {Promise<void>}
 */
const until = async (check, timeout = 5000) => {
  const end = Date.now() + timeout;
  for (;;) {
    if (check()) return;
    if (Date.now() >= end) throw new Error("timed out waiting");
    await new Promise((resolve) => setTimeout(resolve, 20));
  }
};

/** @param {string} key */
const press = (key) => document.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }));

describe("the desktop tray and its toasts, on the demo backend", () => {
  before(async () => {
    page = await openPage(manifest, { args: { backend: "demo", setup: "skip", boot: "fast", tiles: "dark" }, stores: demoStores() });
    system.width.value = 1440;
    lock.unlock();
    await opened().settle();
  });

  after(async () => {
    await page?.stop();
  });

  it("opens the quick settings flyout from the tray's status icons and closes on Escape", async () => {
    const status = document.querySelector("carlos-taskbar .tray-status");
    assert.ok(status instanceof HTMLElement);
    status.click();
    await until(() => quick.trayOpen.value);
    await opened().settle();
    const tray = document.querySelector("carlos-tray");
    assert.ok(tray instanceof HTMLElement);
    assert.equal(tray.hidden, false);
    assert.ok(tray.querySelector("carlos-quick-toggles .qs-grid") !== null);
    assert.ok(tray.querySelector("carlos-quick-slider") !== null);
    press("Escape");
    await until(() => !quick.trayOpen.value);
  });

  it("opens the flyout at the notifications from the notifications button", async () => {
    const notify = document.querySelector("carlos-taskbar .tray-notify");
    assert.ok(notify instanceof HTMLElement);
    notify.click();
    await until(() => quick.trayOpen.value);
    assert.equal(quick.traySection.value, "notifications");
    const tray = document.querySelector("carlos-tray");
    assert.ok(tray instanceof HTMLElement);
    assert.ok(tray.querySelector("carlos-quick-notices .qs-notifications") !== null);
    notify.click();
    await until(() => !quick.trayOpen.value);
  });

  it("shows a notification as a toast, and closes it", async () => {
    const id = notifications.notify({ app: "files", appName: "Files", title: "Saved", text: "note.txt" });
    await until(() => notifications.toasts.value.some((notice) => notice.id === id));
    await opened().settle();
    assert.equal(notifications.banner.value, null);
    const toast = document.querySelector("carlos-toasts .toast");
    assert.ok(toast instanceof HTMLElement);
    assert.equal(toast.querySelector(".qs-message-title")?.textContent, "Saved");
    const close = toast.querySelector(".toast-close");
    assert.ok(close instanceof HTMLElement);
    close.click();
    await until(() => !notifications.toasts.value.some((notice) => notice.id === id));
  });

  it("draws a notification that arrives while the flyout is open", async () => {
    quick.openTray("notifications");
    await until(() => quick.trayOpen.value);
    await opened().settle();
    notifications.notify({ app: "files", appName: "Files", title: "Copied while open", text: "photo.jpg" });
    const tray = document.querySelector("carlos-tray");
    await until(() => tray?.textContent?.includes("Copied while open") === true, 2000);
    quick.closeTray();
  });
});
