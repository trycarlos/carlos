/**
 * @file Where the app's stores connect. Inside carlOS the shell serves the `person`, `record` and
 * `link` rows over the host API's channel (`connectHost`). A tab opened on its own has the host
 * API's stand-in, which serves no store frames, so the app keeps its rows in the generated worker's
 * memory stores instead; `src/seed.dev.js` fills them with demo people.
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
