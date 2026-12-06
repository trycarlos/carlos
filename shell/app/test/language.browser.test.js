import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { openPage } from "@lightstart/app/web/test";
import { demoStores } from "./fixtures/demo-worker.js";
import manifest from "../.light/app.js";
import lock from "../src/controllers/lock.js";
import permissions from "../src/controllers/permissions.js";
import preferences from "../src/controllers/preferences.js";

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

describe("the interface's language", () => {
  before(async () => {
    page = await openPage(manifest, { args: { backend: "demo", setup: "skip", boot: "fast", tiles: "dark" }, stores: demoStores() });
    lock.unlock();
  });

  after(async () => {
    await preferences.save({ language: "en" });
    await page?.stop();
  });

  it("switches the status bar's and the permission prompt's words to Portuguese, and back", async () => {
    await preferences.save({ language: "pt" });
    await until(() => document.documentElement.lang === "pt-BR");
    await page?.settle();

    permissions.started("app:lang", "lang", "microphone");
    await until(() => document.querySelector('carlos-status-bar [part~="carlos-status-bar-using"]') !== null);
    const dot = document.querySelector('carlos-status-bar [part~="carlos-status-bar-using"]');
    assert.equal(dot?.getAttribute("aria-label"), "Microfone em uso");

    void permissions.request({ site: "https://lang.example/prompt", permission: "camera", front: true });
    await until(() => document.querySelector("carlos-permission-prompt .perm-ask") !== null);
    const ask = document.querySelector("carlos-permission-prompt .perm-ask")?.textContent ?? "";
    assert.match(ask, /quer usar a câmera/);
    const refuse = document.querySelector('carlos-permission-prompt [data-choice="refuse"]')?.textContent ?? "";
    assert.match(refuse, /Não permitir/);
    await permissions.answer("dismiss");

    await preferences.save({ language: "en" });
    await until(() => document.documentElement.lang === "en");
    await page?.settle();
    await until(() => document.querySelector('carlos-status-bar [part~="carlos-status-bar-using"]')?.getAttribute("aria-label") === "Microphone in use");
    permissions.stopped("app:lang", "microphone");
  });
});
