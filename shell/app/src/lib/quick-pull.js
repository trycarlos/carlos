/**
 * @file Where quick settings rests after a pull or a push: the clean edges a finger may leave the
 * panel on (closed, the bottom of the toggle grid, the bottom of the sliders, fully open) and the
 * choice between them from the position and the velocity the finger had when it lifted.
 */

/** A flick, in px per ms: a pull down past it opens fully, a push up past it closes. */
export const FLICK = 0.5;

/**
 * @typedef {number | "closed" | "toggles" | "sliders" | "full"} QuickEdge
 * @typedef {{ toggles: number, sliders: number | null, full: number }} QuickEdges
 * @typedef {{ position: number, velocity: number, edges: QuickEdges }} QuickPull
 */

/**
 * The clean edges from what the panel measured while fully open.
 * @param {number} panelTop
 * @param {number} panelHeight
 * @param {number | null} gridBottom
 * @param {number | null} sliderBottom
 * @returns {QuickEdges}
 */
export function edgesFrom(panelTop, panelHeight, gridBottom, sliderBottom) {
  const full = Math.max(0, panelHeight);
  const toggles = gridBottom === null ? full : Math.max(0, Math.min(full, gridBottom - panelTop));
  const sliders = sliderBottom === null ? null : Math.max(toggles, Math.min(full, sliderBottom - panelTop));
  return { toggles, sliders, full };
}

/**
 * An edge's distance from the top of the screen.
 * @param {QuickEdge} edge
 * @param {QuickEdges} edges
 * @returns {number}
 */
export function edgePixels(edge, edges) {
  if (typeof edge === "number") return Math.min(edges.full, Math.max(0, edge));
  if (edge === "closed") return 0;
  if (edge === "full") return edges.full;
  if (edge === "sliders") return edges.sliders ?? edges.toggles;
  return edges.toggles;
}

/**
 * The clean edge nearest where the finger left the panel. A downward flick opens fully and an
 * upward one closes, whatever the position; above the first edge's halfway the panel closes.
 * @param {QuickPull} pull
 * @returns {QuickEdge}
 */
export function chooseEdge({ position, velocity, edges }) {
  const full = Math.max(0, edges.full);
  const at = Math.min(full, Math.max(0, position));
  if (velocity > FLICK) return "full";
  if (velocity < -FLICK) return "closed";
  const candidates = [{ name: /** @type {QuickEdge} */ ("closed"), at: 0 }];
  if (edges.toggles > 0 && edges.toggles < full) candidates.push({ name: "toggles", at: edges.toggles });
  if (edges.sliders !== null && edges.sliders > 0 && edges.sliders < full) candidates.push({ name: "sliders", at: edges.sliders });
  candidates.push({ name: "full", at: full });
  const first = candidates.find((candidate) => candidate.at > 0);
  if (first !== undefined && at < first.at / 2) return "closed";
  let nearest = candidates[0];
  for (const candidate of candidates) if (Math.abs(at - candidate.at) < Math.abs(at - nearest.at)) nearest = candidate;
  return nearest.name;
}
