/**
 * @file The desktop's pointer: a marquee from empty space that selects what it touches and scrolls
 * near the edges, and dragging the selection onto a folder row, tile or place to move it (Ctrl to
 * copy). A press that never moves stays a click.
 */

import { filesState } from "../controllers/files-state.js";
import { boxOf, rectsTouched } from "./selection.js";
import { joinPath } from "./files.js";

/** @typedef {{ left: number, top: number, width: number, height: number } | null} Marquee */

/**
 * @typedef {{
 *   marquee: (rect: Marquee) => void,
 *   suppress: () => void,
 * }} PointerHost
 */

export class FilesPointer {
  /**
   * @param {typeof import("../controllers/files.js").default} files
   * @param {HTMLElement} view
   * @param {PointerHost} host
   */
  constructor(files, view, host) {
    this.files = files;
    this.view = view;
    this.host = host;
    this.mode = "";
    this.startX = 0;
    this.startY = 0;
    this.currentX = 0;
    this.currentY = 0;
    this.moved = false;
    this.candidate = "";
    this.base = /** @type {string[]} */ ([]);
    this.additive = false;
    this.dragNames = /** @type {string[]} */ ([]);
    this.targetEl = /** @type {HTMLElement | null} */ (null);
    this.targetPath = "";
    this.frame = 0;
    this.onMove = (/** @type {PointerEvent} */ event) => this.move(event);
    this.onUp = (/** @type {PointerEvent} */ event) => this.up(event);
  }

  /** @param {PointerEvent} event */
  down(event) {
    if (this.files.compact.value || event.pointerType === "touch" || event.button !== 0) return;
    if (event.target instanceof HTMLElement && event.target.closest("input, textarea") !== null) return;
    const target = event.target instanceof Element ? event.target : null;
    if (target?.closest(".rows") === null || target === null) return;
    const item = target.closest("[data-name]");
    const onName = target.closest(".row-name") !== null || target.closest(".tile-name") !== null;
    this.startX = event.clientX;
    this.startY = event.clientY;
    this.currentX = event.clientX;
    this.currentY = event.clientY;
    this.moved = false;
    this.additive = event.ctrlKey || event.metaKey || event.shiftKey;
    if (item instanceof HTMLElement && (filesState.view === "icons" || onName)) {
      this.mode = "drag";
      this.candidate = item.dataset.name ?? "";
      this.base = [];
    } else {
      this.mode = "marquee";
      this.base = this.additive ? filesState.selection.slice() : [];
      if (!this.additive) filesState.setSelection([]);
    }
    if (target !== null && typeof target.setPointerCapture === "function")
      try {
        target.setPointerCapture(event.pointerId);
      } catch {}
    window.addEventListener("pointermove", this.onMove);
    window.addEventListener("pointerup", this.onUp);
    window.addEventListener("pointercancel", this.onUp);
    if (this.mode === "marquee") event.preventDefault();
  }

  /** @param {PointerEvent} event */
  move(event) {
    if (this.mode === "") return;
    this.currentX = event.clientX;
    this.currentY = event.clientY;
    const distance = Math.abs(this.currentX - this.startX) + Math.abs(this.currentY - this.startY);
    if (!this.moved && distance < 5) return;
    this.moved = true;
    if (this.mode === "drag") this._drag(event);
    else this._marquee();
  }

  /** @param {PointerEvent} event */
  up(event) {
    this._stop();
    if (!this.moved) {
      this.mode = "";
      return;
    }
    if (this.mode === "drag") {
      this._drop(event.ctrlKey || event.metaKey);
      this.host.suppress();
    } else this.host.suppress();
    this.host.marquee(null);
    this._mark(null);
    this.mode = "";
  }

  stop() {
    this._stop();
    this.mode = "";
    this._mark(null);
  }

  _stop() {
    window.removeEventListener("pointermove", this.onMove);
    window.removeEventListener("pointerup", this.onUp);
    window.removeEventListener("pointercancel", this.onUp);
    if (this.frame !== 0) cancelAnimationFrame(this.frame);
    this.frame = 0;
  }

  /** @param {PointerEvent} event */
  _drag(event) {
    if (this.dragNames.length === 0) {
      const selection = filesState.selection;
      this.dragNames = selection.includes(this.candidate) ? selection.slice() : [this.candidate];
      if (!selection.includes(this.candidate)) filesState.setSelection([this.candidate], this.candidate);
    }
    event.preventDefault();
    const found = this._targetAt(this.currentX, this.currentY);
    this.targetPath = found.path;
    this._mark(found.element);
    filesState.closeMenu();
  }

  /**
   * @param {number} x
   * @param {number} y
   * @returns {{ path: string, element: HTMLElement | null }}
   */
  _targetAt(x, y) {
    const element = document.elementFromPoint(x, y);
    const item = element?.closest("[data-name]");
    if (item instanceof HTMLElement) {
      const name = item.dataset.name ?? "";
      const entry = this.files.entries.value.find((row) => row.name === name);
      if (entry?.kind === "folder" && !this.dragNames.includes(name)) return { path: joinPath(this.files.path.value, name), element: item };
      return { path: "", element: null };
    }
    const navItem = element?.closest(".nav .item");
    if (navItem instanceof HTMLElement) {
      const items = Array.from(this.view.querySelectorAll(".nav .item"));
      const place = this.files.places.value[items.indexOf(navItem)];
      if (place !== undefined && place.path !== this.files.path.value) return { path: place.path, element: navItem };
    }
    return { path: "", element: null };
  }

  /** @param {boolean} copy */
  _drop(copy) {
    if (this.targetPath.length === 0 || this.dragNames.length === 0) return;
    void this.files.transfer(copy ? "copy" : "move", this.dragNames, this.targetPath);
  }

  _marquee() {
    const rows = this.view.querySelector(".rows");
    if (!(rows instanceof HTMLElement)) return;
    const draw = () => {
      const box = boxOf(this.startX, this.startY, this.currentX, this.currentY);
      this.host.marquee({ left: box.left, top: box.top, width: box.right - box.left, height: box.bottom - box.top });
      const boxes = Array.from(rows.querySelectorAll("[data-name]"))
        .filter((item) => item instanceof HTMLElement && item.offsetParent !== null)
        .map((item) => {
          const rect = item.getBoundingClientRect();
          return { name: /** @type {HTMLElement} */ (item).dataset.name ?? "", left: rect.left, top: rect.top, right: rect.right, bottom: rect.bottom };
        });
      const touched = rectsTouched(box, boxes);
      const names = this.additive ? [...new Set([...this.base, ...touched])] : touched;
      this.files.setMarqueeSelection(names, this.base[0]);
    };
    draw();
    const bounds = rows.getBoundingClientRect();
    if (this.currentY < bounds.top + 28) rows.scrollTop -= 10;
    else if (this.currentY > bounds.bottom - 28) rows.scrollTop += 10;
    this.frame = requestAnimationFrame(() => {
      this.frame = 0;
      if (this.mode === "marquee" && this.moved) this._marquee();
    });
  }

  /** @param {HTMLElement | null} element */
  _mark(element) {
    if (this.targetEl !== null) this.targetEl.classList.remove("drop");
    this.targetEl = element;
    if (element !== null) element.classList.add("drop");
  }
}
