import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { openPage } from "@lightstart/app/web/test";
import manifest from "../.light/app.js";
import coach from "../src/controllers/delivery.js";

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
    await new Promise((resolve) => setTimeout(resolve, 25));
  }
};

const stubMicrophone = () => {
  const Context = /** @type {typeof AudioContext} */ (Reflect.get(globalThis, "AudioContext"));
  const context = new Context();
  const destination = context.createMediaStreamDestination();
  const oscillator = context.createOscillator();
  oscillator.connect(destination);
  oscillator.start();
  Object.defineProperty(navigator.mediaDevices, "getUserMedia", {
    configurable: true,
    value: async () => destination.stream,
  });
};

describe("Coach in a tab", () => {
  before(async () => {
    page = await openPage(manifest, { path: "/", seed: true });
    await until(() => coach.takes.length >= 2);
  });

  after(async () => {
    await page?.stop();
  });

  it("opens the demo with the home's drill and takes", async () => {
    await opened().shows("Today's drill");
    await opened().shows("Last take");
    assert.equal(coach.takes.length >= 2, true);
  });

  it("opens a take and shows its metrics", async () => {
    await opened().navigate("/take/take_paraty_weekend");
    const pace = await opened().find('[data-metric="pace"]');
    assert.match(pace.textContent ?? "", /wpm/);
    const fillers = await opened().find('[data-metric="fillers"]');
    assert.ok(fillers.textContent !== null && fillers.textContent.trim().length > 0);
    await opened().shows("Transcript");
  });

  it("saves a new script and opens its practice page", async () => {
    await opened().navigate("/script/new");
    const title = await opened().find("delivery-script-editor input.dl-input");
    assert.ok(title instanceof HTMLInputElement);
    title.value = "Morning pitch";
    title.dispatchEvent(new Event("input", { bubbles: true }));
    const body = await opened().find("delivery-script-editor textarea.dl-textarea");
    assert.ok(body instanceof HTMLTextAreaElement);
    body.value = "Say this out loud in one breath.";
    body.dispatchEvent(new Event("input", { bubbles: true }));
    await new Promise((resolve) => setTimeout(resolve, 25));
    const save = [...document.querySelectorAll("delivery-script-editor button")].find((one) => one.textContent?.includes("Save and practice"));
    assert.ok(save instanceof HTMLButtonElement);
    save.click();
    await opened().find("delivery-drill");
    await opened().shows("Morning pitch");
    await opened().shows("Say this out loud in one breath.");
    assert.equal(opened().text().includes("Drill not found"), false);
  });

  it("starts and stops a recording", async () => {
    stubMicrophone();
    const before = coach.takes.length;
    const seen = new Set(coach.takes.map((take) => take.id));
    await opened().navigate("/drill/hook-cold-open");
    const record = await opened().find(".dl-record");
    record.click();
    await until(() => document.querySelector(".dl-record.on") !== null);
    /** @type {HTMLElement} */ (document.querySelector(".dl-record")).click();
    await until(() => coach.takes.length > before, 10000);
    const fresh = coach.takes.find((take) => !seen.has(take.id));
    assert.ok(fresh, "a new take was kept");
    assert.ok(fresh?.audioPath, "the take kept its sound path");
    assert.equal(fresh?.drillId, "hook-cold-open");
  });
});
