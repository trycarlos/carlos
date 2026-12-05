import assert from "node:assert/strict";
import { describe, it } from "node:test";

/**
 * Open the served page in a frame of the given size.
 * @param {string} src
 * @param {number} width
 * @param {number} height
 * @returns {Promise<HTMLIFrameElement>}
 */
const open = async (src, width, height) => {
  const frame = document.createElement("iframe");
  frame.style.cssText = `width: ${width}px; height: ${height}px; border: 0`;
  frame.src = src;
  const loaded = new Promise((resolve, reject) => {
    frame.addEventListener("load", () => resolve(undefined), { once: true });
    frame.addEventListener("error", reject, { once: true });
  });
  document.body.append(frame);
  await loaded;
  return frame;
};

/**
 * Wait for the page in the frame to draw its hero.
 * @param {HTMLIFrameElement} frame
 * @returns {Promise<Document>}
 */
const ready = async (frame) => {
  const doc = frame.contentDocument;
  if (doc === null) throw new Error("the frame has no document");
  const end = Date.now() + 8000;
  while (doc.querySelector(".hero") === null) {
    if (Date.now() >= end) throw new Error("the page did not render");
    await new Promise((resolve) => setTimeout(resolve, 30));
  }
  await new Promise((resolve) => setTimeout(resolve, 300));
  return doc;
};

/**
 * Wait until the page satisfies a predicate.
 * @param {() => boolean} done
 */
const until = async (done) => {
  const end = Date.now() + 8000;
  while (!done()) {
    if (Date.now() >= end) throw new Error("the page did not settle");
    await new Promise((resolve) => setTimeout(resolve, 30));
  }
};

/**
 * @param {Document} doc
 * @returns {HTMLAnchorElement}
 */
const fullscreen = (doc) => {
  const link = /** @type {HTMLAnchorElement | null} */ (doc.querySelector("site-phone a.fullscreen"));
  if (link === null) throw new Error("the phone has no full-screen link");
  return link;
};

describe("the Device control on a desktop", () => {
  it("hides the full-screen link in Phone mode and shows it in Desktop mode at 1440 x 900", async () => {
    const frame = await open("/?os=http://127.0.0.1:9/no-os", 1440, 900);
    try {
      const win = frame.contentWindow;
      const doc = await ready(frame);
      if (win === null) throw new Error("the frame has no window");

      const device = doc.querySelector("site-phone .controls .control.device");
      assert.ok(device !== null, "the Device control is missing");
      assert.equal(win.getComputedStyle(fullscreen(doc)).display, "none", "the full-screen link shows in Phone mode");

      const trigger = device.querySelector('[data-picker="device"]');
      if (trigger === null) throw new Error("the Device control has no trigger");
      /** @type {HTMLElement} */ (trigger).click();
      await until(() => doc.querySelector("site-phone .menu-device[data-open]") !== null);
      const buttons = [...device.querySelectorAll(".menu-device .device-item")];
      const desktop = buttons.find((button) => button.textContent?.trim() === "Desktop");
      if (desktop === undefined) throw new Error("the Device menu has no Desktop item");
      /** @type {HTMLElement} */ (desktop).click();
      await until(() => win.getComputedStyle(fullscreen(doc)).display !== "none");

      const inner = doc.querySelector(".screen iframe");
      if (inner === null) throw new Error("the screen has no frame");
      assert.equal(parseFloat(win.getComputedStyle(inner).width), 1440);
      assert.equal(parseFloat(win.getComputedStyle(inner).height), 900);
      const wide = doc.querySelector(".phone");
      if (wide === null) throw new Error("the phone has no frame");
      const rect = wide.getBoundingClientRect();
      assert.ok(rect.width > rect.height, `the frame is ${rect.width} x ${rect.height}, not wider than tall`);
    } finally {
      frame.remove();
    }
  });
});

describe("the Device control on a phone", () => {
  it("is absent and leaves the full-screen link at 393 x 873", async () => {
    const frame = await open("/?os=http://127.0.0.1:9/no-os", 393, 873);
    try {
      const win = frame.contentWindow;
      const doc = await ready(frame);
      if (win === null) throw new Error("the frame has no window");

      await until(() => doc.querySelector("site-phone .controls .control.device") === null);
      assert.equal(doc.querySelector("site-phone .controls .control.device"), null, "the Device dropdown is on a phone");

      const layout = doc.querySelector('site-phone [data-control="layout"]');
      const theme = doc.querySelector('site-phone [data-control="theme"]');
      if (layout === null || theme === null) throw new Error("Layout and Theme are not both drawn");
      for (const control of [layout, theme]) {
        assert.notEqual(win.getComputedStyle(control).display, "none");
        assert.ok(control.getBoundingClientRect().width > 0);
      }
      const layoutRect = layout.getBoundingClientRect();
      const themeRect = theme.getBoundingClientRect();
      assert.ok(Math.abs(layoutRect.top - themeRect.top) < 2, "Layout and Theme are not in one row");
      assert.ok(layoutRect.right <= themeRect.left + 1, "Layout and Theme overlap");
      const root = doc.documentElement;
      assert.ok(root.scrollWidth <= win.innerWidth + 1, `the page is ${root.scrollWidth} px wide inside ${win.innerWidth} px`);
      assert.ok(win.getComputedStyle(fullscreen(doc)).display !== "none", "the full-screen link is hidden on a phone");
    } finally {
      frame.remove();
    }
  });
});
