import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { openPage } from "@lightstart/app/web/test";
import { demoStores } from "./fixtures/demo-worker.js";
import manifest from "../.light/app.js";
import language from "../src/controllers/language.js";
import keyboard from "../src/controllers/keyboard.js";
import onboarding from "../src/controllers/onboarding.js";
import preferences from "../src/controllers/preferences.js";

/** @type {Awaited<ReturnType<typeof openPage>> | null} */
let page = null;

const opened = () => {
  if (page === null) throw new Error("the page is not open");
  return page;
};

/** @param {() => boolean} check @param {number} [timeout] */
const until = async (check, timeout = 6000) => {
  const end = Date.now() + timeout;
  for (;;) {
    if (check()) return;
    if (Date.now() >= end) throw new Error("timed out waiting");
    await new Promise((resolve) => setTimeout(resolve, 20));
  }
};

/** @param {string} text @returns {HTMLButtonElement} */
const button = (text) => {
  const found = [...document.querySelectorAll('carlos-onboarding .onboarding-step[data-step="hello"] button')].find((one) => one.textContent?.trim() === text);
  if (!(found instanceof HTMLButtonElement)) throw new Error("no button " + text);
  return found;
};

describe("The first-use setup's language", () => {
  before(async () => {
    page = await openPage(manifest, { args: { backend: "demo", onboarding: true, boot: "fast", mode: "phone" }, stores: demoStores() });
    await until(() => onboarding.shown.value && onboarding.step.value === 0);
    await opened().settle();
  });

  after(async () => {
    await page?.stop();
  });

  it("offers the language on the first screen and switches the setup's words at once", async () => {
    button("Português (Brasil)").click();
    await until(() => language.current.value === "pt");
    await opened().settle();
    assert.equal(onboarding.step.value, 0);
    assert.equal(preferences.saved.value?.language, "pt");
    const lead = document.querySelector('carlos-onboarding .onboarding-step[data-step="hello"] .onboarding-lead');
    assert.equal(lead?.textContent, "Vamos deixar este celular com a sua cara.");
    assert.ok(button("Português (Brasil)").classList.contains("on"), "the choice shows as chosen");
    assert.equal(document.querySelector('carlos-onboarding .onboarding-primary')?.textContent, "Começar");
  });

  it("brings the keyboard up for the person's name", async () => {
    onboarding.nextStep();
    await until(() => onboarding.step.value === 1);
    await opened().settle();
    const step = document.querySelector('carlos-onboarding .onboarding-step[data-step="you"]');
    const field = step?.querySelector("input");
    if (!(field instanceof HTMLInputElement)) throw new Error("no name field");
    field.focus();
    await until(() => keyboard.shown.value);
    await opened().settle();
    assert.equal(document.body.classList.contains("keyboard-open"), true, "the page makes room for the keyboard");
  });
});
