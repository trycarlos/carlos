/**
 * @file The one place that turns registry layers into ControlledFrame content-script descriptors
 * and hands them to a frame handle. Layers name what they are; only this file knows the
 * `addContentScripts` descriptor shape.
 */
/** @import { FrameHandle } from "./frame-handle.js" */
/** @import { Layer, LayerContext, LayerPart } from "../lib/layers/index.js" */

const DEFAULT_URL_PATTERNS = ["http://*/*", "https://*/*"];

/**
 * @param {Layer} layer
 * @param {LayerPart} part
 * @param {LayerContext} context
 * @returns {string[]}
 */
const patternsOf = (layer, part, context) => {
  if (part.urlPatterns !== undefined) return part.urlPatterns;
  if (typeof layer.urlPatterns === "function") return layer.urlPatterns(context);
  if (context.urlPatterns !== undefined) return context.urlPatterns;
  return DEFAULT_URL_PATTERNS;
};

/**
 * @param {Layer} layer
 * @param {LayerPart} part
 * @param {string} code
 * @param {string[]} urlPatterns
 * @returns {Record<string, unknown>}
 */
const descriptorOf = (layer, part, code, urlPatterns) => {
  const world = part.world ?? layer.world;
  const name = part.name ?? layer.descriptorName ?? layer.name;
  const runAt = part.runAt ?? layer.runAt;
  const allFrames = part.allFrames ?? layer.allFrames;
  const matchAboutBlank = part.matchAboutBlank ?? layer.matchAboutBlank;
  /** @type {Record<string, unknown>} */
  const descriptor = {};
  descriptor.name = name;
  if (world === "css") descriptor.css = { code };
  else descriptor.js = { code };
  descriptor.urlPatterns = urlPatterns;
  if (runAt !== undefined) descriptor.runAt = runAt;
  if (allFrames !== undefined) descriptor.allFrames = allFrames;
  if (matchAboutBlank !== undefined) descriptor.matchAboutBlank = matchAboutBlank;
  return descriptor;
};

/**
 * A layer with parts (an adapter's CSS and JS, cosmetic rules) becomes one descriptor per part;
 * otherwise its source is one descriptor.
 * @param {Layer} layer
 * @param {LayerContext} context
 * @returns {Record<string, unknown>[]}
 */
const descriptorsOfLayer = (layer, context) => {
  if (typeof layer.parts === "function") {
    /** @type {Record<string, unknown>[]} */
    const descriptors = [];
    for (const part of layer.parts(context)) {
      const code = part.code ?? "";
      if (code.length === 0) continue;
      const urlPatterns = patternsOf(layer, part, context);
      if (urlPatterns.length === 0) continue;
      descriptors.push(descriptorOf(layer, part, code, urlPatterns));
    }
    return descriptors;
  }
  if (typeof layer.source !== "function") return [];
  const code = layer.source(context);
  if (typeof code !== "string" || code.length === 0) return [];
  const urlPatterns = patternsOf(layer, {}, context);
  if (urlPatterns.length === 0) return [];
  return [descriptorOf(layer, {}, code, urlPatterns)];
};

/**
 * A bundled group's main-world layers are concatenated and placed inside its isolated relay's
 * script element, so the group becomes the relay's one descriptor.
 * @param {Layer[]} group
 * @param {LayerContext} context
 * @returns {Record<string, unknown>[]}
 */
const descriptorsOfBundle = (group, context) => {
  const relay = group.find((layer) => layer.world === "isolated");
  if (relay === undefined || typeof relay.source !== "function") return [];
  const urlPatterns = patternsOf(relay, {}, context);
  if (urlPatterns.length === 0) return [];
  const main = group
    .filter((layer) => layer !== relay && layer.world === "main" && typeof layer.source === "function")
    .map((layer) => layer.source?.(context) ?? "")
    .filter((code) => code.length > 0)
    .join("\n");
  const code = relay.source({ ...context, main });
  if (code.length === 0) return [];
  return [descriptorOf(relay, {}, code, urlPatterns)];
};

/**
 * The ControlledFrame content-script descriptors for an ordered list of layers.
 * @param {Layer[]} layers
 * @param {LayerContext} [context]
 * @returns {Record<string, unknown>[]}
 */
export const descriptorsFor = (layers, context = {}) => {
  /** @type {Record<string, unknown>[]} */
  const descriptors = [];
  let at = 0;
  while (at < layers.length) {
    const layer = layers[at];
    if (layer.bundle !== undefined) {
      const bundle = layer.bundle;
      /** @type {Layer[]} */
      const group = [];
      while (at < layers.length && layers[at].bundle === bundle) {
        group.push(layers[at]);
        at += 1;
      }
      descriptors.push(...descriptorsOfBundle(group, context));
      continue;
    }
    descriptors.push(...descriptorsOfLayer(layer, context));
    at += 1;
  }
  return descriptors;
};

/**
 * Adds an ordered list of layers to a frame through its handle, when the frame can take content
 * scripts and the layers produce any descriptor.
 * @param {FrameHandle} handle
 * @param {Layer[]} layers
 * @param {LayerContext} [context]
 * @returns {unknown}
 */
export const addLayers = (handle, layers, context = {}) => {
  if (!handle.canAddScripts()) return false;
  const scripts = descriptorsFor(layers, context);
  if (scripts.length === 0) return false;
  return handle.addScripts(scripts);
};
