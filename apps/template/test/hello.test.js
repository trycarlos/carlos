import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { capabilityText, refusalText } from "../src/lib/capabilities.js";

describe("what the screen says", () => {
  it("lists the granted capabilities, or none, and shows a refusal's own reason", () => {
    assert.equal(capabilityText(null), "none");
    assert.equal(capabilityText({ capabilities: [] }), "none");
    assert.equal(
      capabilityText({ capabilities: ["notifications", "system:battery"] }),
      "notifications, system:battery",
    );
    assert.equal(refusalText(new Error("Hello may not use notifications")), "Hello may not use notifications");
    assert.equal(refusalText("no"), "no");
  });
});
