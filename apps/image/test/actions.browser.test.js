import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { openPage } from "@lightstart/app/web/test";
import manifest from "../.light/app.js";
import { connectImage } from "../src/lib/seams.js";
import { setJobEngine } from "../src/lib/jobs.js";
import studioDoc from "@carlos/studio/controllers/studio-doc.js";

/** @param {() => boolean} check @param {number} [timeout] */
const until = async (check, timeout = 8000) => {
  const end = Date.now() + timeout;
  for (;;) {
    if (check()) return;
    if (Date.now() >= end) throw new Error("timed out waiting");
    await new Promise((resolve) => setTimeout(resolve, 20));
  }
};

const PNG_BASE64 =
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==";

/** @returns {Blob} */
const tinyPng = () => {
  const raw = atob(PNG_BASE64);
  const bytes = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
  return new Blob([bytes], { type: "image/png" });
};

/** @param {string} id @returns {string} */
const srcOf = (id) => {
  const layer = studioDoc.activeTimeline?.layers.find((entry) => entry.id === id);
  return layer && typeof layer.src === "string" ? layer.src : "";
};

describe("an image layer's local actions", () => {
  it("swaps the layer's asset for a cutout and Undo restores the original", async () => {
    await connectImage();
    try {
      localStorage.removeItem("image.model.Xenova/modnet");
    } catch {
      // no storage in this realm
    }
    setJobEngine({
      removeBackground: async () => {
        await new Promise((resolve) => setTimeout(resolve, 10));
        return tinyPng();
      },
    });
    const page = await openPage(manifest, { path: "/project/demo" });
    try {
      await page.find("studio-project-view .project-header");
      await until(() => studioDoc.activeSlug === "demo" && studioDoc.assetsReady);
      assert.equal(srcOf("photo"), "assets/photo.jpg", "the demo starts on its own photo");

      studioDoc.selectClip("photo", "set");
      await until(() => studioDoc.selectedClip?.id === "photo");

      const button = /** @type {HTMLElement} */ (await page.find('[data-image-actions] [data-action="remove-bg"]'));
      button.click();

      const confirm = /** @type {HTMLElement} */ (await page.find('[data-image-actions] [data-action="confirm-bg"]'));
      assert.match(confirm.parentElement?.previousElementSibling?.textContent ?? "", /25 MB/);

      confirm.click();
      await until(() => srcOf("photo").startsWith("assets/cutout-"));
      const cutout = srcOf("photo");
      assert.notEqual(cutout, "assets/photo.jpg");

      await until(() => studioDoc.canUndo);
      await studioDoc.undo();
      await until(() => srcOf("photo") === "assets/photo.jpg");
    } finally {
      setJobEngine(null);
      await page.stop();
    }
  });
});
