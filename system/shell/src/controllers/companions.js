/**
 * @file The companion pages that run: which apps asked for theirs (`page.open`), kept with the
 * person's choices so a page is back after a restart, and the messages between each page and its
 * app. The hidden frames are drawn by `carlos-companions`; an app that is removed, or loses the
 * permission, loses its page.
 */
import { Controller } from "@lightstart/light/controller/class";
import { computed } from "@lightstart/light/signals";
import { backend } from "../lib/backend/index.js";
import { pageOf } from "../lib/companion.js";
import apps from "./apps.js";
import preferences from "./preferences.js";

/** @import { CompanionPage } from "../lib/companion.js" */

class Companions extends Controller {
  /** @type {import("@lightstart/light/signals").Computed<Array<{ id: string, version: string, page: CompanionPage }>>} */
  open = computed(() => {
    const kept = preferences.saved.value?.pages ?? [];
    /** @type {Array<{ id: string, version: string, page: CompanionPage }>} */
    const open = [];
    for (const record of apps.installed.value) {
      const page = kept.includes(record.id) ? pageOf(record) : null;
      if (page !== null) open.push({ id: record.id, version: record.version, page });
    }
    return open;
  });

  /** Whether a page can run here; `carlos-companions`, which draws the frames, says so. */
  runs = true;

  constructor() {
    super("companions");
  }

  /**
   * Keep an app's page running from now on; false where none can run: carlOS in a browser tab has
   * no controlled frame to put the app's script in.
   * @param {string} id
   * @returns {Promise<boolean>}
   */
  async keep(id) {
    if (!this.runs) return false;
    const kept = /** @type {string[]} */ (preferences.saved.peek()?.pages ?? []);
    if (!kept.includes(id)) await preferences.save({ pages: [...kept, id] });
    return true;
  }

  /** @param {string} id @returns {Promise<void>} */
  async drop(id) {
    const kept = /** @type {string[]} */ (preferences.saved.peek()?.pages ?? []);
    if (kept.includes(id)) await preferences.save({ pages: kept.filter((one) => one !== id) });
  }

  /**
   * Have the app's script put into its frame, which waits on about:blank; false when it could not be.
   * @param {string} id
   * @param {string} tag the frame's
   * @returns {Promise<boolean>}
   */
  install(id, tag) {
    return backend().call.openAppPage(tag, id);
  }

  /**
   * Hand a message to an app's page; false while the page is not there to take it.
   * @param {string} id
   * @param {string} text JSON
   * @returns {Promise<boolean>}
   */
  async send(id, text) {
    if (!this.open.peek().some((one) => one.id === id)) return false;
    return backend().call.sendAppPage(id, text);
  }
}

export default new Companions();
