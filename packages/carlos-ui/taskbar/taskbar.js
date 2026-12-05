/**
 * @file The desktop taskbar's drawing: Start, the search field, the pinned and running app slots,
 * the tray's blocked count, and the clock's time and date. Presentational: the view above it reads
 * the controllers and hands each reading in, then acts on `start`, `slot`, `search-input` and
 * `search-key`.
 */

import { defineComponent } from "@lightstart/light";
import T from "@lightstart/light/types";
import { html } from "@lightstart/light/html";

/** @import { AppRecord } from "../app-mark/mark.js" */

/** @typedef {{ id: string, name: string, app: AppRecord, open: boolean, active: boolean, builtin: boolean }} TaskbarSlot */

export default defineComponent({
  tag: "carlos-taskbar",
  style: true,
  props: {
    slots: /** @type {import("@lightstart/light/types").TypeDefinition<TaskbarSlot[]>} */ (T.array({ defaultValue: [] })),
    startOn: T.boolean({ defaultValue: false }),
    filter: T.string({ defaultValue: "" }),
    blocked: T.number({ defaultValue: 0 }),
    time: T.string({ defaultValue: "" }),
    date: T.string({ defaultValue: "" }),
  },
  events: {
    start: T.object({}),
    slot: T.object({ id: T.string() }),
    "search-input": T.object({ value: T.string() }),
    "search-key": T.object({ name: T.string(), value: T.string() }),
  },

  connected() {
    this.classList.add("taskbar");
  },

  /** @param {Event} event */
  _inputValue(event) {
    return event.target instanceof HTMLInputElement ? event.target.value : "";
  },

  /** @param {KeyboardEvent} event */
  _searchKey(event) {
    if (event.key === "Escape") {
      this.$emit("search-key", { name: "Escape", value: this._inputValue(event) });
      if (event.currentTarget instanceof HTMLInputElement) event.currentTarget.blur();
      return;
    }
    if (event.key !== "Enter") return;
    const input = event.currentTarget;
    this.$emit("search-key", { name: "Enter", value: this._inputValue(event) });
    if (input instanceof HTMLInputElement) input.value = "";
  },

  render() {
    return html`
      <button type="button" part="carlos-taskbar-start" class=${"start" + (this.startOn ? " on" : "")} aria-label="Start" data-start="true"
        @click=${(/** @type {Event} */ event) => { event.stopPropagation(); this.$emit("start", {}); }}>
        <lc-icon name="os-grid"></lc-icon>
      </button>
      <label class="search" part="carlos-taskbar-search">
        <lc-icon name="os-search"></lc-icon>
        <input type="text" part="carlos-taskbar-input" spellcheck="false" autocomplete="off" placeholder="Search apps and the web" aria-label="Search apps and the web"
          .value=${this.filter}
          @input=${(/** @type {Event} */ event) => this.$emit("search-input", { value: this._inputValue(event) })}
          @keydown=${(/** @type {KeyboardEvent} */ event) => this._searchKey(event)} />
      </label>
      ${this.slots.map((slot) => html`
        <button type="button" part="carlos-taskbar-slot" class=${"slot" + (slot.open ? " run" : "") + (slot.active ? " on" : "")} data-app=${slot.id} aria-label=${slot.name} title=${slot.name}
          @click=${() => this.$emit("slot", { id: slot.id })}>
          <carlos-app-mark class=${"app-icon" + (slot.builtin ? " " + slot.app.id : "")} .app=${slot.app}></carlos-app-mark>
        </button>
      `)}
      <span class="spacer" part="carlos-taskbar-spacer"></span>
      <div class="tray" part="carlos-taskbar-tray">
        <span class="blocked" part="carlos-taskbar-blocked" title="Blocked requests in the active tab" ?hidden=${this.blocked === 0}>
          <lc-icon name="os-shield"></lc-icon><span>${this.blocked}</span>
        </span>
        <div class="clock" part="carlos-taskbar-clock">
          <div class="clock-time" part="carlos-taskbar-clock-time">${this.time}</div>
          <div class="clock-date" part="carlos-taskbar-clock-date">${this.date}</div>
        </div>
      </div>
    `;
  },
});

/**
 * Taskbar
 *
 * @component
 * @tag carlos-taskbar
 *
 * The desktop's taskbar: the Start button, the search field, a slot for each pinned and running
 * app, and the tray's blocked-request count and clock. It draws only what it is handed; the view
 * that owns it reads the controllers and keeps every action.
 *
 * @prop {TaskbarSlot[]} slots The pinned and running apps, each `{ id, name, app, open, active, builtin }`.
 * @prop {boolean} startOn Draw Start as open.
 * @prop {string} filter The search field's text.
 * @prop {number} blocked The active tab's blocked-request count; zero hides the mark.
 * @prop {string} time The clock's time.
 * @prop {string} date The clock's date.
 *
 * @event start - Start was pressed.
 * @event slot {{ id: string }} An app's slot was pressed.
 * @event search-input {{ value: string }} The search field's text changed.
 * @event search-key {{ name: string, value: string }} Escape or Enter was pressed in the search field.
 *
 * @part carlos-taskbar-start - The Start button.
 * @part carlos-taskbar-search - The search field.
 * @part carlos-taskbar-input - The search field's input.
 * @part carlos-taskbar-slot - One app's slot.
 * @part carlos-taskbar-spacer - The space between the slots and the tray.
 * @part carlos-taskbar-tray - The tray.
 * @part carlos-taskbar-blocked - The blocked-request count.
 * @part carlos-taskbar-clock - The clock.
 * @part carlos-taskbar-clock-time - The clock's time.
 * @part carlos-taskbar-clock-date - The clock's date.
 */
