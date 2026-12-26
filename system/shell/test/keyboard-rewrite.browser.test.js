import assert from "node:assert/strict";
import { after, before, beforeEach, describe, it } from "node:test";
import { openPage } from "@lightstart/app/web/test";
import { demoStores } from "./fixtures/demo-worker.js";
import manifest from "../.light/app.js";
import assist from "../src/controllers/keyboard-assist.js";
import keyboard from "../src/controllers/keyboard.js";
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

describe("Carlos's rewrite in the keyboard", () => {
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
    field.id = "keyboard-rewrite-test-field";
    document.body.append(field);
    await opened().settle();
  });

  after(async () => {
    field?.remove();
    await page?.stop();
  });

  beforeEach(async () => {
    assist.dismiss();
    await focusField("");
  });

  it("opens from the Carlos tool", async () => {
    const fake = await fakeAssist();
    await focusField("oi ana, voce vem?");
    await until(() => keyboardElement().querySelector('[data-tool="carlos"]') !== null);
    await tap(inKeyboard('[data-tool="carlos"]'));
    const bar = inKeyboard(".rewrite");
    const buttons = [...bar.querySelectorAll("button")];
    assert.equal(buttons.length, 5);
    assert.ok(buttons[0]?.classList.contains("rewrite-back"));
    assert.deepEqual(
      buttons.slice(1).map((button) => button.getAttribute("data-rewrite")),
      ["fix", "shorter", "friendlier", "formal"],
    );
    assert.ok(inKeyboard('[data-rewrite="fix"]').classList.contains("on"));
    assert.equal(keyboardElement().querySelector("button.key"), null);
    assert.equal(keyboardElement().querySelector(".tools"), null);
    assert.ok(inKeyboard(".panel .panel-wait") !== null);
    const ask = await waitAsk(fake);
    ask.resolve("Oi, Ana. Você vem?");
    await until(() => keyboardElement().querySelector(".panel .panel-proposal") !== null);
    assert.equal(inKeyboard(".panel .panel-proposal").textContent, "Oi, Ana. Você vem?");
    assert.ok(inKeyboard('.panel [data-assist="keep"]') !== null);
    assert.ok(inKeyboard('.panel [data-assist="use"]') !== null);
    assist.dismiss();
  });

  it("keeps the keyboard's height", async () => {
    const fake = await fakeAssist();
    await focusField("oi ana, voce vem?");
    await until(() => keyboardElement().querySelector('[data-tool="carlos"]') !== null);
    const before = keyboardElement().getBoundingClientRect().height;
    await tap(inKeyboard('[data-tool="carlos"]'));
    await until(() => keyboardElement().querySelector(".panel") !== null);
    const ask = await waitAsk(fake);
    ask.resolve("Oi, Ana. Você vem?");
    await until(() => keyboardElement().querySelector(".panel .panel-proposal") !== null);
    const during = keyboardElement().getBoundingClientRect().height;
    assert.ok(Math.abs(during - before) <= 0.5, "height " + during + " vs " + before);
    assist.dismiss();
  });

  it("takes the rewrite", async () => {
    const fake = await fakeAssist();
    await focusField("oi ana, voce vem?");
    await until(() => keyboardElement().querySelector('[data-tool="carlos"]') !== null);
    await tap(inKeyboard('[data-tool="carlos"]'));
    const ask = await waitAsk(fake);
    ask.resolve("Oi, Ana. Você vem?");
    await until(() => keyboardElement().querySelector('.panel [data-assist="use"]') !== null);
    await tap(inKeyboard('[data-assist="use"]'));
    await until(() => input().value === "Oi, Ana. Você vem?");
    await until(() => keyboardElement().querySelector("button.key") !== null);
    assert.equal(keyboardElement().querySelector(".panel"), null);
    assist.dismiss();
  });

  it("keeps the person's text", async () => {
    const fake = await fakeAssist();
    await focusField("oi ana, voce vem?");
    await until(() => keyboardElement().querySelector('[data-tool="carlos"]') !== null);
    await tap(inKeyboard('[data-tool="carlos"]'));
    let ask = await waitAsk(fake);
    ask.resolve("Oi, Ana. Você vem?");
    await until(() => keyboardElement().querySelector('.panel [data-assist="keep"]') !== null);
    await tap(inKeyboard('.panel [data-assist="keep"]'));
    await until(() => keyboardElement().querySelector("button.key") !== null);
    assert.equal(input().value, "oi ana, voce vem?");
    assert.equal(keyboardElement().querySelector(".panel"), null);
    await tap(inKeyboard('[data-tool="carlos"]'));
    ask = await waitAsk(fake, 2);
    ask.resolve("Oi, Ana. Você vem?");
    await until(() => keyboardElement().querySelector(".rewrite-back") !== null);
    await tap(inKeyboard(".rewrite-back"));
    await until(() => keyboardElement().querySelector("button.key") !== null);
    assert.equal(input().value, "oi ana, voce vem?");
    assert.equal(keyboardElement().querySelector(".panel"), null);
    assist.dismiss();
  });

  it("rewrites another way", async () => {
    const fake = await fakeAssist();
    await focusField("oi ana, voce vem?");
    await until(() => keyboardElement().querySelector('[data-tool="carlos"]') !== null);
    await tap(inKeyboard('[data-tool="carlos"]'));
    let ask = await waitAsk(fake);
    ask.resolve("Oi, Ana. Você vem?");
    await until(() => keyboardElement().querySelector(".panel .panel-proposal") !== null);
    await tap(inKeyboard('[data-rewrite="shorter"]'));
    await until(() => inKeyboard('[data-rewrite="shorter"]').classList.contains("on"));
    assert.ok(!inKeyboard('[data-rewrite="fix"]').classList.contains("on"));
    await until(() => keyboardElement().querySelector(".panel .panel-wait") !== null);
    ask = await waitAsk(fake, 2);
    ask.resolve("Oi, Ana?");
    await until(() => keyboardElement().querySelector(".panel .panel-proposal")?.textContent === "Oi, Ana?");
    assert.equal(inKeyboard(".panel .panel-proposal").textContent, "Oi, Ana?");
    assist.dismiss();
  });

  it("says what went wrong", async () => {
    const fake = await fakeAssist();
    await focusField("oi ana, voce vem?");
    await until(() => keyboardElement().querySelector('[data-tool="carlos"]') !== null);
    await tap(inKeyboard('[data-tool="carlos"]'));
    let ask = await waitAsk(fake);
    ask.reject(new Error("The AI host could not be reached: x"));
    await until(() => keyboardElement().querySelector(".panel .panel-problem") !== null);
    assert.equal(inKeyboard(".panel .panel-problem").textContent, "Carlos couldn't answer.");
    assert.equal(inKeyboard(".panel .panel-detail").textContent, "The AI host could not be reached: x");
    await until(() => keyboardElement().querySelector('[data-assist="again"]') !== null);
    await tap(inKeyboard('[data-assist="again"]'));
    ask = await waitAsk(fake, 2);
    ask.resolve("Oi, Ana. Você vem?");
    await until(() => keyboardElement().querySelector(".panel .panel-proposal")?.textContent === "Oi, Ana. Você vem?");
    assist.dismiss();
    await focusField("");
    await until(() => keyboardElement().querySelector('[data-tool="carlos"]') !== null);
    await tap(inKeyboard('[data-tool="carlos"]'));
    await until(() => keyboardElement().querySelector(".panel .panel-problem") !== null);
    assert.equal(inKeyboard(".panel .panel-problem").textContent, "There is nothing to rewrite yet.");
    assert.equal(keyboardElement().querySelector('[data-assist="again"]'), null);
    assert.equal(keyboardElement().querySelector('[data-assist="use"]'), null);
    assist.dismiss();
  });

  it("offers nothing to take when nothing changes", async () => {
    const fake = await fakeAssist();
    await focusField("oi ana");
    await until(() => keyboardElement().querySelector('[data-tool="carlos"]') !== null);
    await tap(inKeyboard('[data-tool="carlos"]'));
    const ask = await waitAsk(fake);
    ask.resolve("oi ana");
    await until(() => keyboardElement().querySelector(".panel .panel-note") !== null);
    assert.equal(keyboardElement().querySelector('[data-assist="use"]'), null);
    assist.dismiss();
  });

  it("leaves the focus in the field", async () => {
    const fake = await fakeAssist();
    await focusField("oi ana, voce vem?");
    await until(() => keyboardElement().querySelector('[data-tool="carlos"]') !== null);
    await tap(inKeyboard('[data-tool="carlos"]'));
    let ask = await waitAsk(fake);
    ask.resolve("Oi, Ana. Você vem?");
    await until(() => keyboardElement().querySelector(".panel .panel-proposal") !== null);
    await tap(inKeyboard('[data-rewrite="shorter"]'));
    ask = await waitAsk(fake, 2);
    ask.resolve("Oi, Ana?");
    await until(() => keyboardElement().querySelector(".panel .panel-proposal")?.textContent === "Oi, Ana?");
    await tap(inKeyboard('.panel [data-assist="keep"]'));
    await until(() => keyboardElement().querySelector("button.key") !== null);
    assert.equal(document.activeElement, input());
    assist.dismiss();
  });

  it("scrolls a long rewrite inside the keyboard", async () => {
    const fake = await fakeAssist();
    await focusField("oi ana");
    await until(() => keyboardElement().querySelector('[data-tool="carlos"]') !== null);
    await tap(inKeyboard('[data-tool="carlos"]'));
    const ask = await waitAsk(fake);
    ask.resolve(Array.from({ length: 40 }, (_, index) => "Line " + String(index)).join("\n"));
    await until(() => keyboardElement().querySelector(".panel .panel-proposal") !== null);
    await opened().settle();
    const text = inKeyboard(".panel-text");
    assert.ok(text.scrollHeight > text.clientHeight, "text scrolls");
    const buttons = inKeyboard(".panel-buttons").getBoundingClientRect();
    assert.ok(buttons.bottom <= keyboardElement().getBoundingClientRect().bottom + 0.5);
    assist.dismiss();
  });

  it("hides Carlos in a password field", async () => {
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
      assert.equal(keyboardElement().querySelector('[data-tool="carlos"]'), null);
    } finally {
      box.remove();
    }
    assist.dismiss();
  });
});
