/**
 * @file The desktop's icons (Home and Downloads, both opening Files) on a layer over the whole
 * wallpaper above the taskbar. With a mouse they behave as a desktop's do: a click selects an icon,
 * Ctrl or Shift and a click adds or takes one away, a double click or Enter opens what is selected,
 * a press on the wallpaper and a drag draws a rectangle that selects every icon it touches (Ctrl or
 * Shift held adds them to what was selected), and a click on the wallpaper clears the selection. A
 * finger's tap opens an icon at once.
 */
import View from "@lightstart/light";
import { html, nothing } from "@lightstart/light/html";
import { signal } from "@lightstart/light/signals";
import { t } from "@lightstart/i18n";
import apps from "../controllers/apps.js";
import hostFiles from "../controllers/host-files.js";
import { marqueeRect, touching } from "../lib/desktop.js";

/** @typedef {{ x: number, y: number, width: number, height: number }} Rect */

const DRAG_START = 4;

class DesktopIconsView extends View {
  /** @type {import("@lightstart/light/signals").Signal<string[]>} */
  selected = signal(/** @type {string[]} */ ([]));
  /** @type {import("@lightstart/light/signals").Signal<Rect | null>} */
  marquee = signal(/** @type {Rect | null} */ (null));
  /** @type {{ id: number, x: number, y: number, base: string[], moved: boolean } | null} */
  _press = null;

  connected() {
    this.classList.add("desk");
    if (this.id.length === 0) this.id = "desktop-icons";
    this.tabIndex = -1;
    this.addEventListener("pointerdown", (event) => this._down(/** @type {PointerEvent} */ (event)));
    this.addEventListener("pointermove", (event) => this._move(/** @type {PointerEvent} */ (event)));
    this.addEventListener("pointerup", (event) => this._up(/** @type {PointerEvent} */ (event)));
    this.addEventListener("pointercancel", () => this._cancel());
    this.addEventListener("keydown", (event) => this._key(/** @type {KeyboardEvent} */ (event)));
  }

  /** @param {string} id */
  open(id) {
    this.selected.value = [];
    if (id === "home") void apps.open("files");
    else void this.downloads();
  }

  async downloads() {
    const places = await hostFiles.places();
    const place = places.find((entry) => entry.id === "downloads");
    void apps.open("files", "/folder/" + encodeURIComponent(place?.path ?? "Downloads"));
  }

  /**
   * @param {PointerEvent} event
   * @returns {string | null} the icon under the pointer
   */
  _iconAt(event) {
    const icon = event.target instanceof Element ? event.target.closest(".ic") : null;
    return icon instanceof HTMLElement ? icon.dataset.id ?? null : null;
  }

  /** @param {PointerEvent} event */
  _down(event) {
    if (event.button !== 0 || event.pointerType === "touch") return;
    const adding = event.ctrlKey || event.metaKey || event.shiftKey;
    const id = this._iconAt(event);
    if (id !== null) {
      const now = this.selected.value;
      if (adding) this.selected.value = now.includes(id) ? now.filter((one) => one !== id) : [...now, id];
      else if (!now.includes(id)) this.selected.value = [id];
      this.focus({ preventScroll: true });
      return;
    }
    this._press = { id: event.pointerId, x: event.clientX, y: event.clientY, base: adding ? this.selected.value : [], moved: false };
    this.setPointerCapture(event.pointerId);
    this.focus({ preventScroll: true });
  }

  /** @param {PointerEvent} event */
  _move(event) {
    const press = this._press;
    if (press === null || event.pointerId !== press.id) return;
    if (!press.moved && Math.hypot(event.clientX - press.x, event.clientY - press.y) < DRAG_START) return;
    press.moved = true;
    const area = this.getBoundingClientRect();
    const rect = marqueeRect({ x: press.x - area.left, y: press.y - area.top }, { x: event.clientX - area.left, y: event.clientY - area.top });
    this.marquee.value = rect;
    const hit = [];
    for (const icon of this.querySelectorAll(".ic")) {
      if (!(icon instanceof HTMLElement) || icon.dataset.id === undefined) continue;
      const box = icon.getBoundingClientRect();
      if (touching(rect, { x: box.left - area.left, y: box.top - area.top, width: box.width, height: box.height })) hit.push(icon.dataset.id);
    }
    this.selected.value = [...new Set([...press.base, ...hit])];
  }

  /** @param {PointerEvent} event */
  _up(event) {
    const press = this._press;
    if (press === null || event.pointerId !== press.id) return;
    if (!press.moved && press.base.length === 0) this.selected.value = [];
    this._cancel();
  }

  _cancel() {
    if (this._press !== null && this.hasPointerCapture(this._press.id)) this.releasePointerCapture(this._press.id);
    this._press = null;
    this.marquee.value = null;
  }

  /** @param {KeyboardEvent} event */
  _key(event) {
    if (event.key === "Enter") for (const id of this.selected.value) this.open(id);
    else if (event.key === "Escape") this.selected.value = [];
    else if (event.key === "a" && (event.ctrlKey || event.metaKey)) {
      event.preventDefault();
      this.selected.value = ["home", "downloads"];
    }
  }

  /**
   * @param {string} id
   * @param {import("@lightstart/light/html").TemplateResult} mark
   * @param {string} name
   */
  _icon(id, mark, name) {
    const on = this.selected.value.includes(id);
    return html`<button type="button" class=${"ic" + (on ? " on" : "")} data-id=${id} aria-pressed=${on ? "true" : "false"}
      @click=${(/** @type {PointerEvent} */ event) => { if (event.pointerType === "touch" || event.detail === 0) this.open(id); }}
      @dblclick=${() => this.open(id)}>${mark}<span>${name}</span></button>`;
  }

  render() {
    const rect = this.marquee.value;
    return html`
      <div class="desk-icons">
        ${this._icon("home", html`<span class="app-icon files"><lc-icon name="os-app-files"></lc-icon></span>`, t("home.desktop.home"))}
        ${this._icon("downloads", html`<span class="app-icon" style="background:#3d8bf2"><lc-icon name="os-download"></lc-icon></span>`, t("home.desktop.downloads"))}
      </div>
      ${rect === null ? nothing : html`<div class="desk-marquee" style=${"left:" + rect.x + "px;top:" + rect.y + "px;width:" + rect.width + "px;height:" + rect.height + "px"}></div>`}
    `;
  }
}

View.register("carlos-desktop-icons", DesktopIconsView);
