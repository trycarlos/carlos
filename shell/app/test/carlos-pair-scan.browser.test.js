import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { openPage } from "@lightstart/app/web/test";
import { encode } from "@lightstart/qr";
import { pairLink } from "@carlos/pair";
import { demoStores } from "./fixtures/demo-worker.js";
import manifest from "../.light/app.js";
import carlosAi from "../src/controllers/carlos-ai.js";
import settings from "../src/controllers/settings.js";
import windows from "../src/controllers/windows.js";

/** @type {Awaited<ReturnType<typeof openPage>> | null} */
let page = null;

const opened = () => {
  if (page === null) throw new Error("the page is not open");
  return page;
};

/** Draw a QR code into a JPEG and answer its base64. @param {string} text @returns {string} */
const jpegOf = (text) => {
  const matrix = encode(text, { level: "M" });
  const margin = 4;
  const scale = Math.max(3, Math.floor(640 / (matrix.size + margin * 2)));
  const size = (matrix.size + margin * 2) * scale;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const context = canvas.getContext("2d");
  if (context === null) throw new Error("a canvas is not here");
  context.fillStyle = "#ffffff";
  context.fillRect(0, 0, size, size);
  context.fillStyle = "#000000";
  for (let y = 0; y < matrix.size; y += 1)
    for (let x = 0; x < matrix.size; x += 1)
      if (matrix.modules[y * matrix.size + x] === 1) context.fillRect((x + margin) * scale, (y + margin) * scale, scale, scale);
  return /** @type {string} */ (canvas.toDataURL("image/jpeg", 0.95).split(",")[1]);
};

const link = pairLink({
  address: "http://192.168.1.5:8765",
  hostKey: new Uint8Array(32).fill(7),
  secret: new Uint8Array(16).fill(9),
  hostName: "Test Mac",
});

describe("Pairing a computer by a scanned code", () => {
  const scan = { started: 0, stopped: 0 };

  before(async () => {
    const frames = [
      { seq: 1, jpeg: jpegOf("https://example.com") },
      { seq: 2, jpeg: jpegOf(link) },
    ];
    carlosAi.use({
      call: {
        scanStart() {
          scan.started += 1;
        },
        scanFrame(after) {
          return frames.find((frame) => frame.seq > after) ?? null;
        },
        scanStop() {
          scan.stopped += 1;
        },
      },
      pairWithLink: async ({ link: read }) => {
        assert.equal(read, link, "the link the scan read reaches pairWithLink");
        await new Promise((resolve) => setTimeout(resolve, 250));
        return { hostKey: "aG9zdA==", hostName: "Test Mac", phoneId: "phone-1", url: "http://192.168.1.5:8765" };
      },
    });
    page = await openPage(manifest, { args: { backend: "demo", setup: "skip", boot: "fast", tiles: "dark" }, stores: demoStores() });
    windows.open("settings");
    await opened().find("carlos-app-settings");
    settings.setPage("ai");
    await opened().find("carlos-settings-ai");
  });

  after(async () => {
    await page?.stop();
    page = null;
  });

  it("reads the link out of the frame and reaches the paired state", async () => {
    carlosAi.openPairing();
    carlosAi.setPairMethod("scan");
    await opened().shows("Pairing with Test Mac", { timeout: 5000 });
    await opened().shows("Paired with Test Mac", { timeout: 5000 });
    assert.equal(scan.started, 1);
    assert.equal(scan.stopped, 1, "the camera stops once the code is read");
  });
});
