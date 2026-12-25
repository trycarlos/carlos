/**
 * @file The bar a phone shows just above the selected text (below it when there is no room
 * above): a rounded bar on the second colour, each action an icon over its label, with Copy, Cut, Paste, Select all, Share and Search
 * as fits the selection. It is drawn by the shell, over the app's window and under the keyboard
 * and the lock; a press on it does not steal the frame's selection.
 */
import View from "@lightstart/light";
import { html, nothing } from "@lightstart/light/html";
import { signal } from "@lightstart/light/signals";
import { t } from "@lightstart/i18n";
import selection from "../controllers/selection.js";
import system from "../controllers/system.js";
import { focusInto, runInFrames } from "../attach/frame.js";
import { frameHandle } from "../attach/frame-handle.js";
import { barPlace } from "../lib/selection.js";

/** @import { BarPlace, SelectionAction } from "../lib/selection.js" */

/** @type {Record<SelectionAction, { icon: string }>} */
const ITEMS = {
  copy: { icon: "os-copy" },
  cut: { icon: "os-cut" },
  paste: { icon: "os-paste" },
  selectAll: { icon: "os-select" },
  share: { icon: "os-share" },
  search: { icon: "os-search" },
};

const MARGINS = 8;

class SelectionBarView extends View {
  /** @type {import("@lightstart/light/signals").Signal<BarPlace | null>} */
  place = signal(/** @type {BarPlace | null} */ (null));
  _measured = "";
  /** The frame watched for a new page, which takes its selection with it and says nothing. @type {EventTarget | null} */
  _watched = null;
  /** Stops listening to the watched frame. @type {() => void} */
  _unwatch = () => undefined;
  _reloaded = () => {
    if (selection.frame.peek() === this._watched) selection.hide();
  };

  connected() {
    selection.useRunner((frame, code) => /** @type {Promise<unknown>} */ (runInFrames(frame, code)));
    this.$own(() => {
      selection.useRunner(null);
      this._unwatch();
      this._watched = null;
    });
    return null;
  }

  updated() {
    const S = selection.selection.value;
    const frame = selection.frame.value;
    if (frame !== this._watched) {
      this._unwatch();
      this._watched = frame;
      this._unwatch = frame === null ? () => undefined : frameHandle(frame).on("start", this._reloaded);
    }
    if (!selection.shown.value || S === null || frame === null) {
      this._measured = "";
      if (this.place.value !== null) this.place.value = null;
      return;
    }
    const bar = /** @type {HTMLElement | null} */ (this.$(".selection-bar"));
    if (bar === null) return;
    // The frame's box is in the window's pixels; the page and the frame's own lay out at the phone's zoom.
    const view = system.viewport();
    const box = frame.getBoundingClientRect();
    const frameRect = { left: box.left / view.zoom, top: box.top / view.zoom, width: box.width / view.zoom, height: box.height / view.zoom };
    const barWidth = bar.offsetWidth;
    const barHeight = bar.offsetHeight;
    const key = [
      frameRect.left,
      frameRect.top,
      frameRect.width,
      frameRect.height,
      S.box.x,
      S.box.y,
      S.box.w,
      S.box.h,
      barWidth,
      barHeight,
      view.width,
      view.height,
    ].join(",");
    if (key === this._measured) return;
    this._measured = key;
    const status = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--carlos-status")) || 44;
    const place = barPlace(
      S,
      frameRect,
      { width: view.width, height: view.height },
      { width: barWidth, height: barHeight },
      { top: status + MARGINS, right: MARGINS, bottom: MARGINS, left: MARGINS },
    );
    const before = this.place.peek();
    if (place === null && before === null) return;
    if (place !== null && before !== null && place.x === before.x && place.y === before.y && place.below === before.below) return;
    this.place.value = place;
  }

  /** @param {SelectionAction} id */
  _run(id) {
    if (id === "copy") void selection.copy();
    else if (id === "cut") void selection.cut();
    else if (id === "paste") {
      const frame = selection.frame.peek();
      if (frame !== null) focusInto(/** @type {HTMLElement} */ (/** @type {unknown} */ (frame)));
      void selection.paste();
    }
    else if (id === "selectAll") void selection.selectAll();
    else if (id === "share") void selection.share();
    else if (id === "search") void selection.search();
  }

  /** @param {SelectionAction} id */
  _item(id) {
    const label = t("selection." + id);
    return html`<button type="button" class="selection-item" data-action=${id} aria-label=${label} tabindex="-1"
      @pointerdown=${(/** @type {PointerEvent} */ event) => event.preventDefault()}
      @click=${() => this._run(id)}>
      <lc-icon name=${ITEMS[id].icon}></lc-icon>
      <span class="selection-label">${label}</span>
    </button>`;
  }

  render() {
    if (!selection.shown.value) return nothing;
    if (selection.selection.value === null) return nothing;
    const place = this.place.value;
    const actions = selection.actions.value;
    const style = place === null
      ? "left:0;top:0;visibility:hidden"
      : "left:" + place.x + "px;top:" + place.y + "px;transform-origin:center " + (place.below ? "top" : "bottom");
    return html`<div class=${"selection-bar" + (place?.below ? " below" : "")} role="toolbar"
      aria-label=${t("selection.bar")} style=${style}
      @pointerdown=${(/** @type {PointerEvent} */ event) => event.preventDefault()}>
      ${actions.map((id) => this._item(id))}
    </div>`;
  }
}

View.register("carlos-selection-bar", SelectionBarView);
