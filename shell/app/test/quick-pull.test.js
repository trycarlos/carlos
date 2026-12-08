import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { chooseEdge, FLICK } from "../src/lib/quick-pull.js";

const edges = { toggles: 240, sliders: 360, full: 800 };
/**
 * @param {number} position
 * @param {number} [velocity]
 * @param {{ toggles?: number, sliders?: number | null }} [over]
 */
const rest = (position, velocity = 0, over = {}) => chooseEdge({ position, velocity, edges: { ...edges, ...over } });

describe("quick settings' resting edge", () => {
  it("opens fully on a downward flick and closes on an upward one", () => {
    assert.equal(rest(20, FLICK + 0.1), "full");
    assert.equal(rest(700, -(FLICK + 0.1)), "closed");
  });

  it("closes above the first edge's halfway point", () => {
    assert.equal(rest(119), "closed");
    assert.equal(rest(121), "toggles");
  });

  it("rests on the nearest clean edge so no row is cut", () => {
    assert.equal(rest(230), "toggles");
    assert.equal(rest(350), "sliders");
    assert.equal(rest(760), "full");
  });

  it("leaves out an edge whose content is not there", () => {
    assert.equal(rest(300, 0, { sliders: null }), "toggles");
  });

  it("never asks for an edge beyond the panel", () => {
    assert.equal(chooseEdge({ position: 900, velocity: 0, edges: { toggles: 240, sliders: 5000, full: 800 } }), "full");
  });
});
