/**
 * @file The companion pages, one hidden frame each (controllers/companions.js): the site an app's
 * record names, in the app's own partition, reaching only the hosts it names, with the app's
 * script installed by the backend before the site's first document. The frame is off the screen, so
 * Chromium draws nothing for it. A page that could not load is tried again, and one whose process
 * ended is made again, each time after a longer wait.
 */
import View from "@lightstart/light";
import T from "@lightstart/light/types";
import { html, key } from "@lightstart/light/html";
import companions from "../controllers/companions.js";
import journal from "../controllers/journal.js";
import { confineToHosts, frameCapabilities } from "../attach/frame.js";
import { settleBlank } from "../attach/blank.js";
import { applyFrameIdentity } from "../attach/identity.js";
import { writeFrameTag } from "../attach/frame-tag.js";
import { hostOf } from "../lib/browser.js";
import { partitionFor } from "../lib/frame-kinds.js";
import { tagOf } from "../lib/frame-tag.js";

/** @import { CompanionPage } from "../lib/companion.js" */
/** @import { CarlosFrame } from "./carlos-frame.js" */

const FIRST_WAIT_MS = 5000;
const LONGEST_WAIT_MS = 300_000;
/** A page that lasted this long starts its waits again from the first. */
const SETTLED_MS = 120_000;

class Companion extends View.props({
  app: T.string({ defaultValue: "" }),
  page: /** @type {import("@lightstart/light/types").TypeDefinition<CompanionPage | null>} */ (T.object({ attribute: false, defaultValue: null })),
}) {
  _made = 0;
  _wait = FIRST_WAIT_MS;
  _started = 0;
  /** @type {Element | null} */
  _mounted = null;
  /** @type {ReturnType<typeof setTimeout> | null} */
  _again = null;

  connected() {
    this.$own(() => {
      if (this._again !== null) clearTimeout(this._again);
      this._again = null;
    });
    return null;
  }

  updated() {
    void this._mount();
  }

  /** @param {string} level @param {string} text */
  _log(level, text) {
    journal.write(level, "page of " + this.app + ": " + text);
  }

  async _mount() {
    const page = this.page;
    const frame = /** @type {CarlosFrame | null} */ (this.querySelector("carlos-frame"))?.frame ?? null;
    if (page === null || frame === null || frame === this._mounted) return;
    this._mounted = frame;
    this._started = Date.now();
    if (!confineToHosts(frame, page.hosts, (host) => this._log("info", "refused a request to " + host))) {
      this._log("warn", "could not be kept to its hosts, so it is not opened");
      return;
    }
    await settleBlank(frame);
    await applyFrameIdentity(frame, hostOf(page.entry));
    let ready = false;
    try {
      await Promise.resolve(writeFrameTag(frame));
      ready = await companions.install(this.app, tagOf(frame));
    } catch {}
    if (!frame.isConnected || frame !== this._mounted) return;
    if (!ready) {
      this._retry("its script could not be installed");
      return;
    }
    frame.setAttribute("src", page.entry);
    this._log("info", "opened");
  }

  /** @param {string} why */
  _retry(why) {
    if (this._again !== null) return;
    if (Date.now() - this._started > SETTLED_MS) this._wait = FIRST_WAIT_MS;
    this._log("warn", why + "; again in " + String(Math.round(this._wait / 1000)) + " s");
    this._again = setTimeout(() => {
      this._again = null;
      this._made += 1;
      void this.$requestUpdate();
    }, this._wait);
    this._wait = Math.min(LONGEST_WAIT_MS, this._wait * 2);
  }

  /** @param {CustomEvent<{ event: Event }>} event */
  _aborted(event) {
    const { isTopLevel, url, reason } = /** @type {{ isTopLevel?: unknown, url?: unknown, reason?: unknown }} */ (/** @type {unknown} */ (event.detail.event));
    if (isTopLevel !== true || typeof url !== "string" || !url.startsWith("https:") || reason === "ERR_ABORTED") return;
    this._retry("did not load (" + String(reason) + ")");
  }

  render() {
    return key(String(this._made), html`<carlos-frame
      partition=${partitionFor("companion", { id: this.app })}
      @abort=${(/** @type {CustomEvent<{ event: Event }>} */ event) => this._aborted(event)}
      @gone=${() => this._retry("its process ended")}
    ></carlos-frame>`);
  }
}

View.register("carlos-companion", Companion);

class CompanionsView extends View {
  connected() {
    companions.runs = frameCapabilities().scripts;
    return null;
  }

  render() {
    if (!companions.runs) return html``;
    return html`${companions.open.value.map(({ id, version, page }) => key(id + "@" + version, html`<carlos-companion app=${id} .page=${page}></carlos-companion>`))}`;
  }
}

View.register("carlos-companions", CompanionsView);
