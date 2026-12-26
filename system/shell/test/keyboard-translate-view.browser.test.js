import assert from "node:assert/strict";
import { after, before, beforeEach, describe, it } from "node:test";
import { openPage } from "@lightstart/app/web/test";
import { t } from "@lightstart/i18n";
import { demoStores } from "./fixtures/demo-worker.js";
import manifest from "../.light/app.js";
import assist from "../src/controllers/keyboard-assist.js";
import keyboard from "../src/controllers/keyboard.js";
import translate from "../src/controllers/keyboard-translate.js";
import lock from "../src/controllers/lock.js";
import system from "../src/controllers/system.js";
import { readWhole, typeInto } from "../src/attach/type.js";

/** @typedef {{ text: string, resolve: (text: string) => void, reject: (error: Error) => void }} AssistAsk */
/** @typedef {{ asks: AssistAsk[], provider: { available: () => Promise<boolean>, converse: (system: string) => Promise<{ ask: (text: string, options?: { signal?: AbortSignal }) => Promise<string>, close: () => Promise<void> }> } }} FakeAssist */

/** @type {Awaited<ReturnType<typeof openPage>> | null} */
let page = null;
/** @type {HTMLInputElement | null} */
let field = null;

const opened = () => {
  if (page === null) throw new Error("the page is not open");
  return page;
};

const input = () => {
  if (field === null) throw new Error("the field is not there");
  return field;
};

/**
 * @param {() => boolean} check
 * @param {number} [timeout]
 * @returns {Promise<void>}
 */
const until = async (check, timeout = 4000) => {
  const end = Date.now() + timeout;
  for (;;) {
    if (check()) return;
    if (Date.now() >= end) throw new Error("timed out waiting");
    await new Promise((resolve) => setTimeout(resolve, 20));
  }
};

/** @returns {HTMLElement} */
const keyboardElement = () => {
  const found = document.querySelector("carlos-keyboard");
  if (!(found instanceof HTMLElement)) throw new Error("no keyboard");
  return found;
};

/** @param {Element} element */
const captureless = (element) => {
  if (element instanceof HTMLElement) {
    element.setPointerCapture = () => undefined;
    element.releasePointerCapture = () => undefined;
    element.hasPointerCapture = () => false;
  }
};

/**
 * @param {EventTarget} target
 * @param {string} type
 * @param {{ x?: number, y?: number, id?: number }} [init]
 */
const point = (target, type, { x = 0, y = 0, id = 1 } = {}) =>
  target.dispatchEvent(new PointerEvent(type, {
    pointerId: id,
    clientX: x,
    clientY: y,
    button: 0,
    pointerType: "touch",
    bubbles: true,
    composed: true,
    cancelable: true,
  }));

/**
 * @param {Element} element
 * @param {number} [id]
 */
const down = (element, id = 1) => {
  const rect = element.getBoundingClientRect();
  const at = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2, id };
  point(element, "pointerdown", at);
  return at;
};

/**
 * @param {Element} element
 * @param {number} [id]
 */
const tap = async (element, id = 1) => {
  const at = down(element, id);
  point(keyboardElement(), "pointerup", at);
  await opened().settle();
};

/** @param {string} value */
const focusField = async (value) => {
  input().blur();
  await opened().settle();
  input().value = value;
  input().setSelectionRange(value.length, value.length);
  input().focus();
  input().dispatchEvent(new Event("input", { bubbles: true }));
  await opened().settle();
  await until(() => keyboard.shown.value && !keyboardElement().hidden);
  keyboard.offers.value = ["", "", ""];
  await opened().settle();
  captureless(keyboardElement());
};

/** @returns {Promise<FakeAssist>} */
const fakeAssist = async () => {
  /** @type {AssistAsk[]} */
  const asks = [];
  /** @type {FakeAssist["provider"]} */
  const provider = {
    available: async () => true,
    converse: async () => ({
      ask: (text, options) => /** @type {Promise<string>} */ (new Promise((resolve, reject) => {
        asks.push({ text, resolve, reject });
        options?.signal?.addEventListener("abort", () => reject(new Error("aborted")));
      })),
      close: async () => undefined,
    }),
  };
  assist.use({ provider });
  await assist.refresh();
  await opened().settle();
  return { asks, provider };
};

/** @param {FakeAssist} fake @param {number} [count] @returns {Promise<AssistAsk>} */
const waitAsk = async (fake, count = 1) => {
  await until(() => fake.asks.length >= count);
  const ask = fake.asks[count - 1];
  if (ask === undefined) throw new Error("no ask");
  return ask;
};

/** @param {Element | null} found @param {string} name @returns {Element} */
const need = (found, name) => {
  if (!(found instanceof Element)) throw new Error("no " + name);
  return found;
};

/** @param {string} selector @returns {Element} */
const inKeyboard = (selector) => need(keyboardElement().querySelector(selector), selector);

const toolsBack = async () => {
  const grid = keyboardElement().querySelector(".sugg [data-tools]");
  if (grid !== null) await tap(grid);
};

describe("translation drawn in the keyboard", () => {
  before(async () => {
    page = await openPage(manifest, { args: { backend: "demo", setup: "skip", boot: "fast", tiles: "dark" }, stores: demoStores() });
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = "/src/styles.css";
    await new Promise((resolve, reject) => {
      link.onload = () => resolve(undefined);
      link.onerror = () => reject(new Error("the page's stylesheet did not load"));
      document.head.append(link);
    });
    keyboard.usePage({
      focus: () => undefined, leave: async () => undefined,
      type: async (op) => typeInto(op),
      read: async (max) => readWhole(max),
    });
    system.width.value = 390;
    lock.unlock();
    field = document.createElement("input");
    field.id = "keyboard-translate-view-test-field";
    document.body.append(field);
    await opened().settle();
    translate.use({ after: 0 });
  });

  after(async () => {
    field?.remove();
    await page?.stop();
  });

  beforeEach(async () => {
    assist.dismiss();
    translate.end();
    await focusField("");
  });

  it("turns on from its tool, and lights it", async () => {
    await fakeAssist();
    await tap(inKeyboard('[data-tool="translate"]'));
    await until(() => translate.on.value);
    const tool = inKeyboard('.tools [data-tool="translate"]');
    assert.ok(tool.classList.contains("on"));
    assert.equal(tool.getAttribute("aria-pressed"), "true");
    const chip = inKeyboard(".line-chip");
    const names = translate.names.value;
    assert.deepEqual([...chip.querySelectorAll("span")].map((one) => one.textContent), [names.from, names.to]);
    assert.equal(inKeyboard(".line-label").textContent, t("keyboard.translate.label", { language: names.from }));
    translate.end();
    assist.dismiss();
  });

  it("shows what is written in the line and the translation in the field", async () => {
    const fake = await fakeAssist();
    await tap(inKeyboard('[data-tool="translate"]'));
    await until(() => translate.on.value);
    keyboard.typeChar("o");
    keyboard.typeChar("i");
    await until(() => keyboardElement().querySelector(".line .line-text")?.textContent === "oi");
    const ask = await waitAsk(fake);
    await until(() => inKeyboard(".line-chip").classList.contains("waiting"));
    ask.resolve("hi");
    await until(() => input().value === "hi" && !inKeyboard(".line-chip").classList.contains("waiting"));
    assert.equal(inKeyboard(".line .line-text").textContent, "oi");
    translate.end();
    assist.dismiss();
  });

  it("swaps the languages from the chip", async () => {
    await fakeAssist();
    await tap(inKeyboard('[data-tool="translate"]'));
    await until(() => translate.on.value);
    const names = translate.names.value;
    await tap(inKeyboard(".line-chip"));
    const spans = [...inKeyboard(".line-chip").querySelectorAll("span")].map((one) => one.textContent);
    assert.deepEqual(spans, [names.to, names.from]);
    translate.end();
    assist.dismiss();
  });

  it("says when a translation did not come, and asks again from the chip", async () => {
    const fake = await fakeAssist();
    await tap(inKeyboard('[data-tool="translate"]'));
    await until(() => translate.on.value);
    keyboard.typeChar("o");
    keyboard.typeChar("i");
    const ask = await waitAsk(fake);
    ask.reject(new Error("no model"));
    await until(() => inKeyboard(".line-chip").classList.contains("failed"));
    const chip = inKeyboard(".line-chip");
    assert.equal(chip.getAttribute("data-translate-retry"), "true");
    assert.equal(chip.textContent, t("keyboard.translate.failed"));
    await tap(chip);
    const again = await waitAsk(fake, 2);
    again.resolve("hi");
    await until(() => input().value === "hi");
    const names = translate.names.value;
    await until(() => {
      const spans = [...inKeyboard(".line-chip").querySelectorAll("span")].map((one) => one.textContent);
      return spans.length === 2 && spans[0] === names.from && spans[1] === names.to;
    });
    assert.ok(!inKeyboard(".line-chip").classList.contains("failed"));
    assert.equal(inKeyboard(".line-chip").classList.contains("waiting"), false);
    translate.end();
    assist.dismiss();
  });

  it("turns off from its tool", async () => {
    await fakeAssist();
    await tap(inKeyboard('[data-tool="translate"]'));
    await until(() => translate.on.value);
    await toolsBack();
    await tap(inKeyboard('[data-tool="translate"]'));
    await until(() => !translate.on.value && keyboardElement().querySelector(".line-chip") === null);
    const tool = inKeyboard('.tools [data-tool="translate"]');
    assert.ok(!tool.classList.contains("on"));
    translate.end();
    assist.dismiss();
  });

  it("gives way to Carlos", async () => {
    const fake = await fakeAssist();
    await tap(inKeyboard('[data-tool="translate"]'));
    await until(() => translate.on.value);
    keyboard.typeChar("o");
    keyboard.typeChar("i");
    const ask = await waitAsk(fake);
    ask.resolve("hi");
    await until(() => input().value === "hi");
    await toolsBack();
    await tap(inKeyboard('[data-tool="carlos"]'));
    await until(() => !translate.on.value);
    await until(() => keyboardElement().querySelector(".panel") !== null);
    const rewrite = await waitAsk(fake, 2);
    assert.ok(rewrite.text.includes("hi"));
    translate.end();
    assist.dismiss();
  });

  it("has no translate tool in a password field", async () => {
    await fakeAssist();
    const box = document.createElement("input");
    box.type = "password";
    document.body.append(box);
    try {
      input().blur();
      await opened().settle();
      box.focus();
      await opened().settle();
      await until(() => keyboard.shown.value && !keyboardElement().hidden);
      captureless(keyboardElement());
      assert.equal(keyboardElement().querySelector('[data-tool="translate"]'), null);
    } finally {
      box.remove();
    }
    translate.end();
    assist.dismiss();
  });

  it("keeps the focus in the field", async () => {
    await fakeAssist();
    await tap(inKeyboard('[data-tool="translate"]'));
    await until(() => translate.on.value);
    await tap(inKeyboard(".line-chip"));
    assert.equal(document.activeElement, input());
    translate.end();
    assist.dismiss();
  });
});
