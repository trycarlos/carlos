import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
import {
  CLEAR_SELECTION_CODE,
  CUT_CODE,
  SELECT_ALL_CODE,
  SELECTION_TEXT_CODE,
  selectionMessage,
  selectionScript,
} from "../src/lib/selection-script.js";
import { linkScript } from "../src/lib/layers/links.js";
import { heldLink } from "../src/lib/held-link.js";

/** @type {HTMLIFrameElement[]} */
const frames = [];

afterEach(() => {
  for (const frame of frames.splice(0)) frame.remove();
});

/**
 * @param {number} ms
 * @returns {Promise<void>}
 */
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * @param {Window & typeof globalThis} win
 * @param {number} [count]
 * @returns {Promise<void>}
 */
const nextFrames = async (win, count = 2) => {
  for (let i = 0; i < count; i++) await new Promise((resolve) => win.requestAnimationFrame(() => resolve(undefined)));
};

/**
 * @param {string} token
 * @param {{ accent: string, handle: number }} [look]
 * @returns {Promise<{ frame: HTMLIFrameElement, doc: Document, win: Window & typeof globalThis, logs: string[] }>}
 */
const openFrame = async (token, look = { accent: "#4c8dff", handle: 22 }) => {
  const frame = document.createElement("iframe");
  frame.style.display = "block";
  frame.style.width = "420px";
  frame.style.height = "320px";
  frame.style.border = "0";
  document.body.append(frame);
  frames.push(frame);
  const doc = frame.contentDocument;
  const win = /** @type {(Window & typeof globalThis) | null} */ (frame.contentWindow);
  if (doc === null || win === null) throw new Error("the frame has no document");
  doc.body.style.margin = "0";
  doc.body.style.font = "16px/20px sans-serif";
  /** @type {string[]} */
  const logs = [];
  win.console.log = (...parts) => logs.push(parts.map(String).join(" "));
  new win.Function(selectionScript(token, look))();
  return { frame, doc, win, logs };
};

/**
 * @param {string[]} logs
 * @param {string} token
 * @returns {import("../src/lib/selection-script.js").SelectionMessage[]}
 */
const reports = (logs, token) => {
  /** @type {import("../src/lib/selection-script.js").SelectionMessage[]} */
  const parsed = [];
  for (const log of logs) {
    const message = selectionMessage(token, log);
    if (message !== null) parsed.push(message);
  }
  return parsed;
};

/**
 * @param {Window & typeof globalThis} win
 * @param {Element} target
 * @param {number} x
 * @param {number} y
 * @returns {MouseEvent}
 */
const touchMenu = (win, target, x, y) => {
  const globals = /** @type {{ InputDeviceCapabilities?: new (init: { firesTouchEvents: boolean }) => unknown }} */ (/** @type {unknown} */ (win));
  const capabilities = typeof globals.InputDeviceCapabilities === "function"
    ? new globals.InputDeviceCapabilities({ firesTouchEvents: true })
    : { firesTouchEvents: true };
  const event = new win.MouseEvent("contextmenu", /** @type {MouseEventInit} */ (/** @type {unknown} */ ({
    bubbles: true,
    cancelable: true,
    composed: true,
    clientX: x,
    clientY: y,
    sourceCapabilities: capabilities,
  })));
  const described = /** @type {{ sourceCapabilities?: unknown }} */ (/** @type {unknown} */ (event));
  if (!described.sourceCapabilities) Object.defineProperty(event, "sourceCapabilities", { value: capabilities });
  target.dispatchEvent(event);
  return event;
};

/**
 * @param {Window & typeof globalThis} win
 * @param {Element} target
 * @returns {MouseEvent}
 */
const mouseMenu = (win, target) => {
  const event = new win.MouseEvent("contextmenu", { bubbles: true, cancelable: true });
  target.dispatchEvent(event);
  return event;
};

/**
 * @param {Document} doc
 * @param {Window & typeof globalThis} win
 * @param {string} sentence
 * @param {string} word
 * @returns {{ paragraph: HTMLParagraphElement, x: number, y: number }}
 */
const selectWord = (doc, win, sentence, word) => {
  const paragraph = doc.createElement("p");
  paragraph.textContent = sentence;
  paragraph.style.margin = "20px";
  paragraph.style.width = "360px";
  doc.body.append(paragraph);
  const node = paragraph.firstChild;
  if (node === null || node.nodeType !== 3) throw new Error("no text node");
  const at = sentence.indexOf(word);
  const range = doc.createRange();
  range.setStart(node, at);
  range.setEnd(node, at + word.length);
  const selection = win.getSelection();
  if (selection === null) throw new Error("no selection");
  selection.removeAllRanges();
  selection.addRange(range);
  const rect = range.getBoundingClientRect();
  return { paragraph, x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
};

describe("the selection script in a frame", () => {
  it("takes over a touch long press's selection, draws handles, and reports it gone when it collapses", async () => {
    const token = "tok-p-1";
    const { doc, win, logs } = await openFrame(token);
    const { paragraph, x, y } = selectWord(doc, win, "The quick brown fox jumps", "quick");
    const event = touchMenu(win, paragraph, x, y);
    assert.equal(event.defaultPrevented, true);
    await wait(240);
    const selection = win.getSelection();
    assert.ok(selection !== null);
    assert.equal(selection.toString(), "quick");
    const list = reports(logs, token);
    const last = list[list.length - 1];
    assert.ok(last?.selection !== null && last?.selection !== undefined);
    assert.equal(last.selection.collapsed, false);
    assert.equal(last.selection.editable, false);
    assert.ok(last.selection.start.h > 0);
    assert.ok(last.selection.box.w > 0);
    assert.equal(last.moving, false);
    const host = doc.querySelector("carlos-selection-handles");
    assert.ok(host !== null);
    assert.equal(host.parentElement, doc.documentElement);

    const right = mouseMenu(win, paragraph);
    assert.equal(right.defaultPrevented, true);

    selection.collapseToEnd();
    await wait(80);
    const after = reports(logs, token);
    assert.equal(after[after.length - 1]?.selection, null);
    assert.equal(doc.querySelector("carlos-selection-handles"), null);
  });

  it("selects all and clears the selection through the action codes", async () => {
    const token = "tok-p-2";
    const { doc, win, logs } = await openFrame(token);
    const { paragraph, x, y } = selectWord(doc, win, "alpha beta gamma", "beta");
    touchMenu(win, paragraph, x, y);
    await wait(240);
    assert.equal(win.eval(SELECTION_TEXT_CODE), "beta");

    win.eval(SELECT_ALL_CODE);
    await nextFrames(win);
    const all = win.getSelection();
    assert.ok(all !== null);
    assert.match(all.toString(), /alpha beta gamma/);
    const selected = reports(logs, token).filter((item) => item.selection !== null);
    assert.ok(selected.length > 0);
    assert.ok(doc.querySelector("carlos-selection-handles") !== null);

    win.eval(CLEAR_SELECTION_CODE);
    await nextFrames(win);
    assert.equal(all.isCollapsed, true);
    const after = reports(logs, token);
    assert.equal(after[after.length - 1]?.selection, null);
    assert.equal(doc.querySelector("carlos-selection-handles"), null);
  });

  it("handles a field's word, cuts it, offers paste on an empty field and keeps the mouse menu there", async () => {
    const token = "tok-p-3";
    const { doc, win, logs } = await openFrame(token);
    const area = doc.createElement("textarea");
    area.style.display = "block";
    area.style.margin = "20px";
    area.style.width = "300px";
    area.style.height = "80px";
    area.style.font = "16px/20px sans-serif";
    area.value = "hello brave world";
    doc.body.append(area);
    area.focus();
    area.setSelectionRange(6, 11);
    const rect = area.getBoundingClientRect();
    const event = touchMenu(win, area, rect.left + 40, rect.top + 10);
    assert.equal(event.defaultPrevented, true);
    await wait(240);
    assert.deepEqual([area.selectionStart, area.selectionEnd], [6, 11]);
    assert.equal(win.eval(SELECTION_TEXT_CODE), "brave");
    const fieldReport = reports(logs, token).pop();
    assert.equal(fieldReport?.selection?.editable, true);
    assert.equal(fieldReport?.selection?.collapsed, false);
    assert.equal(doc.querySelector("carlos-selection-handles"), null);

    /** @type {number} */
    let inputs = 0;
    area.addEventListener("input", () => {
      inputs += 1;
    });
    assert.equal(win.eval(CUT_CODE), "brave");
    assert.equal(area.value, "hello  world");
    assert.equal(inputs > 0, true);
    await nextFrames(win);
    assert.equal(reports(logs, token).pop()?.selection, null);

    assert.equal(mouseMenu(win, area).defaultPrevented, false);

    const empty = doc.createElement("textarea");
    empty.style.display = "block";
    empty.style.margin = "20px";
    empty.style.width = "300px";
    empty.style.height = "80px";
    empty.style.font = "16px/20px sans-serif";
    doc.body.append(empty);
    empty.focus();
    const emptyRect = empty.getBoundingClientRect();
    touchMenu(win, empty, emptyRect.left + 20, emptyRect.top + 10);
    await nextFrames(win);
    const pasteReport = reports(logs, token).pop();
    assert.equal(pasteReport?.selection?.editable, true);
    assert.equal(pasteReport?.selection?.collapsed, true);
    assert.equal(win.eval(SELECTION_TEXT_CODE), "");

    /** @type {number} */
    let pasted = 0;
    empty.addEventListener("input", () => {
      pasted += 1;
    });
    doc.execCommand("insertText", false, "pasted");
    await nextFrames(win);
    assert.equal(empty.value, "pasted");
    assert.equal(pasted > 0, true);
    await wait(40);
    assert.equal(reports(logs, token).pop()?.selection, null);
  });

  it("reports moving while scroll reports arrive, then once more when they stop, and closes on a page selection", async () => {
    const token = "tok-p-4";
    const { doc, win, logs } = await openFrame(token);
    const { paragraph, x, y } = selectWord(doc, win, "The quick brown fox jumps", "quick");
    touchMenu(win, paragraph, x, y);
    await wait(240);
    const start = logs.length;
    win.dispatchEvent(new win.Event("scroll"));
    await nextFrames(win, 2);
    const whileScrolling = reports(logs.slice(start), token);
    assert.ok(whileScrolling.some((item) => item.moving === true && item.selection !== null));
    await wait(320);
    const settled = reports(logs.slice(start), token);
    const last = settled[settled.length - 1];
    assert.ok(last?.selection !== null && last?.selection !== undefined);
    assert.equal(last.moving, false);

    const node = paragraph.firstChild;
    if (node === null || node.nodeType !== 3) throw new Error("no text node");
    const range = doc.createRange();
    range.setStart(node, 10);
    range.setEnd(node, 15);
    const selection = win.getSelection();
    if (selection === null) throw new Error("no selection");
    selection.removeAllRanges();
    selection.addRange(range);
    await wait(80);
    const after = reports(logs, token);
    assert.equal(after[after.length - 1]?.selection, null);
    assert.equal(doc.querySelector("carlos-selection-handles"), null);
  });
});

/**
 * @param {string} token
 * @returns {Promise<{ frame: HTMLIFrameElement, doc: Document, win: Window & typeof globalThis, logs: string[] }>}
 */
const openLinkFrame = async (token) => {
  const frame = document.createElement("iframe");
  frame.style.display = "block";
  frame.style.width = "420px";
  frame.style.height = "320px";
  frame.style.border = "0";
  document.body.append(frame);
  frames.push(frame);
  const doc = frame.contentDocument;
  const win = /** @type {(Window & typeof globalThis) | null} */ (frame.contentWindow);
  if (doc === null || win === null) throw new Error("the frame has no document");
  /** @type {string[]} */
  const logs = [];
  win.console.log = (...parts) => logs.push(parts.map(String).join(" "));
  new win.Function(linkScript(token, { hold: true }))();
  return { frame, doc, win, logs };
};

describe("the links script's hold listener in a frame", () => {
  it("reports a held link once, cancels the menu and clears the selection", async () => {
    const token = "tok-l-1";
    const { doc, win, logs } = await openLinkFrame(token);
    const anchor = doc.createElement("a");
    anchor.href = "https://example.com/story";
    anchor.textContent = "The  story";
    doc.body.append(anchor);
    const paragraph = doc.createElement("p");
    paragraph.textContent = "selected text";
    doc.body.append(paragraph);
    const range = doc.createRange();
    range.selectNodeContents(paragraph);
    const selection = win.getSelection();
    if (selection === null) throw new Error("no selection");
    selection.removeAllRanges();
    selection.addRange(range);
    /** @type {number} */
    let later = 0;
    doc.addEventListener("contextmenu", () => {
      later += 1;
    }, true);
    const event = touchMenu(win, anchor, 10, 10);
    assert.equal(event.defaultPrevented, true);
    assert.equal(later, 0);
    assert.equal(selection.toString(), "");
    const reported = logs.map((line) => heldLink(token, line)).filter((item) => item !== null);
    assert.equal(reported.length, 1);
    assert.deepEqual(reported[0], { url: "https://example.com/story", title: "The story" });
  });

  it("keeps a link and its image from being dragged while a finger is on them, and puts both back", async () => {
    const { doc, win } = await openLinkFrame("tok-l-5");
    const anchor = doc.createElement("a");
    anchor.href = "https://example.com/story";
    const image = doc.createElement("img");
    image.setAttribute("style", "width: 20px;");
    anchor.append(image);
    doc.body.append(anchor);
    const drag = (/** @type {HTMLElement} */ node) => node.style.getPropertyValue("-webkit-user-drag");
    image.dispatchEvent(new win.Event("touchstart", { bubbles: true, composed: true }));
    assert.deepEqual([drag(anchor), drag(image)], ["none", "none"]);
    image.dispatchEvent(new win.Event("touchend", { bubbles: true, composed: true }));
    assert.equal(anchor.hasAttribute("style"), false);
    assert.equal(image.getAttribute("style"), "width: 20px;");
  });

  it("finds a link inside a shadow root", async () => {
    const token = "tok-l-2";
    const { doc, win, logs } = await openLinkFrame(token);
    const host = doc.createElement("div");
    doc.body.append(host);
    const shadow = host.attachShadow({ mode: "open" });
    const anchor = doc.createElement("a");
    anchor.href = "https://shadow.example/page";
    anchor.textContent = "Inside";
    shadow.append(anchor);
    const event = touchMenu(win, anchor, 10, 10);
    assert.equal(event.defaultPrevented, true);
    const reported = logs.map((line) => heldLink(token, line)).filter((item) => item !== null);
    assert.deepEqual(reported[0], { url: "https://shadow.example/page", title: "Inside" });
  });

  it("uses an image's alt text inside a link", async () => {
    const token = "tok-l-3";
    const { doc, win, logs } = await openLinkFrame(token);
    const anchor = doc.createElement("a");
    anchor.href = "https://pic.example/photo";
    const image = doc.createElement("img");
    image.alt = "A photo";
    anchor.append(image);
    doc.body.append(anchor);
    const event = touchMenu(win, image, 10, 10);
    assert.equal(event.defaultPrevented, true);
    const reported = logs.map((line) => heldLink(token, line)).filter((item) => item !== null);
    assert.deepEqual(reported[0], { url: "https://pic.example/photo", title: "A photo" });
  });

  it("leaves a mouse right click, a tel: link and plain text alone", async () => {
    const token = "tok-l-4";
    const { doc, win, logs } = await openLinkFrame(token);
    const anchor = doc.createElement("a");
    anchor.href = "https://example.com/";
    anchor.textContent = "web";
    const phone = doc.createElement("a");
    phone.href = "tel:123";
    phone.textContent = "call";
    const paragraph = doc.createElement("p");
    paragraph.textContent = "plain text";
    doc.body.append(anchor, phone, paragraph);
    assert.equal(mouseMenu(win, anchor).defaultPrevented, false);
    assert.equal(touchMenu(win, phone, 10, 10).defaultPrevented, false);
    assert.equal(touchMenu(win, paragraph, 10, 10).defaultPrevented, false);
    assert.deepEqual(logs, []);
  });
});
