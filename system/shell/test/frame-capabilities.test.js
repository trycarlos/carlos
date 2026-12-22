import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { capabilitiesFor } from "../src/lib/frame-capabilities.js";

describe("frame capabilities", () => {
  it("gives a controlled frame every capability and freezes it", () => {
    const capabilities = capabilitiesFor(true);
    assert.deepEqual(capabilities, {
      ownPartition: true,
      scripts: true,
      intercept: true,
      history: true,
      zoom: true,
      anySite: true,
    });
    assert.equal(Object.isFrozen(capabilities), true);
    assert.equal(capabilitiesFor(true), capabilities);
  });

  it("gives an iframe none of them and freezes it", () => {
    const capabilities = capabilitiesFor(false);
    assert.deepEqual(capabilities, {
      ownPartition: false,
      scripts: false,
      intercept: false,
      history: false,
      zoom: false,
      anySite: false,
    });
    assert.equal(Object.isFrozen(capabilities), true);
    assert.equal(capabilitiesFor(false), capabilities);
  });
});
