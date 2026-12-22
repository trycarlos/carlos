/**
 * @file A site's Chrome identity: the backend's desktop and mobile user agents and client hints,
 * applied to a controlled frame with the engine's user-agent override before it navigates,
 * and the person's per-site choice (Settings kept in the setting row's `siteAgents`).
 */
import { Controller } from "@lightstart/light/controller/class";
import { signal } from "@lightstart/light/signals";
import { backend } from "../lib/backend/index.js";
import { siteAgentFor } from "../lib/identity.js";
import preferences from "./preferences.js";

/** @import { FrameIdentities } from "../../../backend/contract.ts" */

class Identity extends Controller {
  /** The identities the backend knows, null until read. @type {import("@lightstart/light/signals").Signal<FrameIdentities | null>} */
  identities = signal(/** @type {FrameIdentities | null} */ (null));
  /** The machine's default, for the site sheet before or after the identities load. @type {import("@lightstart/light/signals").Signal<"mobile" | "desktop">} */
  defaultMode = signal(/** @type {"mobile" | "desktop"} */ ("mobile"));
  /** @type {Promise<FrameIdentities | null> | null} */
  _pending = null;

  constructor() {
    super("identity");
  }

  connected() {
    void this.load();
    return null;
  }

  /** @returns {Promise<FrameIdentities | null>} */
  load() {
    if (this._pending !== null) return this._pending;
    this._pending = Promise.resolve(backend().call.frameIdentities())
      .then((value) => {
        if (value !== null && typeof value === "object" && value.desktop !== null && value.mobile !== null) {
          const identities = /** @type {FrameIdentities} */ (value);
          this.identities.value = identities;
          this.defaultMode.value = identities.default === "desktop" ? "desktop" : "mobile";
          return identities;
        }
        this._pending = null;
        return null;
      })
      .catch(() => {
        this._pending = null;
        return null;
      });
    return this._pending;
  }

  /** @param {string} host @returns {"mobile" | "desktop"} */
  modeFor(host) {
    const agents = /** @type {Record<string, unknown>} */ (preferences.saved.value?.siteAgents ?? {});
    return siteAgentFor(host, agents, this.defaultMode.value);
  }

  /**
   * Save the person's choice for a host.
   * @param {string} host
   * @param {"mobile" | "desktop"} mode
   * @returns {Promise<void>}
   */
  async setMode(host, mode) {
    const key = host.toLowerCase();
    if (key.length === 0) return;
    const all = { ...(/** @type {Record<string, unknown>} */ (preferences.saved.value?.siteAgents ?? {})) };
    all[key] = mode;
    await preferences.save({ siteAgents: all });
  }

}

export default new Identity();
