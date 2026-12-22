/**
 * @file Compatibility exports for the pull layer, whose script now lives in lib/layers/pull.js.
 */
import { descriptorsFor } from "../attach/frame-layers.js";
import { pull as pullLayer } from "./layers/pull.js";

export { pullScript } from "./layers/pull.js";

/**
 * `pullScript` as the one content script a tab's frame gets before it navigates, in its top frame.
 * @param {string} token
 * @param {string[]} [urlPatterns]
 * @returns {unknown[]}
 */
export const pullScripts = (token, urlPatterns = ["http://*/*", "https://*/*"]) => descriptorsFor([pullLayer], { token, urlPatterns });
