import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { openPage } from "@lightstart/app/web/test";
import { demoStores } from "./fixtures/demo-worker.js";
import manifest from "../.light/app.js";
import notifications from "../src/controllers/notifications.js";
import screenshot from "../src/controllers/screenshot.js";
import system from "../src/controllers/system.js";

/** @type {Awaited<ReturnType<typeof openPage>> | null} */
let page = null;

/**
 * @param {() => boolean} done
 * @param {number} [timeout]
 * @returns {Promise<void>}
 */
const until = async (done, timeout = 4000) => {
  const end = Date.now() + timeout;
  while (!done()) {
    if (Date.now() >= end) throw new Error("the page did not get there in time");
    await new Promise((resolve) => setTimeout(resolve, 20));
  }
};

describe("a screenshot's notice", () => {
  before(async () => {
    page = await openPage(manifest, { args: { backend: "demo", setup: "skip", boot: "fast", tiles: "dark" }, stores: demoStores() });
  });

  after(async () => {
    await notifications.setQuiet(false);
    await page?.stop();
  });

  it("shows even with Do not disturb, while another notice stays in the list", async () => {
    await notifications.setQuiet(true);
    await until(() => notifications.quiet.value);
    /** The notices on screen: a phone's banner, a desktop's toasts. @returns {string[]} */
    const shown = () => [notifications.banner.value?.title ?? "", ...notifications.toasts.value.map((item) => item.title)].filter((title) => title.length > 0);
    notifications.notify({ app: "files", title: "A quiet one" });
    assert.deepEqual(shown(), [], "an ordinary notice waits in the list (" + system.size.value + ")");
    screenshot.taken("/home/user/Pictures/Screenshot 2026-12-14 18-02-58.png");
    await until(() => shown().includes("Screenshot saved"));
    assert.equal(shown().includes("A quiet one"), false);
    assert.equal(notifications.items.value.some((item) => item.title === "A quiet one"), true, "the quiet one is still listed");
  });
});
