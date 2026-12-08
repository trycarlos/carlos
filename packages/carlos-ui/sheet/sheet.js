import T from "@lightstart/light/types";
import { defineComponent } from "@lightstart/light";
import { html, nothing } from "@lightstart/light/html";

/**
 * @file The app's sheet: a centred dialog in a desktop window and a panel from the bottom edge on
 * a phone, from the same title, caption, body and action row; it closes on Escape, the scrim, or a
 * drag of the grip.
 */

export default defineComponent({
  tag: "carlos-sheet",
  style: true,
  props: {
    open: false,
    title: "",
    caption: "",
    grip: false,
  },
  events: {
    close: T.object({}),
  },

  connected() {
    /** @type {{ id: number, y: number } | null} */
    let drag = null;
    /** @param {PointerEvent} event */
    const down = (event) => {
      if (!(event.target instanceof Element) || event.target.closest("[part~=carlos-sheet-grip]") === null) return;
      drag = { id: event.pointerId, y: event.clientY };
    };
    /** @param {PointerEvent} event */
    const up = (event) => {
      if (drag === null || event.pointerId !== drag.id) return;
      const dy = event.clientY - drag.y;
      drag = null;
      if (dy > 24) this._close();
    };
    /** @param {KeyboardEvent} event */
    const key = (event) => {
      if (event.key !== "Escape" || !this.open) return;
      event.preventDefault();
      this._close();
    };
    this.addEventListener("pointerdown", down);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    document.addEventListener("keydown", key);
    this.$own(() => {
      this.removeEventListener("pointerdown", down);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
      document.removeEventListener("keydown", key);
    });
  },

  _close() {
    if (!this.open) return;
    this.open = false;
    this.$emit("close", {});
  },

  render() {
    if (!this.open) return nothing;
    return html`
      <div part="carlos-sheet-overlay">
        <div part="carlos-sheet-scrim" @click=${() => this._close()}></div>
        <div class="on-layer" part="carlos-sheet-panel">
          ${this.grip === true ? html`<div part="carlos-sheet-grip"></div>` : nothing}
          ${this.title ? html`<div part="carlos-sheet-title">${this.title.split(/(?=”)/).map((part) => part)}</div>` : nothing}
          ${this.caption ? html`<div part="carlos-sheet-caption">${this.caption}</div>` : nothing}
          <slot part="carlos-sheet-body"></slot>
          <slot name="actions" part="carlos-sheet-actions"></slot>
        </div>
      </div>
    `;
  },
});

/**
 * Sheet
 *
 * @component
 * @tag carlos-sheet
 *
 * An app's sheet. It is a centred dialog inside a desktop window and a panel rising from the
 * bottom edge on a phone, drawn from one markup: the grip shows on the phone, the title and caption
 * above the body, and the actions slot holds the action row. It closes on Escape, a tap on the
 * scrim, or a drag down of the grip, and answers with a `close` event.
 *
 * @prop {boolean} open Whether the sheet is up.
 * @prop {string} title The sheet's heading, left out when empty.
 * @prop {string} caption The dim line under the title, left out when empty.
 * @prop {boolean} grip Whether the phone draws the drag bar.
 *
 * @slot - The sheet's fields and choices.
 * @slot actions - The action row under the body.
 *
 * @part carlos-sheet-overlay - The layer over the app.
 * @part carlos-sheet-scrim - The dimmed ground that closes the sheet.
 * @part carlos-sheet-panel - The sheet itself.
 * @part carlos-sheet-grip - The phone's drag bar.
 * @part carlos-sheet-title - The heading.
 * @part carlos-sheet-caption - The line under the heading.
 * @part carlos-sheet-body - The default slot's container.
 * @part carlos-sheet-actions - The action row's slot.
 */
