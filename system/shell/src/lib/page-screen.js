/**
 * @file Whether the page itself can go full screen: only in a browser tab (no controlled frames),
 * when the browser's Fullscreen API is enabled. carlOS itself is already the whole screen, so the
 * page's own full screen is never offered there.
 */

/**
 * @param {{ controlledFrames: boolean, fullscreenEnabled: boolean }} context
 * @returns {boolean}
 */
export const canPageFullScreen = ({ controlledFrames, fullscreenEnabled }) => !controlledFrames && fullscreenEnabled;
