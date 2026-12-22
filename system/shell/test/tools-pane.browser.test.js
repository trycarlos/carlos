import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { openPage } from "@lightstart/app/web/test";
import { demoLocked, demoStores } from "./fixtures/demo-worker.js";
import manifest from "../.light/app.js";
import browser from "../src/controllers/browser.js";
import carlos from "../src/controllers/carlos.js";
import lock from "../src/controllers/lock.js";
import system from "../src/controllers/system.js";
import tools from "../src/controllers/tools.js";
import windows from "../src/controllers/windows.js";

/** @import { WebMcpTool } from "../../backend/contract.ts" */

/** @type {Awaited<ReturnType<typeof openPage>> | null} */
let page = null;

const opened = () => {
  if (page === null) throw new Error("the page is not open");
  return page;
};

/** @param {() => boolean} done @param {number} [timeout] @returns {Promise<void>} */
const until = async (done, timeout = 4000) => {
  const end = Date.now() + timeout;
  while (!done()) {
    if (Date.now() >= end) throw new Error("the page did not get there in time");
    await new Promise((resolve) => setTimeout(resolve, 20));
  }
};

/** @type {WebMcpTool} */
const check = {
  frame: "s1/f1",
  tag: "largo-tag",
  owner: { kind: "site", id: "", origin: "https://largo.rio" },
  name: "check_availability",
  title: "Check availability",
  description: "Which times have a free table, for a date and a party size.",
  inputSchema: {
    type: "object",
    properties: {
      date: { type: "string", description: "The day to look at" },
      people: { type: "integer" },
    },
    required: ["date"],
  },
  outputSchema: null,
  annotations: { readOnly: true, consequential: false, untrustedContent: false },
};

/** @type {WebMcpTool} */
const book = {
  ...check,
  name: "book_table",
  title: "Book a table",
  description: "Reserve a table and send the confirmation by SMS.",
  inputSchema: { type: "object", properties: { time: { type: "string" } }, required: ["time"] },
  annotations: { readOnly: false, consequential: true, untrustedContent: false },
};

describe("the tools pane, on the demo backend", () => {
  /** @type {unknown} */
  let sentInput = null;
  const originalRun = tools.run.bind(tools);

  before(async () => {
    page = await openPage(manifest, { args: { backend: "demo", setup: "skip", boot: "fast" }, stores: demoStores() });
    system.width.value = 390;
    windows.open("browser");
    await opened().find("carlos-app-browser");
    const tab = browser.createTab("https://largo.rio/");
    await opened().settle();
    tools.register("tab", tab.id, "largo-tag");
    tools.all.value = [check, book];
  });

  after(async () => {
    tools.run = originalRun;
    tools.closePane();
    await page?.stop();
    page = null;
  });

  it("lists the site's tools, opens a form, runs it and shows a row", async () => {
    tools.openPane();
    await opened().find("carlos-tools-pane .tpane");
    await opened().shows("A website, not carlOS · 2 tools");
    await opened().shows("Check availability");
    await opened().shows("Changes something · asks you first");

    const row = [...document.querySelectorAll("carlos-tools-pane .tool")].find((entry) => entry.textContent?.includes("Check availability"));
    if (!(row instanceof HTMLElement)) throw new Error("Check availability is not in the list");
    row.click();
    await opened().find("carlos-tools-pane .ff lc-input input");
    await opened().shows("Required");
    await opened().shows("Runs on largo.rio.");

    const field = /** @type {HTMLInputElement} */ (await opened().find("carlos-tools-pane .ff lc-input input"));
    field.value = "Tomorrow";
    field.dispatchEvent(new Event("input", { bubbles: true, composed: true }));
    await until(() => tools.values.value["date"] === "Tomorrow");

    tools.run = async (_tool, input) => {
      sentInput = input;
      return { status: "completed", output: JSON.stringify({ time: "20:00", table: "Terrace" }), error: "" };
    };
    const solid = /** @type {HTMLElement} */ (await opened().find("carlos-tools-pane .pfoot .solid"));
    solid.click();
    await until(() => tools.answer.value !== null);
    await opened().settle();
    assert.deepEqual(sentInput, { date: "Tomorrow" });

    const answerRow = await opened().find("carlos-tools-pane .rrow");
    assert.match(answerRow.textContent ?? "", /Time/);
    assert.match(answerRow.textContent ?? "", /20:00/);
    await opened().shows("20:00");
  });

  it("records what ran per owner, newest first, and shows the last three in the pane", async () => {
    tools.run = originalRun;
    tools.closePane();
    await opened().settle();

    const owner = { kind: "site", id: "", origin: "https://largo.rio" };
    const recorded = tools.ranFor(owner);
    assert.equal(recorded[0]?.by, "you");
    assert.equal(recorded[0]?.summary, "Time: 20:00");

    tools.record({ owner, tool: "book_table", by: "carlos", summary: "Table booked" });
    await new Promise((resolve) => setTimeout(resolve, 2));
    tools.record({ owner: "https://largo.rio", tool: "check_availability", by: "you", summary: "Time: 21:00" });

    const entries = tools.ranFor(owner);
    assert.equal(entries[0]?.summary, "Time: 21:00");
    assert.equal(entries[1]?.summary, "Table booked");
    assert.equal(entries[2]?.summary, "Time: 20:00");
    assert.match(localStorage.getItem("carlos-tools-ran") ?? "", /Time: 21:00/);

    const many = "https://many.example";
    for (let index = 0; index < 55; index += 1) tools.record({ owner: many, tool: "x", by: "you", summary: "run " + String(index) });
    assert.equal(tools.ranFor(many).length, 50);
    assert.equal(tools.ranFor(many)[0]?.summary, "run 54");

    tools.openPane();
    await opened().find("carlos-tools-pane .tpane");
    await opened().shows("What ran here");
    await opened().shows("Time: 21:00");
    await opened().shows("Table booked");
    await opened().shows("Time: 20:00");
    await opened().shows("You");
    await opened().shows("Carlos");
  });

  it("is carlOS's own pane at home and runs its built-in device tools", async () => {
    tools.run = originalRun;
    tools.closePane();
    windows.minimizeAll();
    await opened().settle();
    assert.equal(windows.front.value, null);

    /** @type {{ action: string, payload: unknown }[]} */
    const calls = [];
    /** @type {import("@carlos/ai").Environment} */
    const stub = {
      act: async (action, payload) => {
        calls.push({ action, payload });
        return { ok: true };
      },
      contacts: async () => [],
      apps: async () => [],
      openApp: async () => {},
      readings: async () => ({ brightness: { level: 60 } }),
    };
    const previousEnv = carlos._env;
    carlos.use({ env: stub });
    try {
      tools.openPane();
      await opened().find("carlos-tools-pane .tpane");
      await opened().shows("carlOS");
      await opened().shows("This phone's controls");
      for (const title of ["Brightness", "Volume", "Mute", "Wi-Fi", "Mobile data", "Airplane mode", "Ad and tracker blocking", "This phone's status"]) {
        await opened().shows(title);
      }

      const row = [...document.querySelectorAll("carlos-tools-pane .tool")].find((entry) => entry.textContent?.includes("Brightness"));
      if (!(row instanceof HTMLElement)) throw new Error("Brightness is not in the home pane");
      row.click();
      await opened().find("carlos-tools-pane .ff lc-input input");
      const field = /** @type {HTMLInputElement} */ (await opened().find("carlos-tools-pane .ff lc-input input"));
      field.value = "75";
      field.dispatchEvent(new Event("input", { bubbles: true, composed: true }));
      await until(() => tools.values.value["level"] === "75");

      const solid = /** @type {HTMLElement} */ (await opened().find("carlos-tools-pane .pfoot .solid"));
      solid.click();
      await until(() => tools.answer.value !== null);
      await opened().settle();
      assert.equal(tools.answer.value?.result.output, "Brightness set to 75%.");
      assert.deepEqual(calls.find((call) => call.action === "device.setBrightness")?.payload, { level: 75 });
      await opened().shows("Brightness set to 75%.");
    } finally {
      carlos._env = previousEnv;
    }
  });

  it("lays the shell's own strip over the right edge on a phone, and a swipe from it opens the pane", async () => {
    tools.closePane();
    const wasLocked = lock.locked.value;
    await lock.unlock();
    try {
      windows.open("browser");
      await opened().find("carlos-app-browser");
      const strip = await opened().find("carlos-tools-handle .tools-edge");
      const y = Math.round(innerHeight / 2);
      /** @param {string} type @param {number} at */
      const pointer = (type, at) => strip.dispatchEvent(new PointerEvent(type, { bubbles: true, composed: true, isPrimary: true, button: 0, pointerType: "touch", clientX: at, clientY: y }));
      pointer("pointerdown", innerWidth - 4);
      for (let at = innerWidth - 4; at >= Math.round(innerWidth * 0.4); at -= 24) pointer("pointermove", at);
      pointer("pointerup", Math.round(innerWidth * 0.4));
      await until(() => tools.paneOpen.value);
      await opened().settle();
      assert.equal(document.querySelector("carlos-tools-handle .tools-edge"), null, "the strip steps aside while the pane is open");
      tools.closePane();
      await opened().find("carlos-tools-handle .tools-edge");
      await demoLocked(true);
      await until(() => lock.locked.value);
      await opened().settle();
      assert.equal(document.querySelector("carlos-tools-handle .tools-edge"), null, "and while the phone is locked");
    } finally {
      tools.closePane();
      if (wasLocked) await demoLocked(true);
      else await lock.unlock();
    }
  });
});
