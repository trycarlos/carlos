/**
 * @file What a frame's inner element can do, so views ask instead of probing a tag or a method.
 * A controlled frame has a storage partition of its own, runs content scripts, intercepts
 * requests, keeps its own history, zooms and loads any site; an iframe in a tab has none of those
 * and frames only the hosts the demo allows.
 */

/**
 * @typedef {{
 *   ownPartition: boolean,
 *   scripts: boolean,
 *   intercept: boolean,
 *   history: boolean,
 *   zoom: boolean,
 *   anySite: boolean,
 * }} FrameCapabilities
 */

/** @type {FrameCapabilities} */
const CONTROLLED = Object.freeze({
  ownPartition: true,
  scripts: true,
  intercept: true,
  history: true,
  zoom: true,
  anySite: true,
});

/** @type {FrameCapabilities} */
const IFRAME = Object.freeze({
  ownPartition: false,
  scripts: false,
  intercept: false,
  history: false,
  zoom: false,
  anySite: false,
});

/**
 * The capabilities of a frame element for whether the page has a controlled frame.
 * @param {boolean} controlled
 * @returns {FrameCapabilities}
 */
export const capabilitiesFor = (controlled) => (controlled ? CONTROLLED : IFRAME);
