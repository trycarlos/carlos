import View from "@lightstart/light";
import { addressOf } from "../lib/installed.js";
import T from "@lightstart/light/types";
import { element, html, nothing } from "@lightstart/light/html";
import apps from "../controllers/apps.js";
import journal from "../controllers/journal.js";
import { attachFrame, hasControlledFrame } from "../attach/frame.js";

/** @import { App, Installed } from "../../../contract.ts" */
/** @import { FrameElement } from "../lib/frame.js" */

class GamesPreview extends View.props({
  app: /** @type {import("@lightstart/light/types").TypeDefinition<App | null>} */ (T.object({ attribute: false, defaultValue: null })),
  replay: T.string({ defaultValue: "" }),
}) {
  /** @type {string | null} */
  _origin = null;
  _attached = new WeakSet();

  connected() {
    this._load();
    return null;
  }

  updated() {
    this._load();
    const frame = /** @type {FrameElement | null} */ (this.querySelector("controlledframe"));
    if (frame !== null && this._origin !== null) this._attach(frame);
  }

  _load() {
    const app = this.app;
    if (app === null || this._origin !== null) return;
    void apps.originOf(app.id).then((origin) => {
      if (!this.isConnected) return;
      this._origin = typeof origin === "string" ? origin : "";
      this.$requestUpdate();
    }).catch(() => undefined);
  }

  get _address() {
    return addressOf(this._origin ?? "", "/preview?replay=" + encodeURIComponent(this.replay));
  }

  /** @param {FrameElement} frame */
  _attach(frame) {
    const app = this.app;
    if (app === null || this._origin === null || this._attached.has(frame)) return;
    const record = /** @type {Installed} */ (apps.byId(app.id) ?? app);
    if (apps.byId(app.id) === null) return;
    this._attached.add(frame);
    void attachFrame(frame, record, {
      origin: this._address,
      attached: this._attached,
      preview: true,
      log: (level, text) => journal.write(level, "preview " + app.id + ": " + text),
    });
  }

  render() {
    if (this.app === null || this.replay.length === 0) return nothing;
    if (this._origin === null) return html`<div class="games-preview-view"></div>`;
    if (this._origin.length === 0) return nothing;
    if (!hasControlledFrame())
      return html`<iframe class="games-preview-view" src=${this._address} title=${this.app.name} tabindex="-1"
        @load=${(/** @type {Event} */ event) => {
          const frame = /** @type {FrameElement | null} */ (event.currentTarget);
          if (frame !== null) this._attach(frame);
        }}></iframe>`;
    return element("controlledframe", { class: "games-preview-view", partition: "persist:preview-" + this.app.id, style: "display:block;" }, nothing);
  }
}

View.register("carlos-games-preview", GamesPreview);
