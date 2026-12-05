import assert from "node:assert/strict";
import { describe, it } from "node:test";

/**
 * Open the served page in a frame of the given size.
 * @param {string} src
 * @param {number} [width]
 * @param {number} [height]
 * @returns {Promise<HTMLIFrameElement>}
 */
const open = async (src, width = 375, height = 812) => {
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

describe("the page at a phone's width", () => {
  it("has no horizontal overflow at 375 px", async () => {
    const frame = await open("/?os=http://127.0.0.1:9/no-os");
    try {
      const win = frame.contentWindow;
      const doc = await ready(frame);
      if (win === null) throw new Error("the frame has no window");
      const root = doc.documentElement;
      assert.ok(root.scrollWidth <= win.innerWidth + 1, `the page is ${root.scrollWidth} px wide inside ${win.innerWidth} px`);
      assert.ok(doc.body.scrollWidth <= win.innerWidth + 1, `the body is ${doc.body.scrollWidth} px wide inside ${win.innerWidth} px`);
    } finally {
      frame.remove();
    }
  });

  it("frames the OS in the visitor's own shape at 393 x 873", async () => {
    const frame = await open("/?os=http://127.0.0.1:9/no-os", 393, 873);
    try {
      const win = frame.contentWindow;
      const doc = await ready(frame);
      if (win === null) throw new Error("the frame has no window");
      const screen = doc.querySelector(".screen");
      if (screen === null) throw new Error("the phone has no screen");
      const rect = screen.getBoundingClientRect();
      const want = 393 / 873;
      const got = rect.width / rect.height;
      assert.ok(Math.abs(got - want) <= want * 0.01, `the screen is ${rect.width} x ${rect.height}, aspect ${got}, not ${want}`);
      const inner = screen.querySelector("iframe");
      if (inner === null) throw new Error("the screen has no frame");
      assert.equal(parseFloat(win.getComputedStyle(inner).width), 393);
      assert.equal(parseFloat(win.getComputedStyle(inner).height), 873);
      const root = doc.documentElement;
      assert.ok(root.scrollWidth <= win.innerWidth + 1, `the page is ${root.scrollWidth} px wide inside ${win.innerWidth} px`);
    } finally {
      frame.remove();
    }
  });
});
