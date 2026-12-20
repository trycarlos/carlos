import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { bootIsFast } from "../src/controllers/boot.js";

describe("boot", () => {
  it("hands over at once only when asked", () => {
    assert.equal(bootIsFast("fast"), true);
    assert.equal(bootIsFast("normal"), false);
  });
});
