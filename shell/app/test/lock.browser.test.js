import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { openPage } from "@lightstart/app/web/test";
import { worker } from "@lightstart/app/web/worker";
import { demoStores } from "./fixtures/demo-worker.js";
import manifest from "../.light/app.js";
import lock from "../src/controllers/lock.js";
import lockLook from "../src/controllers/lock-look.js";
import power from "../src/controllers/power.js";
import system from "../src/controllers/system.js";

/** @import { App } from "../../contract.ts" */

/** @type {App} */
const plain = {
  id: "lock-plain",
  kind: "lockscreen",
  name: "Plain",
  description: "A lock with one button.",
  icon: { name: "", url: "", file: "", text: "", ink: false },
  color: "",
  categories: [],
  layouts: ["phone"],
  entry: "/test/fixtures/lock-plain/index.html",
  window: null,
  adapter: null,
  uses: [],
  version: "1.0.0",
  home: null,
  lock: { theme: "", mark: "", preview: "" },
  source: "catalogue",
  tested: [],
};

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

/** @returns {HTMLIFrameElement} */
const frame = () => {
  const found = document.querySelector(".lockscreen iframe");
  if (!(found instanceof HTMLIFrameElement)) throw new Error("no lock iframe");
  return found;
};

/** @param {string} digit */
const press = (digit) => {
  const key = document.querySelector('.lock-pin [data-digit="' + digit + '"]');
  if (!(key instanceof HTMLElement)) throw new Error("no digit " + digit);
  key.click();
};

describe("the lock's host on the demo backend", () => {
  before(async () => {
    page = await openPage(manifest, { args: { backend: "demo", setup: "skip", boot: "fast", tiles: "dark" }, stores: demoStores() });
    lock.unlock();
  });

  after(async () => {
    await page?.stop();
  });

  it("shows the plain package in a frame and unlocks with no PIN", async () => {
    lockLook.lockLooks.mutate(() => [plain]);
    await lockLook.setLook("lock-plain");
    await opened().settle();
    lock.lock();
    await until(() => document.querySelector(".lockscreen iframe") !== null);
    await until(() => lock.packageShown.value);
    const unlock = frame().contentDocument?.getElementById("unlock");
    assert.ok(unlock !== null && unlock !== undefined);
    unlock.click();
    await until(() => !lock.locked.value);
  });

  it("falls back after three seconds when the package's files are missing", async () => {
    lockLook.lockLooks.mutate(() => [{ ...plain, id: "lock-missing", entry: "/test/fixtures/lock-missing/index.html" }]);
    await opened().settle();
    lock.lock();
    await opened().settle();
    assert.equal(document.querySelector("carlos-lock-fallback"), null);
    await until(() => document.querySelector("carlos-lock-fallback") !== null, 6000);
    assert.equal(lock.packageShown.value, false);
    lock.unlock();
  });

  it("keeps a shown package when the power key locks again while locked", async () => {
    lockLook.lockLooks.mutate(() => [plain]);
    await lockLook.setLook("lock-plain");
    await opened().settle();
    lock.lock();
    await until(() => lock.packageShown.value);
    power.screenOn.value = false;
    lock.lock();
    power.screenOn.value = true;
    await new Promise((resolve) => setTimeout(resolve, 4000));
    assert.equal(document.querySelector("carlos-lock-fallback"), null);
    assert.ok(document.querySelector(".lockscreen iframe") !== null);
    lock.unlock();
  });

  it("gives the package its three seconds once the screen is on, not while it is off", async () => {
    lockLook.lockLooks.mutate(() => [{ ...plain, id: "lock-missing", entry: "/test/fixtures/lock-missing/index.html" }]);
    await opened().settle();
    power.screenOn.value = false;
    lock.lock();
    await opened().settle();
    await new Promise((resolve) => setTimeout(resolve, 4000));
    assert.equal(document.querySelector("carlos-lock-fallback"), null);
    power.screenOn.value = true;
    await new Promise((resolve) => setTimeout(resolve, 1000));
    assert.equal(document.querySelector("carlos-lock-fallback"), null);
    await until(() => document.querySelector("carlos-lock-fallback") !== null, 6000);
    lock.unlock();
  });

  it("locks at the start on a desktop too, not only a phone", () => {
    lock.unlock();
    const before = system.width.value;
    system.width.value = 1440;
    assert.equal(system.mode.value, "desktop");
    lock._lockedAtStart = false;
    lock.lockAtStart();
    assert.equal(lock.locked.value, true);
    lock.unlock();
    lock._lockedAtStart = true;
    system.width.value = before;
  });

  it("shows the keypad, marks a wrong PIN and unlocks with the right one", async () => {
    const original = worker.request;
    worker.request = (name, payload) => (name === "pinRequired" ? Promise.resolve(true) : original.call(worker, name, payload));
    try {
      lockLook.lockLooks.mutate(() => [plain]);
      await opened().settle();
      lock.lock();
      await until(() => lock.packageShown.value);
      const unlock = frame().contentDocument?.getElementById("unlock");
      assert.ok(unlock !== null && unlock !== undefined);
      unlock.click();
      await until(() => lock.pinShown.value);
      await opened().find(".lock-pin");
      await opened().shows("Enter PIN");
      for (const digit of "1111") press(digit);
      await until(() => lock.pinError.value === "Wrong PIN", 2500);
      await until(() => !lock.pinWrong.value, 1000);
      for (const digit of "2468") press(digit);
      await until(() => !lock.locked.value, 3000);
    } finally {
      worker.request = original;
    }
  });
});
