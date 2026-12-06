import View from "@lightstart/light";
import T from "@lightstart/light/types";
import { html } from "@lightstart/light/html";

/**
 * The phone's More sheet: Forward, Reload or Stop, New tab, Downloads, Site permissions and the
 * zoom row.
 * @typedef {{
 *   type: "close" | "forward" | "reload" | "new-tab" | "downloads" | "site-permissions" | "zoom" | "reset-zoom",
 *   value?: number,
 * }} MoreEvent
 */
class BrowserMore extends View.props({
  open: T.boolean({ defaultValue: false }),
  loading: T.boolean({ defaultValue: false }),
  canForward: T.boolean({ defaultValue: false }),
  zoom: T.number({ defaultValue: 1 }),
  host: T.string({ defaultValue: "" }),
}) {
  render() {
    const zoom = this.zoom;
    return html`
      <carlos-sheet class="more-sheet" ?open=${this.open} ?grip=${true} @close=${() => this.$emit("carlos-browser-more", { type: "close" })}>
        <lc-list-row class="more-row more-forward" label="Forward" ?disabled=${!this.canForward} @select=${() => this.$emit("carlos-browser-more", { type: "forward" })}><span slot="leading" class="more-icon"><lc-icon name="os-right"></lc-icon></span></lc-list-row>
        <lc-list-row class="more-row more-reload" label=${this.loading ? "Stop" : "Reload"} @select=${() => this.$emit("carlos-browser-more", { type: "reload" })}><span slot="leading" class="more-icon"><lc-icon name=${"os-" + (this.loading ? "x" : "reload")}></lc-icon></span></lc-list-row>
        <lc-list-row class="more-row more-newtab" label="New tab" @select=${() => this.$emit("carlos-browser-more", { type: "new-tab" })}><span slot="leading" class="more-icon"><lc-icon name="os-plus"></lc-icon></span></lc-list-row>
        <lc-list-row class="more-row more-downloads" label="Downloads" @select=${() => this.$emit("carlos-browser-more", { type: "downloads" })}><span slot="leading" class="more-icon"><lc-icon name="os-download"></lc-icon></span></lc-list-row>
        <lc-list-row class="more-row more-site" label="Site permissions" hint=${this.host} ?disabled=${this.host.length === 0} @select=${() => this.$emit("carlos-browser-more", { type: "site-permissions" })}><span slot="leading" class="more-icon"><lc-icon name="os-shield"></lc-icon></span></lc-list-row>
        <lc-list-row static class="more-row more-zoom" label="Zoom">
          <span slot="leading" class="more-icon"><lc-icon name="os-search"></lc-icon></span>
          <span slot="trailing" class="more-controls">
            <button type="button" class="more-step" aria-label="Zoom out" @click=${() => this.$emit("carlos-browser-more", { type: "zoom", value: -0.1 })}>−</button>
            <span class="more-value">${String(Math.round(zoom * 100)) + "%"}</span>
            <button type="button" class="more-step" aria-label="Zoom in" @click=${() => this.$emit("carlos-browser-more", { type: "zoom", value: 0.1 })}>+</button>
            <button type="button" class="more-reset" @click=${() => this.$emit("carlos-browser-more", { type: "reset-zoom" })}>Reset</button>
          </span>
        </lc-list-row>
      </carlos-sheet>
    `;
  }
}

View.register("carlos-browser-more", BrowserMore);
