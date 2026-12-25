import assert from "node:assert/strict";
import { after, before, beforeEach, describe, it } from "node:test";
import { openPage } from "@lightstart/app/web/test";
import { demoStores } from "./fixtures/demo-worker.js";
import manifest from "../.light/app.js";
import lock from "../src/controllers/lock.js";
import navigation from "../src/controllers/navigation.js";
import selection from "../src/controllers/selection.js";
import system from "../src/controllers/system.js";
import {
  CLEAR_SELECTION_CODE,
  CUT_CODE,
  SELECT_ALL_CODE,
  SELECTION_TEXT_CODE,
} from "../src/lib/selection-script.js";

/** @import { FrameElement } from "../src/lib/frame.js" */
/** @import { SelectionInfo } from "../src/lib/selection.js" */

/** @type {Awaited<ReturnType<typeof openPage>> | null} */
let page = null;

const opened = () => {
  if (page === null) throw new Error("the page is not open");
  return page;
};

/**
 * @param {() => boolean} done
 * @param {number} [timeout]
 * @returns {Promise<void>}
 */
const until = async (done, timeout = 3000) => {
  const end = Date.now() + timeout;
  while (!done()) {
    if (Date.now() >= end) throw new Error("the page did not get there in time");
    await new Promise((resolve) => setTimeout(resolve, 20));
  }
};

const selected = (overrides = {}) => /** @type {SelectionInfo} */ ({
  start: { x: 100, y: 200, h: 20 },
  end: { x: 160, y: 200, h: 20 },
  box: { x: 100, y: 200, w: 60, h: 20 },
  editable: false,
  collapsed: false,
  ...overrides,
});

/** @type {string[]} */
let writes = [];
/** @type {string} */
let text = "hello";

/**
 * @param {{ left?: number, top?: number, width?: number, height?: number }} [rect]
 * @returns {FrameElement & { codes: string[], remove: () => void }}
 */
const fakeFrame = (rect = {}) => {
  const frame = /** @type {FrameElement & { codes: string[] }} */ (/** @type {unknown} */ (document.createElement("div")));
  frame.codes = [];
  /** @type {HTMLElement} */ (/** @type {unknown} */ (frame)).style.cssText = "position:fixed;left:" + (rect.left ?? 0) + "px;top:" + (rect.top ?? 44) + "px;width:" + (rect.width ?? 390) + "px;height:" + (rect.height ?? 700) + "px;pointer-events:none";
  frame.executeScript = (details) => {
    frame.codes.push(details.code);
    if (details.code === SELECTION_TEXT_CODE || details.code === CUT_CODE) return Promise.resolve([{ result: text }]);
    return Promise.resolve(true);
  };
  document.body.append(frame);
  return frame;
};

const barElement = () => /** @type {HTMLElement | null} */ (document.querySelector("carlos-selection-bar .selection-bar"));
const actions = () => {
  const bar = barElement();
  return bar === null ? [] : [...bar.querySelectorAll(".selection-item")].map((item) => item.getAttribute("data-action"));
};

describe("the phone's selection bar", () => {
  before(async () => {
    page = await openPage(manifest, { args: { backend: "demo", setup: "skip", boot: "fast", tiles: "dark" }, stores: demoStores() });
    system.width.value = 390;
    lock.unlock();
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: {
        writeText: async (/** @type {unknown} */ value) => {
          writes.push(String(value));
        },
        readText: async () => "",
      },
    });
    await opened().settle();
  });

  after(async () => {
    await page?.stop();
  });

  beforeEach(async () => {
    selection.hide();
    writes = [];
    text = "hello";
    await opened().settle();
    await until(() => barElement() === null);
  });

  it("appears above the selection at the right place with the read-only actions", async () => {
    const frame = fakeFrame();
    try {
      selection.report(frame, { selection: selected(), moving: false });
      await until(() => barElement() !== null && barElement()?.style.visibility !== "hidden");
      const bar = /** @type {HTMLElement} */ (barElement());
      assert.deepEqual(actions(), ["copy", "selectAll", "share", "search"]);
      const left = parseFloat(bar.style.left);
      const top = parseFloat(bar.style.top);
      const centre = (frame.getBoundingClientRect().left + 100) + 30;
      const expected = Math.max(8, Math.min(390 - 8 - bar.offsetWidth, centre - bar.offsetWidth / 2));
      assert.ok(Math.abs(left - expected) < 1.5, "the bar is centred over the selection, inside the margins");
      assert.ok(top + bar.offsetHeight <= 44 + 200 - 10, "the bar sits above the selection");
    } finally {
      selection.hide();
      frame.remove();
    }
  });

  it("goes below the selection when there is no room above", async () => {
    const frame = fakeFrame();
    try {
      selection.report(frame, { selection: selected({ box: { x: 100, y: 0, w: 60, h: 20 }, start: { x: 100, y: 0, h: 20 }, end: { x: 160, y: 0, h: 20 } }), moving: false });
      await until(() => barElement() !== null && barElement()?.style.visibility !== "hidden");
      const bar = /** @type {HTMLElement} */ (barElement());
      assert.ok(topOf(bar) >= 44 + 20 + 20, "the bar clears the selection and its handles");
    } finally {
      selection.hide();
      frame.remove();
    }
  });

  it("offers the editable actions with Paste, and Paste and Select all alone at a caret", async () => {
    const frame = fakeFrame();
    try {
      selection.report(frame, { selection: selected({ editable: true }), moving: false });
      await until(() => JSON.stringify(actions()) === JSON.stringify(["cut", "copy", "paste", "selectAll", "share", "search"]));
      assert.deepEqual(actions(), ["cut", "copy", "paste", "selectAll", "share", "search"]);

      selection.report(frame, { selection: selected({ editable: true, collapsed: true, box: { x: 100, y: 200, w: 0, h: 20 } }), moving: false });
      await until(() => JSON.stringify(actions()) === JSON.stringify(["paste", "selectAll"]));
      assert.deepEqual(actions(), ["paste", "selectAll"]);
    } finally {
      selection.hide();
      frame.remove();
    }
  });

  it("hides while moving and on a null report, and comes back on the next still report", async () => {
    const frame = fakeFrame();
    try {
      selection.report(frame, { selection: selected(), moving: false });
      await until(() => barElement() !== null);
      selection.report(frame, { selection: selected(), moving: true });
      await until(() => barElement() === null);
      assert.equal(barElement(), null);
      selection.report(frame, { selection: selected(), moving: false });
      await until(() => barElement() !== null);
      selection.report(frame, { selection: null, moving: false });
      await until(() => barElement() === null);
      assert.equal(barElement(), null);
    } finally {
      selection.hide();
      frame.remove();
    }
  });

  it("Copy writes the text and clears the selection", async () => {
    const frame = fakeFrame();
    try {
      selection.report(frame, { selection: selected(), moving: false });
      await until(() => barElement() !== null);
      const copy = /** @type {HTMLButtonElement} */ (document.querySelector('[data-action="copy"]'));
      copy.click();
      await until(() => writes.includes("hello"));
      await until(() => frame.codes.includes(CLEAR_SELECTION_CODE));
      await until(() => barElement() === null);
      assert.ok(frame.codes.includes(SELECTION_TEXT_CODE));
      assert.deepEqual(writes, ["hello"]);
    } finally {
      selection.hide();
      frame.remove();
    }
  });

  it("Select all runs the select-all code", async () => {
    const frame = fakeFrame();
    try {
      selection.report(frame, { selection: selected({ editable: true }), moving: false });
      await until(() => barElement() !== null);
      const button = /** @type {HTMLButtonElement} */ (document.querySelector('[data-action="selectAll"]'));
      button.click();
      await until(() => frame.codes.includes(SELECT_ALL_CODE));
      assert.ok(frame.codes.includes(SELECT_ALL_CODE));
    } finally {
      selection.hide();
      frame.remove();
    }
  });

  it("Back clears the selection in the frame and hides the bar", async () => {
    const frame = fakeFrame();
    try {
      selection.report(frame, { selection: selected(), moving: false });
      await until(() => barElement() !== null);
      assert.equal(navigation.back(), true);
      await until(() => frame.codes.includes(CLEAR_SELECTION_CODE));
      await until(() => barElement() === null);
      assert.equal(selection.selection.value, null);
    } finally {
      selection.hide();
      frame.remove();
    }
  });
});

/** @param {HTMLElement} bar */
function topOf(bar) {
  return parseFloat(bar.style.top);
}
