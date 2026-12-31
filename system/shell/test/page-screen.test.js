import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { canPageFullScreen } from "../src/lib/page-screen.js";

describe("the page's full screen", () => {
  it("is offered in a browser tab where the Fullscreen API is enabled, never with controlled frames", () => {
    assert.equal(canPageFullScreen({ controlledFrames: false, fullscreenEnabled: true }), true);
    assert.equal(canPageFullScreen({ controlledFrames: true, fullscreenEnabled: true }), false);
    assert.equal(canPageFullScreen({ controlledFrames: false, fullscreenEnabled: false }), false);
    assert.equal(canPageFullScreen({ controlledFrames: true, fullscreenEnabled: false }), false);
  });
});
