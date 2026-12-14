import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { openPage } from "@lightstart/app/web/test";
import { demoStores } from "./fixtures/demo-worker.js";
import manifest from "../.light/app.js";
import alerts from "../src/controllers/alerts.js";
import lock from "../src/controllers/lock.js";
import notifications from "../src/controllers/notifications.js";

/** @type {Awaited<ReturnType<typeof openPage>> | null} */
let page = null;

/**
 * @param {() => boolean} done
 * @param {number} [timeout]
 * @returns {Promise<void>}
 */
const until = async (done, timeout = 5000) => {
  const end = Date.now() + timeout;
  while (!done()) {
    if (Date.now() >= end) throw new Error("the page did not get there in time");
    await new Promise((resolve) => setTimeout(resolve, 20));
  }
};

/** @returns {HTMLElement | null} */
const bar = () => /** @type {HTMLElement | null} */ (document.querySelector("carlos-alert .alert"));

describe("the shell's alert bar", () => {
  before(async () => {
    page = await openPage(manifest, { args: { backend: "demo", setup: "skip", boot: "fast" }, stores: demoStores() });
    lock.unlock();
    await page.settle();
  });

  after(async () => {
    alerts.dismiss();
    await notifications.setQuiet(false);
    await page?.stop();
  });

  it("shows even with Do not disturb on, and never joins the notifications list", async () => {
    await notifications.setQuiet(true);
    await until(() => notifications.quiet.value);
    const before = notifications.items.value.length;
    alerts.show("Could not pair: the passkey did not match", { tone: "error" });
    await until(() => bar()?.textContent?.includes("Could not pair: the passkey did not match") === true);
    assert.equal(alerts.current.value?.tone, "error");
    assert.equal(notifications.items.value.length, before, "the alert is not kept as a notice");
    const shown = bar();
    assert.ok(shown !== null);
    shown.click();
    await until(() => alerts.current.value === null && bar() === null);
  });

  it("replaces the alert showing when another is raised", async () => {
    alerts.show("First one");
    await until(() => bar()?.textContent?.includes("First one") === true);
    alerts.show("Second one");
    await until(() => bar()?.textContent?.includes("Second one") === true);
    assert.equal(document.querySelector("carlos-alert .alert")?.textContent?.includes("First one"), false);
    assert.equal(alerts.current.value?.text, "Second one");
    alerts.dismiss();
    await until(() => bar() === null);
  });

  it("goes after its time", async () => {
    const at = Date.now();
    alerts.show("Short one");
    await until(() => bar() !== null);
    await until(() => alerts.current.value === null, 5000);
    const elapsed = Date.now() - at;
    assert.ok(elapsed >= 3500, "stayed for about four seconds (" + String(elapsed) + " ms)");
    await until(() => bar() === null);
  });

  it("runs its action and dismisses itself", async () => {
    let ran = 0;
    alerts.show("Could not connect", { tone: "error", action: { label: "Try again", run: () => { ran += 1; } } });
    await until(() => bar()?.querySelector(".alert-action") != null);
    const action = /** @type {HTMLElement} */ (bar()?.querySelector(".alert-action"));
    assert.equal(action.textContent?.trim(), "Try again");
    action.click();
    await until(() => ran === 1 && alerts.current.value === null);
    await until(() => bar() === null);
  });
});
