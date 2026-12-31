import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { openPage } from "@lightstart/app/web/test";
import { demoStores } from "./fixtures/demo-worker.js";
import manifest from "../.light/app.js";
import { backend } from "../src/lib/backend/index.js";
import apps from "../src/controllers/apps.js";
import lock from "../src/controllers/lock.js";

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
const until = async (check, timeout = 6000) => {
  const end = Date.now() + timeout;
  for (;;) {
    if (check()) return;
    if (Date.now() >= end) throw new Error("timed out waiting");
    await new Promise((resolve) => setTimeout(resolve, 20));
  }
};

describe("the page's carried Light apps, on the demo backend", () => {
  before(async () => {
    page = await openPage(manifest, { args: { backend: "demo", setup: "skip", boot: "fast", tiles: "dark" }, stores: demoStores() });
    lock.unlock();
    await opened().settle();
    await until(() => apps.installed.value.some((entry) => entry.id === "streaming"));
  });

  after(async () => {
    await page?.stop();
  });

  it("answers appOrigin for notes, fitness and chats while they are not installed at start", async () => {
    for (const id of ["notes", "fitness", "chats"]) {
      assert.equal(apps.installed.value.some((entry) => entry.id === id), false, `${id} is not installed at start`);
      assert.equal(await backend().call.appOrigin(id), `/apps/${id}/`);
    }
    assert.equal(await backend().call.appOrigin("whatsapp"), "");
    assert.equal(await backend().call.appOrigin("store"), "");
  });

  it("opens Streaming in an iframe from /apps/streaming/ with no fallback", async () => {
    assert.equal(apps.open("streaming"), true);
    await opened().settle();
    await until(() => document.querySelector('.fwin[data-app="app:streaming"] iframe') !== null);
    const found = document.querySelector('.fwin[data-app="app:streaming"] iframe');
    assert.ok(found instanceof HTMLIFrameElement);
    await until(() => found.getAttribute("src") === "/apps/streaming/");
    assert.equal(found.getAttribute("src"), "/apps/streaming/");
    assert.equal(document.querySelector('.fwin[data-app="app:streaming"] carlos-app-site-fallback'), null);
  });
});
