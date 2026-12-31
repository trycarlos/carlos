import assert from "node:assert/strict";
import { after, before, beforeEach, describe, it } from "node:test";
import { openPage } from "@lightstart/app/web/test";
import { worker } from "@lightstart/app/web/worker";
import { demoStores } from "./fixtures/demo-worker.js";
import manifest from "../.light/app.js";
import keyboard from "../src/controllers/keyboard.js";
import keyboardLook from "../src/controllers/keyboard-look.js";
import lock from "../src/controllers/lock.js";
import system from "../src/controllers/system.js";
import { CARET_STEP, REPEAT_DELAY, VARIANT_DELAY } from "../src/lib/keyboard.js";
import { readWhole, typeCode, typeInto } from "../src/attach/type.js";
import { fieldScript } from "../src/lib/frame.js";
import { createSuggest } from "../src/lib/suggest.js";
import { DEFAULT_LAYOUT } from "../src/lib/keyboard-layout.js";
import windows from "../src/controllers/windows.js";

/** @type {Awaited<ReturnType<typeof openPage>> | null} */
let page = null;
/** @type {HTMLInputElement | null} */
let field = null;
/** @type {Array<[string, unknown]>} */
let calls = [];
let originalRequest = worker.request.bind(worker);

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

/** @param {number} ms */
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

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

/** @param {string} text */
const applyText = (text) => {
  const active = document.activeElement;
  if (!(active instanceof HTMLInputElement || active instanceof HTMLTextAreaElement)) return;
  const start = active.selectionStart ?? active.value.length;
  const end = active.selectionEnd ?? start;
  active.value = active.value.slice(0, start) + text + active.value.slice(end);
  active.setSelectionRange(start + text.length, start + text.length);
  setTimeout(() => active.dispatchEvent(new Event("input", { bubbles: true })), 0);
};

/** @param {string} key */
const applyKey = (key) => {
  const active = document.activeElement;
  if (!(active instanceof HTMLInputElement || active instanceof HTMLTextAreaElement)) return;
  const start = active.selectionStart ?? active.value.length;
  const end = active.selectionEnd ?? start;
  if (key === "Backspace") {
    const at = start === end ? Math.max(0, start - 1) : start;
    active.value = active.value.slice(0, at) + active.value.slice(end);
    active.setSelectionRange(at, at);
  } else if (key === "Enter") {
    active.value = active.value.slice(0, start) + "\n" + active.value.slice(end);
    active.setSelectionRange(start + 1, start + 1);
  } else return;
  setTimeout(() => active.dispatchEvent(new Event("input", { bubbles: true })), 0);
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

/** @param {string} key @returns {Element} */
const keyOf = (key) => {
  const found = keyboardElement().querySelector('[data-key="' + key + '"]');
  if (!(found instanceof Element)) throw new Error("no key " + key);
  return found;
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
  captureless(keyboardElement());
};

/** @param {string} name @returns {unknown[]} */
const recorded = (name) =>
  calls
    .filter(([called]) => called === name)
    .map(([, payload]) => (Array.isArray(payload) ? payload[0] : payload));

describe("the on-screen keyboard, on the demo backend", () => {
  before(async () => {
    originalRequest = worker.request.bind(worker);
    worker.request = (name, payload) => {
      if (name === "insertText") {
        calls.push([name, payload]);
        applyText(String(payload));
        return Promise.resolve(true);
      }
      if (name === "paste") {
        calls.push([name, payload]);
        return Promise.resolve(true);
      }
      if (name === "pressKey") {
        calls.push([name, payload]);
        applyKey(String(payload));
        return Promise.resolve(true);
      }
      if (name === "keyboardLayout") {
        const id = Array.isArray(payload) ? payload[0] : payload;
        if (id === "keyboard-abnt2") return Promise.resolve({ layout: { name: "Português (ABNT2)", letters: ["qwertyuiop", "asdfghjklç", "zxcvbnm"], variants: { a: "áâãà", c: "ç" } }, words: [] });
        if (id === "keyboard-broken") return Promise.resolve({ layout: { name: "Broken", letters: ["qw"] }, words: [] });
        return Promise.resolve(null);
      }
      return originalRequest(name, payload);
    };
    page = await openPage(manifest, { args: { backend: "demo", setup: "skip", boot: "fast", tiles: "dark" }, stores: demoStores() });
    // The shell's own fields are typed in the page itself (attach/type.js): recorded on the way.
    keyboard.usePage({
      focus: () => undefined, leave: async () => undefined,
      type: async (op) => {
        calls.push("text" in op ? ["insertText", op.text] : "move" in op ? ["move", op.move] : ["pressKey", "key" in op ? op.key : op.chord]);
        return typeInto(op);
      },
      read: async (max) => readWhole(max),
    });
    system.width.value = 390;
    lock.unlock();
    field = document.createElement("input");
    field.id = "keyboard-test-field";
    document.body.append(field);
    await opened().settle();
  });

  after(async () => {
    worker.request = originalRequest;
    field?.remove();
    await page?.stop();
  });

  beforeEach(async () => {
    calls = [];
    keyboard.offers.value = ["", "", ""];
    await focusField("m");
  });

  it("types a letter into the focused field", async () => {
    await tap(keyOf("char:a"));
    await until(() => recorded("insertText").includes("a"));
    await until(() => input().value === "ma");
    assert.equal(document.activeElement, input());
  });

  it("types a capital after shift", async () => {
    await tap(keyOf("action:shift"));
    assert.equal(keyboard.shift.value, "once");
    await tap(keyOf("char:b"));
    await until(() => recorded("insertText").includes("B"));
    await until(() => input().value === "mB");
    assert.equal(document.activeElement, input());
  });

  it("deletes with Backspace, and repeats while it is held", async () => {
    await focusField("ma");
    await tap(keyOf("action:backspace"));
    await until(() => input().value === "m");
    assert.deepEqual(recorded("pressKey"), ["Backspace"]);
    calls = [];
    const at = down(keyOf("action:backspace"), 2);
    try {
      await wait(REPEAT_DELAY + 220);
      assert.ok(recorded("pressKey").length >= 3, "the key kept repeating");
    } finally {
      point(keyboardElement(), "pointerup", at);
    }
    await opened().settle();
    assert.equal(document.activeElement, input());
  });

  it("shows the accents of a held letter and types the one chosen", async () => {
    const at = down(keyOf("char:a"), 3);
    await until(() => keyboardElement().querySelector('.variants .variant[data-char="á"]') !== null, VARIANT_DELAY + 3000);
    const variant = keyboardElement().querySelector('.variants .variant[data-char="á"]');
    assert.ok(variant instanceof Element);
    const rect = variant.getBoundingClientRect();
    const over = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2, id: at.id };
    point(keyboardElement(), "pointermove", over);
    await opened().settle();
    point(keyboardElement(), "pointerup", over);
    await until(() => recorded("insertText").includes("á"));
    await until(() => input().value === "má");
    assert.equal(document.activeElement, input());
  });

  it("takes a long-press choice from where the finger lifts, with no move before it", async () => {
    const at = down(keyOf("char:a"), 5);
    await until(() => keyboardElement().querySelector('.variants .variant[data-char="á"]') !== null, VARIANT_DELAY + 3000);
    const variant = keyboardElement().querySelector('.variants .variant[data-char="á"]');
    assert.ok(variant instanceof Element);
    const rect = variant.getBoundingClientRect();
    const release = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2, id: at.id };
    point(keyboardElement(), "pointerup", release);
    await until(() => recorded("insertText").includes("á"));
    await until(() => input().value === "má");
    assert.equal(document.activeElement, input());
  });

  it("keeps two fingers' presses apart", async () => {
    const first = down(keyOf("char:a"), 6);
    const second = down(keyOf("char:b"), 7);
    await until(() => recorded("insertText").includes("a"));
    await until(() => input().value === "ma");
    point(keyboardElement(), "pointerup", second);
    await until(() => recorded("insertText").includes("b"));
    await until(() => input().value === "mab");
    point(keyboardElement(), "pointerup", first);
    await opened().settle();
    assert.deepEqual(recorded("insertText"), ["a", "b"]);
    assert.equal(input().value, "mab");
    assert.equal(document.activeElement, input());
  });

  it("switches to the numbers and symbols layer and back", async () => {
    await tap(keyOf("action:layer"));
    assert.equal(keyboard.layer.value, "symbols");
    await opened().settle();
    assert.ok(keyboardElement().querySelector('[data-key="char:1"]') !== null);
    await tap(keyOf("action:layer"));
    assert.equal(keyboard.layer.value, "letters");
    await opened().settle();
    assert.ok(keyboardElement().querySelector('[data-key="char:a"]') !== null);
  });

  it("types a suggestion tapped in the strip", async () => {
    await focusField("");
    await tap(keyOf("char:h"));
    await tap(keyOf("char:e"));
    await tap(keyOf("char:l"));
    await until(() => input().value === "Hel");
    keyboard.offers.value = ["held", "hello", "help"];
    await opened().settle();
    const offer = [...keyboardElement().querySelectorAll(".sugg button")].find((button) => button.textContent === "hello");
    assert.ok(offer instanceof Element);
    const at = down(offer, 4);
    point(keyboardElement(), "pointerup", at);
    await until(() => recorded("insertText").includes("hello "));
    assert.equal(recorded("pressKey").length, 0);
    assert.equal(document.activeElement, input());
  });

  it("takes a suggestion as one edit", async () => {
    await focusField("");
    for (const key of ["char:h", "char:e", "char:l"]) await tap(keyOf(key));
    await until(() => input().value === "Hel");
    keyboard.offers.value = ["held", "hello", "help"];
    await opened().settle();
    let inputs = 0;
    const count = () => {
      inputs += 1;
    };
    input().addEventListener("input", count);
    try {
      const offer = [...keyboardElement().querySelectorAll(".sugg button")].find((button) => button.textContent === "hello");
      assert.ok(offer instanceof Element);
      const at = down(offer, 4);
      point(keyboardElement(), "pointerup", at);
      await until(() => input().value === "hello ");
      assert.equal(inputs, 1);
    } finally {
      input().removeEventListener("input", count);
    }
  });

  it("locks the capitals on a second tap of shift, however slow, until shift is tapped again", async () => {
    await focusField("m");
    await tap(keyOf("action:shift"));
    await wait(600);
    await tap(keyOf("action:shift"));
    assert.equal(keyboard.shift.value, "lock");
    await tap(keyOf("char:a"));
    await tap(keyOf("char:b"));
    await until(() => input().value === "mAB");
    assert.equal(keyboard.shift.value, "lock");
    await tap(keyOf("action:shift"));
    assert.equal(keyboard.shift.value, "off");
  });

  it("keeps the capitals locked through the numbers and back, as a password wants", async () => {
    await focusField("x");
    await tap(keyOf("action:shift"));
    await tap(keyOf("action:shift"));
    await tap(keyOf("char:a"));
    await tap(keyOf("action:layer"));
    await opened().settle();
    await tap(keyOf("char:1"));
    await tap(keyOf("action:layer"));
    await opened().settle();
    await tap(keyOf("char:b"));
    await until(() => input().value === "xA1B");
    assert.equal(keyboard.shift.value, "lock");
    await tap(keyOf("action:shift"));
    assert.equal(keyboard.shift.value, "off");
  });

  /**
   * A field of its own, focused, for what it asks of the keyboard.
   * @param {Record<string, string>} attributes
   * @returns {Promise<HTMLInputElement>}
   */
  const ownField = async (attributes) => {
    input().blur();
    await opened().settle();
    const box = document.createElement("input");
    for (const [name, value] of Object.entries(attributes)) box.setAttribute(name, value);
    document.body.append(box);
    box.focus();
    await opened().settle();
    await until(() => keyboard.shown.value && !keyboardElement().hidden);
    captureless(keyboardElement());
    return box;
  };

  it("opens a number field on the pad, types its digits, and goes to the letters from it", async () => {
    const box = await ownField({ type: "number" });
    assert.equal(keyboard.layer.value, "pad");
    await opened().settle();
    await tap(keyOf("char:4"));
    await tap(keyOf("char:2"));
    await until(() => box.value === "42");
    await tap(keyOf("action:layer"));
    assert.equal(keyboard.layer.value, "letters");
    box.remove();
  });

  it("gives a phone number the pad with +", async () => {
    const box = await ownField({ type: "tel" });
    await opened().settle();
    await tap(keyOf("char:+"));
    await tap(keyOf("char:5"));
    await until(() => box.value === "+5");
    box.remove();
  });

  it("suggests and learns nothing in a password, and starts it without a capital", async () => {
    const box = await ownField({ type: "password" });
    assert.equal(keyboard.shift.value, "off");
    for (const key of ["char:h", "char:e", "char:l"]) await tap(keyOf(key));
    await until(() => box.value === "hel");
    assert.deepEqual(keyboard.offers.value, ["", "", ""]);
    box.remove();
  });

  it("gives an email address @ and a web address / beside the space bar", async () => {
    const email = await ownField({ type: "email" });
    await opened().settle();
    await tap(keyOf("char:@"));
    await until(() => email.value === "@");
    email.remove();
    const url = await ownField({ type: "url" });
    await opened().settle();
    await tap(keyOf("char:/"));
    await until(() => url.value === "/");
    url.remove();
  });

  it("labels Enter as the field asks", async () => {
    const box = await ownField({ enterkeyhint: "send" });
    await opened().settle();
    const enter = keyOf("action:enter");
    assert.equal(enter.textContent?.trim(), "Send");
    box.remove();
    const search = await ownField({ type: "search" });
    await opened().settle();
    assert.equal(keyOf("action:enter").textContent?.trim(), "Search");
    search.remove();
  });

  it("takes what a frame says of its field: a phone number on the pad", async () => {
    keyboard.frameField(true, { focus: () => undefined, leave: async () => undefined, type: async () => [true] }, { type: "tel" });
    await opened().settle();
    assert.equal(keyboard.layer.value, "pad");
    assert.equal(keyboard.padKey.value, "+");
    keyboard.fieldLeft();
  });

  it("shows a chosen keyboard package in its frame, and its own keys again when it never draws", async () => {
    await focusField("m");
    /** @type {import("../../backend/contract.ts").App} */
    const missing = { id: "keyboard-missing", kind: "keyboard", name: "Missing", description: "", icon: { name: "", url: "", file: "", text: "", ink: false }, color: "", categories: [], layouts: ["phone"], entry: "/test/fixtures/keyboard-missing/index.html", window: null, adapter: null, uses: [], version: "1.0.0", lock: null, home: null, keyboard: { api: 1, mode: "frame", layout: "", preview: "" }, source: "catalogue", tested: [] };
    keyboardLook.keyboardLooks.mutate(() => [missing]);
    await keyboardLook.setLook("keyboard-missing");
    await until(() => document.querySelector("carlos-keyboard-package iframe") !== null);
    assert.equal(document.querySelector('carlos-keyboard button[data-base="a"]'), null, "the package's frame stands where the keys were");
    await until(() => keyboardLook.failedId.value === "keyboard-missing", 6000);
    await until(() => document.querySelector('carlos-keyboard button[data-base="a"]') !== null);
    await keyboardLook.setLook("");
    await opened().settle();
  });

  it("types a space at a tap on the space bar, and moves the caret along a slide on it instead", async () => {
    await focusField("hello");
    await tap(keyOf("action:space"));
    await until(() => input().value === "hello ");
    await focusField("hello");
    const at = down(keyOf("action:space"));
    point(keyboardElement(), "pointermove", { x: at.x - CARET_STEP * 2 - 2, y: at.y, id: at.id });
    point(keyboardElement(), "pointerup", { x: at.x - CARET_STEP * 2 - 2, y: at.y, id: at.id });
    await until(() => input().selectionStart === 3);
    assert.equal(input().value, "hello", "a slide types no space");
    await tap(keyOf("char:x"));
    await until(() => input().value === "helxlo");
  });

  it("puts a word's accents back at the space, and a Backspace right after takes them away", async () => {
    const lists = { pt: "eu\nnão\nque\n" + Array.from({ length: 1000 }, (_, i) => "w" + String(i)).join("\n") + "\nnao\n", en: "" };
    keyboard._suggest = createSuggest({ fetchText: async (url) => (url.includes("pt") ? lists.pt : lists.en) });
    await keyboard._suggest.load();
    await focusField("eu ");
    for (const key of ["char:n", "char:a", "char:o"]) await tap(keyOf(key));
    const state = () => JSON.stringify({ value: input().value, offers: keyboard.offers.value, word: keyboard.word });
    await until(() => keyboard.offers.value.includes("não"), 6000).catch(() => assert.fail("no não offered: " + state()));
    await tap(keyOf("action:space"));
    await until(() => input().value === "eu não ").catch(() => assert.fail("not corrected: " + state()));
    await tap(keyOf("action:backspace"));
    await until(() => input().value === "eu nao").catch(() => assert.fail("not undone: " + state()));
    await tap(keyOf("action:space"));
    await until(() => input().value === "eu nao ", 2000).catch(() => assert.fail("corrected again: " + state()));
  });

  it("reaches the emoji from the symbols, types one, and goes back to the letters", async () => {
    await focusField("ok ");
    await tap(keyOf("action:layer"));
    await opened().settle();
    await tap(keyOf("action:emoji"));
    assert.equal(keyboard.layer.value, "emoji");
    await opened().settle();
    await tap(keyOf("char:👍"));
    await until(() => input().value === "ok 👍");
    await tap(keyOf("action:layer"));
    assert.equal(keyboard.layer.value, "letters");
  });

  it("draws a layout keyboard's layout in the page, and carlOS's own again when one does not fit", async () => {
    /** @param {string} id @returns {import("../../backend/contract.ts").App} */
    const layoutKeyboard = (id) => ({ id, kind: "keyboard", name: id, description: "", icon: { name: "", url: "", file: "", text: "", ink: false }, color: "", categories: [], layouts: ["phone"], entry: "bundle/", window: null, adapter: null, uses: [], version: "1.0.0", lock: null, home: null, keyboard: { api: 1, mode: "layout", layout: "layout.json", preview: "" }, source: "catalogue", tested: [] });
    keyboardLook.keyboardLooks.mutate(() => [layoutKeyboard("keyboard-abnt2"), layoutKeyboard("keyboard-broken")]);
    await keyboardLook.setLook("keyboard-abnt2");
    await until(() => keyboard.layout.value.name === "Português (ABNT2)");
    await focusField("cora");
    assert.equal(document.querySelector("carlos-keyboard-package"), null, "a layout keyboard needs no frame");
    await tap(keyOf("char:ç"));
    await until(() => input().value === "coraç");
    await keyboardLook.setLook("keyboard-broken");
    await until(() => keyboardLook.failedId.value === "keyboard-broken");
    assert.equal(keyboard.layout.value.name, "carlOS");
    await keyboardLook.setLook("");
    await opened().settle();
  });

  it("sends the keys to a page frame's field while one is the target, and every key of a word", async () => {
    /** @type {unknown[]} */
    const ops = [];
    const target = { focus: () => undefined, leave: async () => undefined, type: async (/** @type {unknown} */ op) => { ops.push(op); return [false, true]; } };
    keyboard.frameField(true, target);
    for (const key of ["char:w", "char:o", "char:r", "char:d"]) await tap(keyOf(key));
    await tap(keyOf("action:backspace"));
    await until(() => ops.length === 5);
    assert.deepEqual(ops, [{ text: "w" }, { text: "o" }, { text: "r" }, { text: "d" }, { key: "Backspace" }]);
    assert.equal(recorded("insertText").length, 0, "nothing went to the shell's page");
    keyboard.fieldLeft();
  });

  it("falls back to the shell's page when none of the frame's frames has a field focused", async () => {
    keyboard.frameField(true, { focus: () => undefined, leave: async () => undefined, type: async () => [false] });
    await tap(keyOf("char:z"));
    await until(() => recorded("insertText").includes("z"));
    keyboard.fieldLeft();
  });

  it("drops the frame when a field of the shell's own takes the focus", async () => {
    let ran = 0;
    keyboard.frameField(true, { focus: () => undefined, leave: async () => undefined, type: async () => { ran += 1; return [true]; } });
    await focusField("m");
    await tap(keyOf("char:k"));
    await until(() => input().value === "mk");
    assert.equal(ran, 0);
  });

  it("opens the second symbols page from =\\<, reaches every printable ASCII character and goes back", async () => {
    await focusField("1+1");
    await tap(keyOf("action:layer"));
    assert.equal(keyboard.layer.value, "symbols");
    await opened().settle();
    const open = keyOf("action:symbols2");
    assert.equal(open.textContent?.trim(), "=\\<");
    await tap(open);
    assert.equal(keyboard.layer.value, "symbols2");
    await opened().settle();
    /** @param {string} key @returns {boolean} */
    const hasKey = (key) => [...keyboardElement().querySelectorAll("button.key")].some((button) => button.getAttribute("data-key") === key);
    for (const char of ["<", "=", ">", "[", "\\", "]", "^", "_", "`", "{", "|", "}", "~"]) assert.ok(hasKey("char:" + char), char);
    await tap(keyOf("char:="));
    await until(() => input().value === "1+1=");
    assert.equal(keyboard.layer.value, "symbols2", "typing stays on the second symbols page");
    await tap(keyOf("action:symbols"));
    assert.equal(keyboard.layer.value, "symbols");
    await opened().settle();
    assert.equal(keyOf("action:symbols2").textContent?.trim(), "=\\<");
    await tap(keyOf("action:layer"));
    assert.equal(keyboard.layer.value, "letters");
  });

  it("shows the top row's digits and offers the digit first on a long press", async () => {
    await focusField("m");
    const w = keyOf("char:w");
    assert.ok(w.classList.contains("d"));
    assert.equal(w.querySelector("sup")?.textContent, "2");
    assert.equal(keyOf("char:p").querySelector("sup")?.textContent, "0");
    assert.ok(keyOf("char:a").classList.contains("d"));
    assert.equal(keyOf("char:a").querySelector("sup")?.textContent, "@");
    assert.equal(keyOf("char:m").querySelector("sup")?.textContent, "?");
    const at = down(w, 8);
    await until(() => keyboardElement().querySelector('.variants[data-press="8"] .variant[data-char="2"]') !== null, VARIANT_DELAY + 3000);
    const variants = [...keyboardElement().querySelectorAll('.variants[data-press="8"] .variant')].map((variant) => variant.getAttribute("data-char"));
    assert.deepEqual(variants, ["2"]);
    assert.equal(keyboardElement().querySelector('.variants[data-press="8"] .variant.over')?.getAttribute("data-char"), "2");
    point(keyboardElement(), "pointerup", at);
    await until(() => input().value === "m2");
    const e = down(keyOf("char:e"), 9);
    await until(() => keyboardElement().querySelector('.variants[data-press="9"] .variant[data-char="3"]') !== null, VARIANT_DELAY + 3000);
    const eVariants = [...keyboardElement().querySelectorAll('.variants[data-press="9"] .variant')].map((variant) => variant.getAttribute("data-char"));
    assert.deepEqual(eVariants, ["3", "é", "è", "ê", "ë"]);
    point(keyboardElement(), "pointerup", { x: e.x, y: e.y, id: 9 });
    await until(() => input().value === "m23");
  });

  it("offers ª on a and º on o after the accents, with no case change", async () => {
    await focusField("m");
    down(keyOf("char:a"), 10);
    await until(() => keyboardElement().querySelector('.variants[data-press="10"] .variant[data-char="ª"]') !== null, VARIANT_DELAY + 3000);
    const aVariants = [...keyboardElement().querySelectorAll('.variants[data-press="10"] .variant')].map((variant) => variant.getAttribute("data-char"));
    assert.deepEqual(aVariants, ["@", "á", "à", "â", "ã", "ä", "ª"]);
    const variant = keyboardElement().querySelector('.variants[data-press="10"] .variant[data-char="ª"]');
    assert.ok(variant instanceof Element);
    const rect = variant.getBoundingClientRect();
    point(keyboardElement(), "pointerup", { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2, id: 10 });
    await until(() => input().value === "mª");
    const o = down(keyOf("char:o"), 11);
    await until(() => keyboardElement().querySelector('.variants[data-press="11"] .variant[data-char="º"]') !== null, VARIANT_DELAY + 3000);
    const oVariants = [...keyboardElement().querySelectorAll('.variants[data-press="11"] .variant')].map((item) => item.getAttribute("data-char"));
    assert.equal(oVariants.at(-1), "º");
    point(keyboardElement(), "pointerup", { x: o.x, y: o.y, id: 11 });
    await opened().settle();
  });

  it("always shows the extra keys row in a terminal field, with no suggestions", async () => {
    const target = { focus: () => undefined, leave: async () => undefined, type: async () => [true] };
    keyboard.frameField(true, target, { keyboard: "terminal" });
    await opened().settle();
    assert.ok(keyboardElement().querySelector(".xk") !== null);
    assert.equal(keyboardElement().querySelector(".sugg"), null);
    assert.deepEqual(keyboard.offers.value, ["", "", ""]);
    const labels = [...keyboardElement().querySelectorAll(".xk button")].map((button) => button.getAttribute("aria-label"));
    assert.deepEqual(labels, ["Escape", "Tab", "Control", "Alt", "Left arrow", "Down arrow", "Up arrow", "Right arrow", "More keys"]);
    const alt = keyOf("action:alt");
    assert.equal(alt.getAttribute("aria-pressed"), "false");
    await tap(alt);
    assert.equal(keyOf("action:alt").getAttribute("aria-pressed"), "true");
    await tap(keyOf("action:alt"));
    assert.equal(keyOf("action:alt").getAttribute("aria-pressed"), "true");
    await tap(keyOf("action:alt"));
    assert.equal(keyOf("action:alt").getAttribute("aria-pressed"), "false");
    keyboard.fieldLeft();
  });

  it("swaps suggestions and the extra keys row behind the keycap toggle, and remembers it per app", async () => {
    windows.open("tasks");
    await opened().settle();
    await focusField("");
    assert.equal(keyboardElement().querySelector(".xk"), null);
    assert.ok(keyboardElement().querySelector(".tools") !== null);
    const toggle = keyboardElement().querySelector('.tools [data-tool="keys"]');
    assert.ok(toggle instanceof Element);
    assert.equal(toggle.getAttribute("aria-label"), "Extra keys");
    let at = down(toggle, 12);
    point(keyboardElement(), "pointerup", at);
    await opened().settle();
    await until(() => keyboardElement().querySelector(".xk") !== null);
    assert.equal(keyboardElement().querySelector(".sugg"), null);
    const back = keyboardElement().querySelector(".xk [data-toggle-extra]");
    assert.ok(back instanceof Element);
    assert.equal(back.getAttribute("aria-label"), "Show suggestions");
    assert.ok(back.classList.contains("on"));
    windows.open("settings");
    await opened().settle();
    await focusField("m");
    await until(() => keyboardElement().querySelector(".sugg") !== null);
    assert.equal(keyboardElement().querySelector(".xk"), null, "another app keeps its suggestions");
    windows.open("tasks");
    await opened().settle();
    await until(() => keyboardElement().querySelector(".xk") !== null);
    const again = keyboardElement().querySelector(".xk [data-toggle-extra]");
    assert.ok(again instanceof Element);
    at = down(again, 13);
    point(keyboardElement(), "pointerup", at);
    await opened().settle();
    await until(() => keyboardElement().querySelector(".sugg") !== null);
    windows.close("tasks");
    windows.close("settings");
  });

  describe("the tools", () => {
    it("shows the tools while no word is offered", async () => {
      await focusField("");
      const tools = keyboardElement().querySelector(".tools");
      assert.ok(tools instanceof Element);
      const buttons = [...tools.querySelectorAll("button")];
      assert.deepEqual(buttons.map((button) => button.getAttribute("data-tool")), ["paste", "emoji", "keys"]);
      assert.equal(keyboardElement().querySelector(".sugg"), null);
    });

    it("gives the bar to the words while one is typed", async () => {
      await focusField("");
      await tap(keyOf("char:b"));
      await tap(keyOf("char:o"));
      await until(() => keyboardElement().querySelector(".sugg") !== null);
      assert.equal(keyboardElement().querySelector(".tools"), null);
      const first = keyboardElement().querySelector(".sugg > :first-child");
      assert.ok(first instanceof Element);
      assert.ok(first.hasAttribute("data-tools"));
    });

    it("brings the tools back from the grid, until the next key", async () => {
      await focusField("");
      await tap(keyOf("char:b"));
      await tap(keyOf("char:o"));
      await until(() => keyboardElement().querySelector(".sugg [data-tools]") !== null);
      const grid = keyboardElement().querySelector(".sugg [data-tools]");
      assert.ok(grid instanceof Element);
      await tap(grid);
      await until(() => keyboardElement().querySelector(".tools") !== null);
      await tap(keyOf("char:o"));
      await until(() => keyboardElement().querySelector(".sugg") !== null);
      assert.equal(keyboardElement().querySelector(".tools"), null);
    });

    it("pastes after the keys before it, from its tool", async () => {
      await focusField("");
      const paste = keyboardElement().querySelector('[data-tool="paste"]');
      assert.ok(paste instanceof Element);
      await tap(paste);
      await until(() => calls.some(([name]) => name === "paste"));
      assert.equal(keyboard.word, "");
    });

    it("opens the emoji from its tool", async () => {
      await focusField("");
      const emoji = keyboardElement().querySelector('[data-tool="emoji"]');
      assert.ok(emoji instanceof Element);
      await tap(emoji);
      assert.equal(keyboard.layer.value, "emoji");
    });

    it("opens the extra keys from its tool", async () => {
      await focusField("");
      const keys = keyboardElement().querySelector('[data-tool="keys"]');
      assert.ok(keys instanceof Element);
      await tap(keys);
      await until(() => keyboardElement().querySelector(".xk") !== null);
      const back = keyboardElement().querySelector(".xk [data-toggle-extra]");
      assert.ok(back instanceof Element);
      await tap(back);
      await until(() => keyboardElement().querySelector(".xk") === null);
    });

    it("offers translation and Carlos only where a model can be asked", async () => {
      await focusField("");
      keyboard.assist.value = true;
      try {
        await until(() => keyboardElement().querySelectorAll(".tools button").length === 5);
        const buttons = [...keyboardElement().querySelectorAll(".tools button")];
        assert.deepEqual(buttons.map((button) => button.getAttribute("data-tool")), ["translate", "carlos", "paste", "emoji", "keys"]);
      } finally {
        keyboard.assist.value = false;
      }
      await until(() => keyboardElement().querySelectorAll(".tools button").length === 3);
    });
  });

  it("holds Ctrl for one key, locks it on a second tap, and sends chords with Shift", async () => {
    await focusField("m");
    /** @type {unknown[]} */
    const ops = [];
    const target = { focus: () => undefined, leave: async () => undefined, type: async (/** @type {unknown} */ op) => { ops.push(op); return [true]; } };
    keyboard.frameField(true, target, { keyboard: "terminal" });
    await opened().settle();
    assert.equal(keyOf("action:ctrl").getAttribute("aria-pressed"), "false");
    await tap(keyOf("action:ctrl"));
    assert.equal(keyboard.ctrl.value, "once");
    assert.ok(keyOf("action:ctrl").classList.contains("once"));
    assert.equal(keyOf("action:ctrl").getAttribute("aria-pressed"), "true");
    await tap(keyOf("char:c"));
    await until(() => ops.length === 1);
    assert.deepEqual(ops, [{ chord: "c", ctrl: true }]);
    assert.equal(keyboard.ctrl.value, "off");
    await tap(keyOf("action:ctrl"));
    await tap(keyOf("action:ctrl"));
    assert.equal(keyboard.ctrl.value, "lock");
    assert.ok(keyOf("action:ctrl").classList.contains("lock"));
    await tap(keyOf("char:c"));
    await tap(keyOf("char:c"));
    await until(() => ops.length === 3);
    assert.deepEqual(ops.slice(1), [{ chord: "c", ctrl: true }, { chord: "c", ctrl: true }]);
    assert.equal(keyboard.ctrl.value, "lock");
    await tap(keyOf("action:ctrl"));
    assert.equal(keyboard.ctrl.value, "off");
    await tap(keyOf("action:ctrl"));
    await tap(keyOf("action:shift"));
    await tap(keyOf("char:t"));
    await until(() => ops.length === 4);
    assert.deepEqual(ops[3], { chord: "T", ctrl: true, shift: true });
    assert.equal(keyboard.ctrl.value, "off");
    assert.equal(keyboard.shift.value, "off");
    keyboard.fieldLeft();
  });

  it("repeats the arrows while they are held", async () => {
    await focusField("m");
    /** @type {unknown[]} */
    const ops = [];
    const target = { focus: () => undefined, leave: async () => undefined, type: async (/** @type {unknown} */ op) => { ops.push(op); return [true]; } };
    keyboard.frameField(true, target, { keyboard: "terminal" });
    await opened().settle();
    const at = down(keyOf("action:key:ArrowLeft"), 14);
    try {
      await wait(REPEAT_DELAY + 220);
      assert.ok(ops.length >= 3, "the arrow kept repeating");
      assert.ok(ops.every((op) => typeof op === "object" && op !== null && "key" in op && op.key === "ArrowLeft"));
    } finally {
      point(keyboardElement(), "pointerup", at);
    }
    await opened().settle();
    keyboard.fieldLeft();
  });

  it("opens the more keys page from ⋯ and sends the named keys with modifiers", async () => {
    await focusField("m");
    /** @type {unknown[]} */
    const ops = [];
    const target = { focus: () => undefined, leave: async () => undefined, type: async (/** @type {unknown} */ op) => { ops.push(op); return [true]; } };
    keyboard.frameField(true, target, { keyboard: "terminal" });
    await opened().settle();
    await tap(keyOf("action:more"));
    assert.equal(keyboard.layer.value, "more");
    await opened().settle();
    const labels = [...keyboardElement().querySelectorAll("button.key")].map((button) => button.getAttribute("data-key"));
    for (const key of ["Home", "End", "PageUp", "PageDown", "Insert", "Delete", "F1", "F6", "F7", "F12"]) assert.ok(labels.includes("action:key:" + key), key);
    for (const key of ["Home", "End", "PageUp", "PageDown", "Insert", "Delete", "F1", "F12"]) await tap(keyOf("action:key:" + key));
    await until(() => ops.length === 8);
    assert.deepEqual(ops.map((op) => (typeof op === "object" && op !== null && "key" in op ? op.key : "")), ["Home", "End", "PageUp", "PageDown", "Insert", "Delete", "F1", "F12"]);
    await tap(keyOf("action:ctrl"));
    await tap(keyOf("action:key:End"));
    await until(() => ops.length === 9);
    assert.deepEqual(ops[8], { key: "End", ctrl: true });
    await tap(keyOf("action:letters"));
    assert.equal(keyboard.layer.value, "letters");
    await opened().settle();
    assert.ok(keyOf("char:a") !== null);
    keyboard.fieldLeft();
  });

  it("stays up when a press takes the focus from the frame's field, even a key held down", async () => {
    keyboard.frameField(true, { focus: () => undefined, leave: async () => undefined, type: async () => [true] });
    await wait(900);
    const at = down(keyOf("char:q"));
    keyboard.frameField(false, { focus: () => undefined, leave: async () => undefined, type: async () => [true] });
    await wait(500);
    assert.equal(keyboard.shown.value, true, "still up while the key is held");
    point(keyboardElement(), "pointerup", at);
    await wait(700);
    assert.equal(keyboard.shown.value, true);
    keyboard.fieldLeft();
  });

  describe("the line", () => {
    before(async () => {
      const link = document.createElement("link");
      link.rel = "stylesheet";
      link.href = "/src/styles.css";
      await new Promise((resolve, reject) => {
        link.onload = () => resolve(undefined);
        link.onerror = () => reject(new Error("the page's stylesheet did not load"));
        document.head.append(link);
      });
    });

    it("follows the text of the shell's own field", async () => {
      await focusField("Bom dia");
      assert.deepEqual(keyboard.line.value, { before: "Bom dia", selected: "", after: "", secret: false, label: "" });
      await tap(keyOf("action:layer"));
      await opened().settle();
      await tap(keyOf("char:!"));
      await until(() => keyboard.line.value?.before === "Bom dia!");
      await tap(keyOf("action:layer"));
      await opened().settle();
    });

    it("follows the caret and the selection", async () => {
      await focusField("Bom dia");
      input().setSelectionRange(3, 3);
      document.dispatchEvent(new Event("selectionchange"));
      await until(() => keyboard.line.value?.before === "Bom" && keyboard.line.value?.after === " dia");
      input().setSelectionRange(4, 7);
      document.dispatchEvent(new Event("selectionchange"));
      await until(() => keyboard.line.value?.selected === "dia");
    });

    it("shows a password as dots", async () => {
      const box = document.createElement("input");
      box.type = "password";
      box.value = "ab";
      input().blur();
      await opened().settle();
      document.body.append(box);
      box.setSelectionRange(2, 2);
      box.focus();
      box.dispatchEvent(new Event("input", { bubbles: true }));
      await opened().settle();
      await until(() => keyboard.line.value?.secret === true);
      const text = keyboard.line.value;
      assert.ok(text !== null);
      assert.deepEqual({ before: text.before, selected: text.selected, after: text.after, secret: text.secret }, { before: "••", selected: "", after: "", secret: true });
      box.remove();
    });

    it("takes a frame's field and its text lines", async () => {
      keyboard.frameField(true, { focus: () => undefined, leave: async () => undefined, type: async () => true }, { tag: "input", type: "text" }, { before: "Oi", selected: "", after: "", secret: false, label: "Message" });
      await opened().settle();
      assert.equal(keyboard.line.value?.before, "Oi");
      keyboard.frameText({ before: "Oi Ana", selected: "", after: "", secret: false, label: "Message" });
      assert.equal(keyboard.line.value?.before, "Oi Ana");
      keyboard.fieldLeft();
      assert.equal(keyboard.line.value, null);
      keyboard.frameText({ before: "Outra", selected: "", after: "", secret: false, label: "Message" });
      assert.equal(keyboard.line.value, null);
    });

    it("comes back when the keyboard opens again on the same field", async () => {
      await focusField("Bom dia");
      keyboard.close();
      assert.equal(keyboard.line.value, null);
      keyboard.open();
      assert.deepEqual(keyboard.line.value, { before: "Bom dia", selected: "", after: "", secret: false, label: "" });
    });

    it("draws the text before and after the caret", async () => {
      await focusField("Bom dia");
      input().setSelectionRange(3, 3);
      document.dispatchEvent(new Event("selectionchange"));
      await until(() => keyboardElement().querySelector(".line .line-text")?.textContent === "Bom");
      await until(() => keyboardElement().querySelector(".line .line-after")?.textContent === " dia");
      await until(() => keyboardElement().querySelector(".line .line-more") === null);
      assert.ok(keyboardElement().querySelector(".line .line-caret") !== null);
    });

    it("draws a selection in place of the caret", async () => {
      await focusField("Bom dia");
      input().setSelectionRange(4, 7);
      document.dispatchEvent(new Event("selectionchange"));
      await until(() => keyboardElement().querySelector(".line .line-selected")?.textContent === "dia");
      assert.equal(keyboardElement().querySelector(".line .line-caret"), null);
    });

    it("draws a password as dots", async () => {
      const box = await ownField({ type: "password" });
      box.value = "ab";
      box.setSelectionRange(2, 2);
      box.dispatchEvent(new Event("input", { bubbles: true }));
      await until(() => keyboardElement().querySelector(".line .line-text")?.textContent === "••");
      box.remove();
    });

    it("shows an empty field's label", async () => {
      const box = await ownField({ placeholder: "Message" });
      await until(() => keyboardElement().querySelector(".line .line-label")?.textContent === "Message");
      box.value = "a";
      box.setSelectionRange(1, 1);
      box.dispatchEvent(new Event("input", { bubbles: true }));
      await until(() => keyboardElement().querySelector(".line .line-label") === null);
      box.remove();
    });

    it("keeps the caret in view when the text is long", async () => {
      await focusField("W".repeat(120));
      await until(() => keyboardElement().querySelector(".line .line-more") !== null);
      const line = keyboardElement().querySelector(".line");
      const caret = keyboardElement().querySelector(".line .line-caret");
      assert.ok(line instanceof Element);
      assert.ok(caret instanceof Element);
      const lineRect = line.getBoundingClientRect();
      const caretRect = caret.getBoundingClientRect();
      assert.ok(caretRect.left >= lineRect.left, "the caret is past the line's start");
      assert.ok(caretRect.right <= lineRect.right, "the caret is before the line's end");
    });

    it("shows no ellipsis while the text fits", async () => {
      for (const text of ["a", "ab", "abc", "Bom", "Bom dia", "atrazado", "Oi Ana", "il", "W", "mmm", "1.5", "você"]) {
        await focusField(text);
        await until(() => keyboardElement().querySelector(".line .line-text")?.textContent === text);
        await opened().settle();
        assert.equal(keyboardElement().querySelector(".line .line-more"), null, `no ellipsis for "${text}"`);
      }
    });

    /** Where the line has the place before its nth character. @param {number} n */
    const stopOf = (n) => {
      const line = /** @type {import("../src/views/carlos-keyboard-line.js").KeyboardLine | null} */ (keyboardElement().querySelector("carlos-keyboard-line"));
      const run = line?.querySelector(".line-run");
      const measured = line?.measure() ?? null;
      if (line === null || !(run instanceof Element) || measured === null) throw new Error("no line");
      const rect = run.getBoundingClientRect();
      return { on: run, at: { x: rect.left + measured.stops[n], y: rect.top + rect.height / 2, id: 21 } };
    };

    it("puts the caret where the line is tapped", async () => {
      await focusField("Bom dia");
      const { on, at } = stopOf(3);
      point(on, "pointerdown", at);
      point(keyboardElement(), "pointerup", at);
      await until(() => input().selectionStart === 3 && input().selectionEnd === 3);
      await until(() => keyboard.line.value?.before === "Bom");
      assert.equal(input().value, "Bom dia");
    });

    it("takes the caret along with a finger on the line, both ways", async () => {
      await focusField("Bom dia");
      const { on, at } = stopOf(7);
      const [two, five] = [stopOf(2).at, stopOf(5).at];
      point(on, "pointerdown", at);
      point(keyboardElement(), "pointermove", two);
      await until(() => input().selectionStart === 2);
      point(keyboardElement(), "pointermove", five);
      await until(() => input().selectionStart === 5);
      point(keyboardElement(), "pointerup", five);
    });

    it("ends a selection at the tap, and counts an emoji as one character", async () => {
      await focusField("a👩‍🚀bc");
      input().setSelectionRange(6, 8);
      document.dispatchEvent(new Event("selectionchange"));
      await until(() => keyboardElement().querySelector(".line .line-selected") !== null);
      const { on, at } = stopOf(2);
      point(on, "pointerdown", at);
      point(keyboardElement(), "pointerup", at);
      await until(() => input().selectionStart === 6 && input().selectionEnd === 6);
      await tap(keyOf("action:backspace"));
      await until(() => input().value === "abc");
    });

    it("scrolls a long line under a finger held at its end", async () => {
      await focusField("W".repeat(60));
      const line = keyboardElement().querySelector(".line-view");
      assert.ok(line instanceof Element);
      const rect = line.getBoundingClientRect();
      const at = { x: rect.left + 4, y: rect.top + rect.height / 2, id: 22 };
      point(line, "pointerdown", at);
      await until(() => input().selectionStart === 0, 8000);
      point(keyboardElement(), "pointerup", at);
      assert.equal(line.scrollLeft, 0);
    });

    it("leaves a held text's line alone", async () => {
      await focusField("Bom dia");
      keyboard.hold({ label: () => "", changed: () => undefined, passed: () => undefined, ended: () => undefined });
      keyboard.moveCaretBy(-2);
      assert.equal(keyboard.held.value, "");
      assert.equal(input().selectionStart, 7);
      keyboard.release();
    });

    it("suggests nothing for a word in a page's field once its caret is elsewhere, and starts an empty one with a capital", async () => {
      const said = (/** @type {string} */ before, /** @type {string} */ after = "") => ({ before, selected: "", after, secret: false, label: "" });
      keyboard.frameField(true, { focus: () => undefined, leave: async () => undefined, type: async () => true }, { tag: "textarea", type: "", multiline: true }, said(""));
      await opened().settle();
      assert.equal(keyboard.shift.value, "once", "an empty field starts with a capital");
      keyboard.typeChar("O");
      keyboard.typeChar("i");
      keyboard.frameText(said("Oi"));
      assert.equal(keyboard.word, "Oi");
      keyboard.frameText(said("Bom ", "Oi"));
      await until(() => keyboard.word === "");
      keyboard.frameText(said("Bom"));
      await until(() => keyboard.word === "Bom");
      keyboard.shift.value = "off";
      keyboard.frameText(said(""));
      assert.equal(keyboard.word, "", "the message was sent");
      assert.equal(keyboard.shift.value, "once");
      keyboard.fieldLeft();
    });

    it("keeps shift, the layer and the word when the same field of a page has the focus back", async () => {
      const said = (/** @type {string} */ before) => ({ before, selected: "", after: "", secret: false, label: "" });
      const target = { focus: () => undefined, leave: async () => undefined, type: async () => true };
      const attrs = { tag: "textarea", type: "", multiline: true, key: "a-1" };
      keyboard.frameField(true, target, attrs, said("Oi "));
      await opened().settle();
      keyboard.typeChar("a");
      keyboard.tapShift();
      keyboard.frameField(true, target, attrs, said("Oi a"));
      assert.equal(keyboard.shift.value, "once");
      assert.equal(keyboard.word, "a");
      keyboard.typeChar("N");
      keyboard.toggleLayer();
      keyboard.frameField(true, target, attrs, said("Oi aN"));
      assert.equal(keyboard.layer.value, "symbols");
      keyboard.frameField(true, target, { ...attrs, key: "a-2" }, said("Oi "));
      assert.equal(keyboard.layer.value, "letters", "another field starts over");
      keyboard.fieldLeft();
    });

    it("types nothing when the line is pressed", async () => {
      await focusField("Bom dia");
      const line = keyboardElement().querySelector(".line");
      assert.ok(line instanceof Element);
      const at = down(line, 20);
      point(keyboardElement(), "pointerup", at);
      await wait(80);
      await opened().settle();
      assert.equal(input().value, "Bom dia");
    });
  });

  describe("a misspelt word", () => {
    const LEARNED = "carlos.keyboard.words";
    /** @type {string | null} */
    let saved = null;

    const words = ["atrasado\natrasada\ncasa\ntambém\n"];
    const reset = async () => {
      localStorage.removeItem(LEARNED);
      keyboard.useLayout(DEFAULT_LAYOUT, words);
      await keyboard._suggest.load();
    };

    before(async () => {
      saved = localStorage.getItem(LEARNED);
      await reset();
    });
    beforeEach(reset);

    after(() => {
      if (saved === null) localStorage.removeItem(LEARNED);
      else localStorage.setItem(LEARNED, saved);
      keyboard.useLayout(DEFAULT_LAYOUT);
    });

    /** @param {string} word */
    const typeWord = async (word) => {
      for (const char of word) await tap(keyOf("char:" + char));
    };

    it("offers the correction in the middle and the word itself first", async () => {
      const box = await ownField({ autocapitalize: "off" });
      try {
        await typeWord("atrazado");
        await until(() => box.value === "atrazado" && keyboard.fix.value);
        assert.equal(keyboard.offers.value[0], "atrazado");
        assert.equal(keyboard.offers.value[1], "atrasado");
        await until(() => keyboardElement().querySelector(".sugg button.kept") !== null);
        const first = keyboardElement().querySelector('.sugg button[data-offer="0"]');
        const middle = keyboardElement().querySelector('.sugg button[data-offer="1"]');
        assert.ok(first instanceof HTMLElement && middle instanceof HTMLElement);
        assert.equal(first.textContent, "“atrazado”");
        assert.ok(first.classList.contains("kept"));
        assert.ok(middle.classList.contains("fix"));
        assert.ok(middle.classList.contains("best"));
      } finally {
        box.remove();
      }
    });

    it("replaces the word with the correction on a tap", async () => {
      const box = await ownField({ autocapitalize: "off" });
      try {
        await typeWord("atrazado");
        await until(() => keyboard.fix.value && keyboard.line.value?.before === "atrazado" && keyboardElement().querySelector(".sugg button.fix") !== null);
        const middle = keyboardElement().querySelector(".sugg button.fix");
        assert.ok(middle instanceof Element);
        await tap(middle);
        await until(() => box.value === "atrasado ");
        await opened().settle();
        assert.equal(keyboard.fix.value, false);
      } finally {
        box.remove();
      }
    });

    it("keeps the word on a tap and does not correct it again", async () => {
      const box = await ownField({ autocapitalize: "off" });
      try {
        await typeWord("atrazado");
        await until(() => keyboard.fix.value && keyboard.line.value?.before === "atrazado" && keyboardElement().querySelector(".sugg button.kept") !== null);
        const first = keyboardElement().querySelector(".sugg button.kept");
        assert.ok(first instanceof Element);
        await tap(first);
        await until(() => box.value === "atrazado ");
        await opened().settle();
        assert.equal(keyboard.fix.value, false);
        await typeWord("atrazado");
        await until(() => box.value === "atrazado atrazado");
        await opened().settle();
        assert.equal(keyboard.fix.value, false);
      } finally {
        box.remove();
      }
    });

    it("still offers it after the space", async () => {
      const box = await ownField({ autocapitalize: "off" });
      try {
        await typeWord("atrazado");
        await until(() => box.value === "atrazado" && keyboard.line.value?.before === "atrazado");
        await tap(keyOf("action:space"));
        await until(() => box.value === "atrazado " && keyboard.fix.value && keyboard.line.value?.before === "atrazado ");
        assert.deepEqual(keyboard.offers.value, ["atrazado", "atrasado", ""]);
        await until(() => keyboardElement().querySelector(".sugg button.fix") !== null);
        const middle = keyboardElement().querySelector(".sugg button.fix");
        assert.ok(middle instanceof Element);
        await tap(middle);
        await until(() => box.value === "atrasado ");
        await opened().settle();
        assert.equal(box.value, "atrasado ");
        assert.equal(keyboard.fix.value, false);
      } finally {
        box.remove();
      }
    });

    it("forgets it at the next key", async () => {
      const box = await ownField({ autocapitalize: "off" });
      try {
        await typeWord("atrazado");
        await until(() => box.value === "atrazado" && keyboard.line.value?.before === "atrazado");
        await tap(keyOf("action:space"));
        await until(() => box.value === "atrazado " && keyboard.fix.value);
        await tap(keyOf("char:c"));
        await until(() => box.value === "atrazado c");
        await until(() => keyboard.offers.value[1] === "casa");
        assert.equal(keyboard.fix.value, false);
        assert.equal(keyboard.offers.value[0], "c");
      } finally {
        box.remove();
      }
    });

    it("changes nothing when the caret has left", async () => {
      const box = await ownField({ autocapitalize: "off" });
      try {
        await typeWord("atrazado");
        await until(() => box.value === "atrazado" && keyboard.line.value?.before === "atrazado");
        await tap(keyOf("action:space"));
        await until(() => box.value === "atrazado " && keyboard.fix.value);
        box.setSelectionRange(0, 0);
        document.dispatchEvent(new Event("selectionchange"));
        await until(() => keyboard.line.value?.before === "");
        await opened().settle();
        const middle = keyboardElement().querySelector(".sugg button.fix");
        assert.ok(middle instanceof Element);
        await tap(middle);
        await wait(80);
        await opened().settle();
        assert.equal(box.value, "atrazado ");
      } finally {
        box.remove();
      }
    });

    it("never corrects in a password field", async () => {
      const box = await ownField({ type: "password" });
      try {
        await typeWord("atrazado");
        await until(() => box.value === "atrazado");
        await opened().settle();
        assert.equal(keyboard.fix.value, false);
        assert.equal(keyboardElement().querySelector(".sugg button.fix"), null);
      } finally {
        box.remove();
      }
    });
  });

  describe("the whole text", () => {
    it("reads the field's whole text after what was typed", async () => {
      await focusField("Oi Ana");
      keyboard.typeChar("a");
      const text = await keyboard.readAll(100);
      assert.equal(text, "Oi Anaa");
    });

    it("never reads a password", async () => {
      const previous = input().type;
      input().type = "password";
      try {
        await focusField("segredo");
        assert.equal(await keyboard.readAll(100), null);
      } finally {
        input().type = previous;
      }
    });

    it("replaces the whole text as one edit", async () => {
      await focusField("oi ana");
      /** @type {InputEvent[]} */
      const events = [];
      /** @param {Event} event */
      const listen = (event) => events.push(/** @type {InputEvent} */ (event));
      input().addEventListener("input", listen);
      try {
        await keyboard.replaceAll("Oi, Ana.");
        assert.equal(input().value, "Oi, Ana.");
        assert.equal(events.length, 1);
        assert.equal(events[0]?.inputType, "insertReplacementText");
      } finally {
        input().removeEventListener("input", listen);
      }
    });
  });

  describe("a held text", () => {
    /** @returns {{ heard: { changed: string[], passed: number, ended: number }, hold: import("../src/controllers/keyboard.js").Hold }} */
    const holder = () => {
      const heard = { changed: /** @type {string[]} */ ([]), passed: 0, ended: 0 };
      return {
        heard,
        hold: {
          label: () => "Write here",
          changed: (text) => heard.changed.push(text),
          passed: () => { heard.passed += 1; },
          ended: () => { heard.ended += 1; },
        },
      };
    };

    it("takes the typing in place of the field", async () => {
      await focusField("abc");
      const h = holder();
      assert.equal(keyboard.hold(h.hold), true);
      keyboard.typeChar("o");
      keyboard.typeChar("i");
      await opened().settle();
      assert.equal(input().value, "abc");
      assert.equal(keyboard.held.value, "oi");
      assert.deepEqual(h.heard.changed, ["o", "oi"]);
      assert.equal(keyboard.line.value?.before, "oi");
      keyboard.release();
    });

    it("shows its label while it is empty", async () => {
      await focusField("abc");
      const h = holder();
      keyboard.hold(h.hold);
      assert.deepEqual(keyboard.line.value, { before: "", selected: "", after: "", secret: false, label: "Write here" });
      keyboard.release();
    });

    it("offers and takes words for the held text", async () => {
      await focusField("x");
      const h = holder();
      keyboard.hold(h.hold);
      keyboard.typeChar("b");
      keyboard.typeChar("o");
      const middle = keyboard.offers.value[1];
      assert.ok(middle.length > 0, "a middle word is offered");
      await keyboard.acceptOffer(1);
      assert.equal(keyboard.held.value, middle + " ");
      assert.equal(input().value, "x");
      keyboard.release();
    });

    it("puts the accents back in the held text", async () => {
      const lists = { pt: "eu\nnão\nque\n" + Array.from({ length: 1000 }, (_, i) => "w" + String(i)).join("\n") + "\nnao\n", en: "" };
      keyboard._suggest = createSuggest({ fetchText: async (url) => (url.includes("pt") ? lists.pt : lists.en) });
      await keyboard._suggest.load();
      await focusField("x");
      const h = holder();
      keyboard.hold(h.hold);
      for (const char of "nao") keyboard.typeChar(char);
      keyboard.typeSpace();
      await opened().settle();
      assert.equal(keyboard.held.value, "não ");
      keyboard.release();
    });

    it("takes Backspace until it is empty, then gives it to the field", async () => {
      await focusField("xy");
      const h = holder();
      keyboard.hold(h.hold);
      keyboard.typeChar("a");
      keyboard.typeChar("b");
      keyboard.pressBackspace();
      assert.equal(keyboard.held.value, "a");
      keyboard.pressBackspace();
      assert.equal(keyboard.held.value, "");
      assert.equal(h.heard.passed, 0);
      keyboard.pressBackspace();
      await until(() => input().value === "x");
      assert.equal(h.heard.passed, 1);
      keyboard.release();
    });

    it("lets Enter go to the field", async () => {
      await focusField("ab");
      const h = holder();
      keyboard.hold(h.hold);
      keyboard.typeChar("o");
      keyboard.pressEnter();
      assert.equal(h.heard.passed, 1);
      assert.equal(keyboard.held.value, "");
      keyboard.release();
    });

    it("writes under the held text", async () => {
      await focusField("abc");
      const h = holder();
      keyboard.hold(h.hold);
      const held = keyboard.held.value;
      await keyboard.typeUnder("Hello");
      assert.equal(input().value, "abcHello");
      await keyboard.typeUnder("Hello there", 5);
      assert.equal(input().value, "abcHello there");
      assert.equal(keyboard.held.value, held);
      keyboard.release();
    });

    it("keeps its line when the field reports", async () => {
      await focusField("abc");
      const h = holder();
      keyboard.hold(h.hold);
      keyboard.typeChar("o");
      keyboard.typeChar("i");
      keyboard.fieldChanged({
        word: "zzz",
        empty: false,
        info: keyboard._field.info,
        text: { before: "zzz", selected: "", after: "", secret: false, label: "" },
      });
      assert.equal(keyboard.line.value?.before, "oi");
      assert.equal(keyboard.under(), "zzz");
      keyboard.release();
      assert.equal(keyboard.line.value?.before, "zzz");
      keyboard.release();
    });

    it("ends when the keyboard closes", async () => {
      await focusField("abc");
      const h = holder();
      keyboard.hold(h.hold);
      keyboard.typeChar("o");
      keyboard.close();
      assert.equal(h.heard.ended, 1);
      assert.equal(keyboard.held.value, null);
      keyboard.release();
    });

    it("holds nothing in a password field", async () => {
      const h = holder();
      const box = await ownField({ type: "password" });
      assert.equal(keyboard.hold(h.hold), false);
      assert.equal(keyboard.held.value, null);
      box.remove();
      keyboard.release();
    });
  });
});

describe("typing in a page's field (typeInto)", () => {
  /** @param {Parameters<typeof typeInto>[0]} op @returns {unknown} */
  const type = (op) => typeInto(op);

  it("runs as the code a frame is given (typeCode), reading nothing from around it", () => {
    const box = document.createElement("input");
    document.body.append(box);
    box.focus();
    assert.equal(new Function("return " + typeCode({ text: "q" }))(), true);
    assert.equal(box.value, "q");
    box.remove();
  });

  it("finds the field the frame marked when a tap on the keyboard took the focus from it", () => {
    const box = document.createElement("input");
    box.setAttribute("data-carlos-field", "");
    document.body.append(box);
    const button = document.createElement("button");
    document.body.append(button);
    button.focus();
    assert.equal(new Function("return " + typeCode({ text: "m" }))(), true);
    assert.equal(box.value, "m");
    box.remove();
    button.remove();
  });

  it("marks the last field a frame focused, in the DOM the keys read", () => {
    const frame = document.createElement("iframe");
    document.body.append(frame);
    const doc = frame.contentDocument;
    if (doc === null) throw new Error("the frame has no document");
    const win = /** @type {(Window & typeof globalThis) | null} */ (frame.contentWindow);
    if (win === null) throw new Error("the frame has no window");
    new win.Function(fieldScript("test-token"))();
    const first = doc.createElement("input");
    const second = doc.createElement("input");
    doc.body.append(first, second);
    first.focus();
    assert.equal(first.hasAttribute("data-carlos-field"), true);
    second.focus();
    assert.equal(first.hasAttribute("data-carlos-field"), false);
    assert.equal(second.hasAttribute("data-carlos-field"), true);
    frame.remove();
  });

  it("inserts at the caret, deletes before it, and says so in an input event", () => {
    const box = document.createElement("input");
    document.body.append(box);
    box.value = "helo";
    box.focus();
    box.setSelectionRange(3, 3);
    /** @type {string[]} */
    const heard = [];
    box.addEventListener("input", (event) => heard.push(/** @type {InputEvent} */ (event).inputType));
    assert.equal(type({ text: "l" }), true);
    assert.equal(box.value, "hello");
    assert.equal(box.selectionStart, 4);
    box.setSelectionRange(5, 5);
    type({ key: "Backspace" });
    assert.equal(box.value, "hell");
    assert.deepEqual(heard, ["insertText", "deleteContentBackward"]);
    box.remove();
  });

  it("leaves a key to the page that handles its keydown", () => {
    const box = document.createElement("input");
    document.body.append(box);
    box.focus();
    box.addEventListener("keydown", (event) => event.preventDefault());
    type({ text: "x" });
    assert.equal(box.value, "");
    box.remove();
  });

  it("submits a one-line field's form with Enter, and breaks a text area's line", () => {
    const form = document.createElement("form");
    const box = document.createElement("input");
    form.append(box);
    document.body.append(form);
    let submitted = 0;
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      submitted += 1;
    });
    box.focus();
    type({ key: "Enter" });
    assert.equal(submitted, 1);
    form.remove();
    const area = document.createElement("textarea");
    document.body.append(area);
    area.value = "one";
    area.focus();
    area.setSelectionRange(3, 3);
    type({ key: "Enter" });
    type({ text: "two" });
    assert.equal(area.value, "one\ntwo");
    area.remove();
  });

  it("types into an editable element, and into an email field that has no caret", () => {
    const editable = document.createElement("div");
    editable.contentEditable = "true";
    document.body.append(editable);
    editable.focus();
    type({ text: "hi" });
    assert.equal(editable.textContent, "hi");
    editable.remove();
    const email = document.createElement("input");
    email.type = "email";
    document.body.append(email);
    email.focus();
    type({ text: "a" });
    type({ text: "@" });
    assert.equal(email.value, "a@");
    email.remove();
  });

  it("moves the caret a character with an arrow, collapsing a selection to its side", () => {
    const box = document.createElement("input");
    document.body.append(box);
    box.value = "abcd";
    box.focus();
    box.setSelectionRange(2, 2);
    type({ key: "ArrowLeft" });
    assert.equal(box.selectionStart, 1);
    type({ key: "ArrowRight" });
    type({ key: "ArrowRight" });
    assert.equal(box.selectionStart, 3);
    box.setSelectionRange(1, 3);
    type({ key: "ArrowLeft" });
    assert.deepEqual([box.selectionStart, box.selectionEnd], [1, 1]);
    assert.equal(box.value, "abcd", "nothing typed");
    box.remove();
  });

  it("moves the caret some characters without a key the page hears", () => {
    const box = document.createElement("input");
    document.body.append(box);
    box.value = "ab👍🏽cd";
    box.focus();
    box.setSelectionRange(7, 7);
    let keys = 0;
    box.addEventListener("keydown", () => (keys += 1));
    type({ move: -2 });
    assert.equal(box.selectionStart, 2);
    type({ move: 9 });
    assert.equal(box.selectionStart, 8);
    assert.equal(keys, 0);
    box.remove();
  });

  it("deletes an emoji whole, either way", () => {
    const box = document.createElement("input");
    document.body.append(box);
    box.value = "a👍🏽b";
    box.focus();
    box.setSelectionRange(5, 5);
    type({ key: "Backspace" });
    assert.equal(box.value, "ab");
    box.value = "a👍🏽b";
    box.setSelectionRange(1, 1);
    type({ key: "Delete" });
    assert.equal(box.value, "ab");
    box.remove();
  });

  it("answers false where no field has the focus", () => {
    /** @type {HTMLElement} */ (document.activeElement)?.blur?.();
    assert.equal(type({ text: "a" }), false);
  });
});

describe("the on-screen keyboard in a desktop-sized tab", () => {
  /** @type {Awaited<ReturnType<typeof openPage>> | null} */
  let desktopPage = null;
  const openedDesktop = () => {
    if (desktopPage === null) throw new Error("the page is not open");
    return desktopPage;
  };
  /** @returns {HTMLElement} */
  const keyboardElement = () => {
    const found = document.querySelector("carlos-keyboard");
    if (!(found instanceof HTMLElement)) throw new Error("no keyboard");
    return found;
  };
  /** @returns {HTMLInputElement} */
  const taskbarSearch = () => {
    const found = document.querySelector("carlos-taskbar .search input[data-search]");
    if (!(found instanceof HTMLInputElement)) throw new Error("no taskbar search");
    return found;
  };

  before(async () => {
    desktopPage = await openPage(manifest, { args: { backend: "demo", setup: "skip", boot: "fast", tiles: "dark" }, stores: demoStores() });
    system.setModeChoice("desktop");
    system.width.value = 1440;
    lock.unlock();
    await desktopPage.settle();
  });

  after(async () => {
    system.setTabInput({ touch: false, fine: false });
    await desktopPage?.stop();
    desktopPage = null;
  });

  it("stays hidden at a desktop size when touch comes with a fine pointer", async () => {
    system.setTabInput({ touch: true, fine: true });
    const search = taskbarSearch();
    search.blur();
    await openedDesktop().settle();
    search.focus();
    await openedDesktop().settle();
    await wait(80);
    assert.equal(keyboard.shown.value, false);
    assert.equal(keyboardElement().hidden, true);
    assert.equal(getComputedStyle(keyboardElement()).display, "none");
  });

  it("lays out at the bottom above the taskbar when touch is the only pointer", async () => {
    system.setTabInput({ touch: true, fine: false });
    const search = taskbarSearch();
    search.blur();
    await openedDesktop().settle();
    search.focus();
    await until(() => keyboard.shown.value && !keyboardElement().hidden);
    const taskbar = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--layout-taskbar")) || 52;
    await until(() => {
      const rect = keyboardElement().getBoundingClientRect();
      return Math.round(rect.bottom) === Math.round(window.innerHeight - taskbar);
    }, 3000);
    const rect = keyboardElement().getBoundingClientRect();
    assert.equal(getComputedStyle(keyboardElement()).position, "fixed");
    assert.ok(rect.width <= 720, "a sensible maximum width");
    assert.ok(Math.abs(rect.left + rect.width / 2 - window.innerWidth / 2) <= 1, "centred");
    assert.ok(Number(getComputedStyle(keyboardElement()).zIndex) > 5, "above windows");
    assert.ok(rect.bottom <= search.getBoundingClientRect().top + 1, "not covering the search field");
    assert.ok(keyboardElement().querySelectorAll(".keyrow").length >= 4, "the same rows");
    search.blur();
    await openedDesktop().settle();
    await until(() => !keyboard.shown.value);
    system.setTabInput({ touch: false, fine: false });
  });
});
