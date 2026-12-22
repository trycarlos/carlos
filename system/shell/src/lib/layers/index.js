/**
 * @file The registry of every layer carlOS puts into a frame: each names what it replaces, wraps
 * and listens to, which frame kinds get it, and how its source is built. The main-world entries
 * say `deliveredBy: "backend"`: the page sends the ones with a source here with `setFrameLayers`,
 * and the filter scriptlets with `setPageScripts`.
 */
import { shortcuts } from "./shortcuts.js";
import { links } from "./links.js";
import { fields } from "./fields.js";
import { access, accessRelay } from "./access.js";
import { pull } from "./pull.js";
import { noMenu } from "./no-menu.js";
import { selection } from "./selection.js";
import { cosmetics } from "./cosmetics.js";
import { adapter } from "./adapter.js";
import { hostRelay } from "./host-relay.js";
import { hostClient } from "./host-client.js";
import { webBluetooth } from "./web-bluetooth.js";
import { notifications } from "./notifications.js";
import { scriptlets } from "./scriptlets.js";

/**
 * @typedef {{
 *   token?: string,
 *   fieldToken?: string,
 *   origin?: string,
 *   urlPatterns?: string[],
 *   uses?: string[],
 *   hosts?: string[],
 *   filters?: import("../filters.js").Filters,
 *   entry?: string,
 *   adapter?: import("../../../../backend/contract.ts").AdapterCode | null,
 *   main?: string,
 *   noMenu?: boolean,
 *   selectionToken?: string,
 *   accent?: string,
 * }} LayerContext
 */

/**
 * @typedef {{
 *   name?: string,
 *   world?: "main" | "isolated" | "css",
 *   code?: string,
 *   urlPatterns?: string[],
 *   runAt?: string,
 *   allFrames?: boolean,
 *   matchAboutBlank?: boolean,
 * }} LayerPart
 */

/**
 * @typedef {{
 *   name: string,
 *   world: "main" | "isolated" | "css",
 *   runAt: string,
 *   allFrames?: boolean,
 *   matchAboutBlank?: boolean,
 *   kinds: string[],
 *   replaces: string[],
 *   wraps: string[],
 *   listens: string[],
 *   answers: string,
 *   deliveredBy?: "backend",
 *   bundle?: string,
 *   uses?: string,
 *   descriptorName?: string,
 *   urlPatterns?: (context: LayerContext) => string[],
 *   source?: (context: LayerContext) => string,
 *   parts?: (context: LayerContext) => LayerPart[],
 * }} Layer
 */

/** @type {Readonly<Record<string, Layer>>} */
export const LAYERS = Object.freeze({
  shortcuts,
  links,
  fields,
  "access-relay": accessRelay,
  pull,
  selection,
  "no-menu": noMenu,
  cosmetics,
  adapter,
  "host-relay": hostRelay,
  "host-client": hostClient,
  "web-bluetooth": webBluetooth,
  notifications,
  access,
  scriptlets,
});

/** Every layer in registry order. @type {readonly Layer[]} */
export const LAYER_LIST = Object.freeze(Object.values(LAYERS));

/**
 * The backend-delivered layers' code for a context, in registry order: the main-world layers the
 * page hands the backend with `setFrameLayers`. A backend layer without a source here (the filter
 * scriptlets) is sent through `setPageScripts` instead.
 * @param {LayerContext} [context]
 * @returns {{ name: string, code: string }[]}
 */
export const backendLayers = (context = {}) => {
  /** @type {{ name: string, code: string }[]} */
  const layers = [];
  for (const layer of LAYER_LIST) {
    if (layer.deliveredBy !== "backend" || typeof layer.source !== "function") continue;
    const code = layer.source(context);
    if (code.length === 0) continue;
    layers.push({ name: layer.name, code });
  }
  return layers;
};

export { shortcuts, links, fields, access, accessRelay, pull, selection, noMenu, cosmetics, adapter, hostRelay, hostClient, webBluetooth, notifications, scriptlets };
