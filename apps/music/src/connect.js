/**
 * @file Where the app's stores connect. Inside carlOS the shell serves the `album` and `track` rows
 * over the host API's channel (`connectHost`). A tab opened on its own has the host API's stand-in,
 * which serves no store frames, so the app keeps its rows in the generated worker's memory stores
 * instead; that lets it start, show its empty state and be driven by `apps/check --sleep`.
 */
import { connectHost } from "@carlos/host/stores";

/**
 * The stand-in the app itself installed in a tab. carlOS never sets it, so its frame always uses
 * the shell's stores.
 * @returns {boolean}
 */
const standalone = () => typeof globalThis !== "undefined" && Reflect.get(globalThis, "__dev") !== undefined;

/** @param {() => unknown} spawn @returns {unknown} */
export default (spawn) => (standalone() ? spawn() : connectHost());
