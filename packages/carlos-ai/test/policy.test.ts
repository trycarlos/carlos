/**
 * @file The phone's gate: behind the lock, the personal tools refuse; the rest follow their risk.
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { gate } from "../policy.ts";

describe("the gate", () => {
  it("runs a harmless tool on the lock and off it", () => {
    assert.equal(gate({ risk: "none", personal: false }, { locked: true }), "run");
    assert.equal(gate({ risk: "none", personal: false }, { locked: false }), "run");
  });

  it("confirms what cannot be undone when unlocked", () => {
    assert.equal(gate({ risk: "confirm", personal: false }, { locked: false }), "confirm");
    assert.equal(gate({ risk: "confirm", personal: true }, { locked: false }), "confirm");
  });

  it("refuses personal tools behind the lock, even when harmless", () => {
    assert.equal(gate({ risk: "none", personal: true }, { locked: true }), "refuse");
    assert.equal(gate({ risk: "confirm", personal: true }, { locked: true }), "refuse");
  });
});
