import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { cameraLabel, isCameras, isPhoto, nextCamera, openPhoto, photoRoute, thumbnailAfter } from "../src/lib/camera.js";

const two = { current: "ultrawide", cameras: [{ id: "ultrawide", label: "Ultrawide · 8 MP" }, { id: "macro", label: "Macro · 5 MP" }] };

describe("the camera's choices", () => {
  it("names the lens in use, or the app's word when the backend names none", () => {
    assert.equal(cameraLabel(two, "Camera"), "Ultrawide · 8 MP");
    assert.equal(cameraLabel({ current: "", cameras: two.cameras }, "Camera"), "Camera");
    assert.equal(cameraLabel({ current: "", cameras: [] }, "Camera"), "Camera");
  });

  it("switches to the next lens, wrapping to the first", () => {
    assert.deepEqual(nextCamera(two), { id: "macro", label: "Macro · 5 MP" });
    assert.deepEqual(nextCamera({ current: "macro", cameras: two.cameras }), { id: "ultrawide", label: "Ultrawide · 8 MP" });
    assert.equal(nextCamera({ current: "macro", cameras: [two.cameras[1]] }), null);
    assert.equal(nextCamera({ current: "", cameras: [] }), null);
  });

  it("checks the shapes the backend answers", () => {
    assert.equal(isCameras(two), true);
    assert.equal(isCameras({ current: "", cameras: [] }), true);
    assert.equal(isCameras({ current: "", cameras: [{ id: "x" }] }), false);
    assert.equal(isCameras(null), false);
    assert.equal(isPhoto({ path: "Pictures/IMG_1.jpg", preview: "data:image/jpeg;base64,AA" }), true);
    assert.equal(isPhoto({ path: "Pictures/IMG_1.jpg" }), false);
  });
});

describe("opening the photo in Photos", () => {
  it("tries the photo's route, then Photos alone when Photos takes no route", async () => {
    /** @type {[string, unknown[] | undefined][]} */
    const calls = [];
    const carlos = {
      request: async (/** @type {string} */ method, /** @type {unknown[] | undefined} */ args) => {
        calls.push([method, args]);
        if (calls.length === 1) throw new Error("photos takes no route");
        return true;
      },
    };
    await openPhoto(carlos, "Pictures/IMG_20261208_101010.jpg");
    assert.deepEqual(calls, [
      ["apps.open", ["photos", "/photo/IMG_20261208_101010.jpg"]],
      ["apps.open", ["photos"]],
    ]);
  });

  it("encodes the file name and sends the fallback only after a failure", async () => {
    assert.equal(photoRoute("Pictures/a b&c.jpg"), "/photo/a%20b%26c.jpg");
    /** @type {[string, unknown[] | undefined][]} */
    const calls = [];
    const carlos = {
      request: async (/** @type {string} */ method, /** @type {unknown[] | undefined} */ args) => {
        calls.push([method, args]);
        return true;
      },
    };
    await openPhoto(carlos, "Pictures/IMG_1.jpg");
    assert.deepEqual(calls, [["apps.open", ["photos", "/photo/IMG_1.jpg"]]]);
  });
});

describe("the last photo's thumbnail", () => {
  it("shows the new preview and path", () => {
    assert.deepEqual(thumbnailAfter({ preview: "", path: "" }, { path: "Pictures/IMG_1.jpg", preview: "data:image/jpeg;base64,AA" }), {
      preview: "data:image/jpeg;base64,AA",
      path: "Pictures/IMG_1.jpg",
    });
  });

  it("keeps what was shown when the new photo has no preview", () => {
    assert.deepEqual(thumbnailAfter({ preview: "data:image/jpeg;base64,OLD", path: "Pictures/IMG_0.jpg" }, { path: "Pictures/IMG_1.jpg", preview: "" }), {
      preview: "data:image/jpeg;base64,OLD",
      path: "Pictures/IMG_1.jpg",
    });
  });
});
