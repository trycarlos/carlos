import View from "@lightstart/light";
import { addressOf } from "../lib/installed.js";
import T from "@lightstart/light/types";
import { html, nothing } from "@lightstart/light/html";
import apps from "../controllers/apps.js";
import journal from "../controllers/journal.js";
import { attachFrame, frameCapabilities } from "../attach/frame.js";
import { partitionFor } from "../lib/frame-kinds.js";

/** @import { App, Installed } from "../../../backend/contract.ts" */
/** @import { FrameElement } from "../lib/frame.js" */
/** @import { CarlosFrame } from "./carlos-frame.js" */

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
    const host = /** @type {CarlosFrame | null} */ (this.querySelector("carlos-frame"));
    if (host === null || !host.capabilities.scripts || this._origin === null) return;
    this._tabLoad();
  }

  _tabLoad() {
    const host = /** @type {CarlosFrame | null} */ (this.querySelector("carlos-frame"));
    const frame = host === null ? null : host.frame;
    if (frame !== null) this._attach(frame);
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
      kind: "preview",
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
    const capabilities = frameCapabilities();
    if (capabilities.scripts)
      return html`<carlos-frame class="games-preview-view carlos-frame" partition=${partitionFor("preview", { id: this.app.id })} style="display:block;"></carlos-frame>`;
    return html`<carlos-frame class="games-preview-view" src=${this._address} title=${this.app.name} tabstop="-1" @load=${() => this._tabLoad()}></carlos-frame>`;
  }
}

View.register("carlos-games-preview", GamesPreview);
