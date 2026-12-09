import assert from "node:assert/strict";
import { describe, it } from "node:test";

/**
 * @param {Element} element
 * @param {{ shiftKey?: boolean, ctrlKey?: boolean, metaKey?: boolean }} [mods]
 */
const click = (element, mods = {}) => {
  element.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, ...mods }));
};

describe("the files in a wide window", () => {
  it("switches details and icons and selects with Shift and Ctrl", async () => {
    Reflect.set(globalThis, "__carlosDev", {});
    const { openPage } = await import("@lightstart/app/web/test");
    const { default: manifest } = await import("../.light/app.js");
    const page = await openPage(manifest, { path: "/" });
    try {
      await page.shows("Downloads");
      assert.equal(document.documentElement.dataset.size, "expanded");
      const rows = Array.from(document.querySelectorAll(".row"));
      assert.ok(rows.length >= 5, "the demo home has rows");

      const view = document.querySelector('carlos-command-bar button[aria-label="View"]');
      assert.ok(view instanceof HTMLElement, "the desktop has a View command");
      click(view);
      await page.settle();
      assert.ok(document.querySelector(".grid .tile") instanceof HTMLElement, "the icons view draws tiles");
      assert.equal(document.querySelector(".row"), null, "the details rows are gone while the icons show");

      const wide = document.querySelector('carlos-command-bar:not([hidden]) button[aria-label="View"]') ?? document.querySelector('carlos-command-bar button[aria-label="View"]');
      assert.ok(wide instanceof HTMLElement);
      click(wide);
      await page.settle();
      assert.equal(document.querySelector(".grid"), null, "the details view returns");

      const list = Array.from(document.querySelectorAll(".row"));
      click(list[0]);
      await page.settle();
      assert.equal(document.querySelectorAll(".row.on").length, 1, "a click selects one");
      click(list[2], { shiftKey: true });
      await page.settle();
      assert.equal(document.querySelectorAll(".row.on").length, 3, "Shift extends from the anchor");
      click(list[4], { ctrlKey: true });
      await page.settle();
      assert.equal(document.querySelectorAll(".row.on").length, 4, "Ctrl adds one");
      const chosen = Array.from(document.querySelectorAll(".row.on")).map((row) => /** @type {HTMLElement} */ (row).dataset.name);
      assert.deepEqual(chosen, [list[0], list[1], list[2], list[4]].map((row) => /** @type {HTMLElement} */ (row).dataset.name));
    } finally {
      Reflect.deleteProperty(globalThis, "__carlosDev");
      await page.stop();
    }
  });
});
