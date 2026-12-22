/**
 * @file Compatibility exports for the host API's page pieces, whose sources now live in
 * lib/layers/host-client.js and lib/layers/host-relay.js.
 */
import { descriptorsFor } from "../attach/frame-layers.js";
import { CAPABILITY_LAYER_LIST, hostClient } from "./layers/host-client.js";
import { contentScript, hostRelay } from "./layers/host-relay.js";

export { CAPABILITY_LAYERS, CLIENT_CODE } from "./layers/host-client.js";
export { contentScript };

/**
 * The content scripts a Light app's frame takes, on its origin, with the layers for the uses the
 * app declared.
 * @param {string} origin
 * @param {string} token
 * @param {unknown} [uses]
 * @returns {unknown[]}
 */
export const hostScripts = (origin, token, uses = []) => {
  const declared = Array.isArray(uses) ? uses : [];
  const capabilities = Object.keys(CAPABILITY_LAYER_LIST)
    .filter((name) => declared.includes(name))
    .map((name) => CAPABILITY_LAYER_LIST[name]);
  return descriptorsFor([hostRelay, hostClient, ...capabilities], { origin, token, uses: declared });
};
