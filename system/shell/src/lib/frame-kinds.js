/**
 * @file The frame kinds: each kind's layers in order, its request interceptor and how its storage
 * partition is named. Pure, so the kinds table and the ordered layers a frame gets are tested
 * under node; the views ask it and never assemble a list themselves.
 */
import { WEB_PARTITION, privatePartition } from "./browser.js";
import { LAYERS } from "./layers/index.js";

/** @typedef {"tab" | "private" | "site" | "app" | "component" | "preview" | "companion"} FrameKind */
/** @typedef {"blocklist" | "own-origin" | "own-hosts" | null} FrameInterceptor */
/** @typedef {import("./layers/index.js").Layer} Layer */
/** @typedef {import("./layers/index.js").LayerContext} LayerContext */

/** @typedef {{ partition?: string, session?: number, id?: string, component?: string }} PartitionContext */

/**
 * @typedef {{
 *   layers: readonly string[],
 *   interceptor: FrameInterceptor,
 *   partition: (context?: PartitionContext) => string,
 * }} KindDefinition
 */

/** @type {readonly string[]} */
const TAB_LAYERS = ["shortcuts", "links", "fields", "access-relay", "pull", "selection", "no-menu", "cosmetics"];

/** @type {readonly string[]} */
const HOST_LAYERS = ["host-relay", "host-client", "web-bluetooth"];

/** @param {PartitionContext} [context] @returns {string} */
const tabPartition = (context = {}) => (typeof context.partition === "string" && context.partition.length > 0 ? context.partition : WEB_PARTITION);

/** @param {PartitionContext} [context] @returns {string} */
const privateFramePartition = (context = {}) => (typeof context.partition === "string" && context.partition.length > 0 ? context.partition : privatePartition(typeof context.session === "number" ? context.session : 0));

/** @param {PartitionContext} [context] @returns {string} */
const sitePartition = (context = {}) => "persist:app-" + String(context.id ?? "");

/** @param {PartitionContext} [context] @returns {string} */
const componentPartition = (context = {}) => "persist:" + String(context.component ?? "") + "-" + String(context.id ?? "");

/** @param {PartitionContext} [context] @returns {string} */
const previewPartition = (context = {}) => "persist:preview-" + String(context.id ?? "");

/** @type {Readonly<Record<FrameKind, KindDefinition>>} */
export const FRAME_KINDS = Object.freeze({
  tab: Object.freeze({
    layers: Object.freeze(TAB_LAYERS),
    interceptor: "blocklist",
    partition: tabPartition,
  }),
  private: Object.freeze({
    layers: Object.freeze(TAB_LAYERS),
    interceptor: "blocklist",
    partition: privateFramePartition,
  }),
  site: Object.freeze({
    layers: Object.freeze(["adapter", "fields", "access-relay", "selection", "no-menu", "cosmetics"]),
    interceptor: "blocklist",
    partition: sitePartition,
  }),
  app: Object.freeze({
    layers: Object.freeze([...HOST_LAYERS, "fields", "access-relay", "selection", "no-menu"]),
    interceptor: null,
    partition: sitePartition,
  }),
  component: Object.freeze({
    layers: Object.freeze([...HOST_LAYERS, "no-menu"]),
    interceptor: "own-origin",
    partition: componentPartition,
  }),
  preview: Object.freeze({
    layers: Object.freeze([...HOST_LAYERS, "no-menu"]),
    interceptor: null,
    partition: previewPartition,
  }),
  companion: Object.freeze({
    layers: Object.freeze([]),
    interceptor: "own-hosts",
    partition: sitePartition,
  }),
});

/**
 * The layers a frame of `kind` gets, in delivery order, with capability layers kept only when the
 * context's uses ask for them.
 * @param {FrameKind} kind
 * @param {LayerContext & { uses?: string[] }} [context]
 * @returns {Layer[]}
 */
export const layersFor = (kind, context = {}) => {
  const definition = FRAME_KINDS[kind];
  if (definition === undefined) return [];
  const uses = Array.isArray(context.uses) ? context.uses : [];
  /** @type {Layer[]} */
  const layers = [];
  for (const name of definition.layers) {
    const layer = LAYERS[name];
    if (layer === undefined) continue;
    if (layer.uses !== undefined && !uses.includes(layer.uses)) continue;
    layers.push(layer);
  }
  return layers;
};

/**
 * The storage partition a frame of `kind` gets.
 * @param {FrameKind} kind
 * @param {PartitionContext} [context]
 * @returns {string}
 */
export const partitionFor = (kind, context = {}) => FRAME_KINDS[kind]?.partition(context) ?? "";
