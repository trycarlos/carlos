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
import { typeCode, typeInto } from "../src/attach/type.js";
import { fieldScript } from "../src/lib/frame.js";
import { createSuggest } from "../src/lib/suggest.js";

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
      focus: () => undefined,
      type: async (op) => {
        calls.push("text" in op ? ["insertText", op.text] : ["pressKey", op.key]);
        return typeInto(op);
      },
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
    assert.equal(recorded("pressKey").length, 3);
    assert.equal(document.activeElement, input());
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
    keyboard.frameField(true, { focus: () => undefined, type: async () => [true] }, { type: "tel" });
    await opened().settle();
    assert.equal(keyboard.layer.value, "pad");
    assert.equal(keyboard.padKey.value, "+");
    keyboard.fieldLeft();
  });

  it("shows a chosen keyboard package in its frame, and its own keys again when it never draws", async () => {
    await focusField("m");
    /** @type {import("../../contract.ts").App} */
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
    /** @param {string} id @returns {import("../../contract.ts").App} */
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
    const target = { focus: () => undefined, type: async (/** @type {unknown} */ op) => { ops.push(op); return [false, true]; } };
    keyboard.frameField(true, target);
    for (const key of ["char:w", "char:o", "char:r", "char:d"]) await tap(keyOf(key));
    await tap(keyOf("action:backspace"));
    await until(() => ops.length === 5);
    assert.deepEqual(ops, [{ text: "w" }, { text: "o" }, { text: "r" }, { text: "d" }, { key: "Backspace" }]);
    assert.equal(recorded("insertText").length, 0, "nothing went to the shell's page");
    keyboard.fieldLeft();
  });

  it("falls back to the shell's page when none of the frame's frames has a field focused", async () => {
    keyboard.frameField(true, { focus: () => undefined, type: async () => [false] });
    await tap(keyOf("char:z"));
    await until(() => recorded("insertText").includes("z"));
    keyboard.fieldLeft();
  });

  it("drops the frame when a field of the shell's own takes the focus", async () => {
    let ran = 0;
    keyboard.frameField(true, { focus: () => undefined, type: async () => { ran += 1; return [true]; } });
    await focusField("m");
    await tap(keyOf("char:k"));
    await until(() => input().value === "mk");
    assert.equal(ran, 0);
  });

  it("stays up when a press takes the focus from the frame's field, even a key held down", async () => {
    keyboard.frameField(true, { focus: () => undefined, type: async () => [true] });
    await wait(900);
    const at = down(keyOf("char:q"));
    keyboard.frameField(false, { focus: () => undefined, type: async () => [true] });
    await wait(500);
    assert.equal(keyboard.shown.value, true, "still up while the key is held");
    point(keyboardElement(), "pointerup", at);
    await wait(700);
    assert.equal(keyboard.shown.value, true);
    keyboard.fieldLeft();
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

  it("answers false where no field has the focus", () => {
    /** @type {HTMLElement} */ (document.activeElement)?.blur?.();
    assert.equal(type({ text: "a" }), false);
  });
});
