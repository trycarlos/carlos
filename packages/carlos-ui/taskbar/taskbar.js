/**
 * @file The desktop taskbar's drawing: Start, the search field, the pinned and running app slots,
 * the tray's blocked count, its network, volume and battery readings, its notifications button and
 * the clock. Presentational: the view above it reads the controllers and hands each reading in,
 * then acts on `start`, `slot`, `tray`, `search-input` and `search-key`.
 */

import { defineComponent, translate } from "@lightstart/light";
import T from "@lightstart/light/types";
import { html, nothing } from "@lightstart/light/html";

/** @import { AppRecord } from "../app-mark/mark.js" */

/** @typedef {{ id: string, name: string, app: AppRecord, open: boolean, active: boolean, builtin: boolean }} TaskbarSlot */
/** @typedef {{ bars: number, tech: string, data: boolean }} Cell */
/** @typedef {{ present: boolean, level: number, muted: boolean }} Volume */
/** @typedef {{ level: number, charging: boolean, low: boolean }} Battery */

/** @type {(key: string, english: string, params?: Record<string, unknown>) => string} */
const word = (key, english, params = {}) => translate("shell." + key, params) ?? english;

export default defineComponent({
  tag: "carlos-taskbar",
  style: true,
  props: {
    slots: /** @type {import("@lightstart/light/types").TypeDefinition<TaskbarSlot[]>} */ (T.array({ defaultValue: [] })),
    startOn: T.boolean({ defaultValue: false }),
    workspace: T.number({ defaultValue: 1 }),
    workspaceCount: T.number({ defaultValue: 4 }),
    workspaceHas: /** @type {import("@lightstart/light/types").TypeDefinition<boolean[]>} */ (T.array({ defaultValue: [] })),
    filter: T.string({ defaultValue: "" }),
    blocked: T.number({ defaultValue: 0 }),
    wifi: T.boolean({ defaultValue: false }),
    cell: /** @type {import("@lightstart/light/types").TypeDefinition<Cell | null>} */ (T.object({ attribute: false, defaultValue: null })),
    volume: /** @type {import("@lightstart/light/types").TypeDefinition<Volume>} */ (T.object({ attribute: false, defaultValue: { present: false, level: 0, muted: false } })),
    battery: /** @type {import("@lightstart/light/types").TypeDefinition<Battery | null>} */ (T.object({ attribute: false, defaultValue: null })),
    unread: T.number({ defaultValue: 0 }),
    time: T.string({ defaultValue: "" }),
    date: T.string({ defaultValue: "" }),
  },
  events: {
    start: T.object({}),
    slot: T.object({ id: T.string() }),
    workspace: T.object({ n: T.number() }),
    "workspace-shift": T.object({ delta: T.number() }),
    arrange: T.object({ x: T.number(), y: T.number() }),
    tray: T.object({ section: T.string() }),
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

  /** @param {Event} event */
  _arrangeAt(event) {
    const button = event.currentTarget;
    const rect = button instanceof HTMLElement ? button.getBoundingClientRect() : null;
    this.$emit("arrange", { x: rect === null ? 0 : rect.left + rect.width / 2, y: rect === null ? 0 : rect.top });
  },

  /** @param {WheelEvent} event */
  _workspaceWheel(event) {
    if (event.deltaY === 0) return;
    event.preventDefault();
    this.$emit("workspace-shift", { delta: event.deltaY > 0 ? 1 : -1 });
  },

  render() {
    return html`
      <button type="button" part="carlos-taskbar-start" class=${"start" + (this.startOn ? " on" : "")} aria-label="Start" data-start="true"
        @click=${(/** @type {Event} */ event) => { event.stopPropagation(); this.$emit("start", {}); }}>
        <lc-icon name="os-nav-mustache"></lc-icon>
      </button>
      <div class="workspaces" part="carlos-taskbar-workspaces" @wheel=${(/** @type {WheelEvent} */ event) => this._workspaceWheel(event)}>
        ${Array.from({ length: this.workspaceCount }, (_, index) => {
          const n = index + 1;
          const has = this.workspaceHas[index] === true;
          return html`<button type="button" part="carlos-taskbar-workspace" class=${"workspace" + (n === this.workspace ? " on" : "") + (has ? " has" : "")}
            aria-label=${word("desktop.workspace", "Workspace {n}", { n })} title=${word("desktop.workspace", "Workspace {n}", { n })}
            @click=${() => this.$emit("workspace", { n })}>${n}</button>`;
        })}
      </div>
      <button type="button" part="carlos-taskbar-arrange" class="arrange" aria-label=${word("desktop.arrange", "Arrange windows")} title=${word("desktop.arrange", "Arrange windows")}
        @click=${(/** @type {Event} */ event) => this._arrangeAt(event)}>
        <lc-icon name="os-arrange"></lc-icon>
      </button>
      <label class="search" part="carlos-taskbar-search">
        <lc-icon name="os-search"></lc-icon>
        <input type="text" part="carlos-taskbar-input" data-search="true" spellcheck="false" autocomplete="off" placeholder="Search apps and the web" aria-label="Search apps and the web"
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
        <button type="button" class="tray-status" part="carlos-taskbar-tray-status" data-tray="quick"
          aria-label=${word("tray.status", "Quick settings and notifications")} title=${word("tray.status", "Quick settings and notifications")}
          @click=${() => this.$emit("tray", { section: "quick" })}>
          ${this.wifi ? html`<span class="tray-net wifi" part="carlos-taskbar-tray-wifi"><lc-icon name="os-wifi"></lc-icon></span>`
            : this.cell !== null ? html`<span class=${"tray-net cell" + (this.cell.data ? "" : " data-off")} part="carlos-taskbar-tray-cell">
              <span class="bars">${[0, 1, 2, 3].map((i) => html`<i class=${i < (this.cell === null ? 0 : this.cell.bars) ? "on" : ""}></i>`)}</span><span class="tech">${this.cell.tech}</span>
            </span>` : nothing}
          ${this.volume.present ? html`<span class="tray-vol" part="carlos-taskbar-tray-volume" aria-label=${word("volume.level", "Volume {level}%", { level: this.volume.level })}>
            <lc-icon name=${this.volume.muted ? "os-mute" : "os-volume"}></lc-icon>
          </span>` : nothing}
          ${this.battery === null ? nothing : html`<span class=${"tray-batt" + (this.battery.charging ? " charging" : "") + (this.battery.low ? " low" : "")} part="carlos-taskbar-tray-battery"
            aria-label=${this.battery.charging ? word("statusbar.charging", "Battery {level}%, charging", { level: this.battery.level }) : word("statusbar.battery", "Battery {level}%", { level: this.battery.level })}>
            ${this.battery.charging ? html`<lc-icon name="os-bolt"></lc-icon>` : nothing}
            <span class="level">${this.battery.level}%</span><span class="gauge"><i style=${"width:" + this.battery.level + "%"}></i></span>
          </span>`}
        </button>
        <button type="button" class="tray-notify" part="carlos-taskbar-tray-notify" data-tray="notifications"
          aria-label=${word("quick.notifications", "Notifications")} title=${word("quick.notifications", "Notifications")}
          @click=${() => this.$emit("tray", { section: "notifications" })}>
          <lc-icon name="os-message"></lc-icon>
          ${this.unread > 0 ? html`<span class="badge" part="carlos-taskbar-tray-unread">${this.unread}</span>` : nothing}
        </button>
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
 * @prop {number} workspace The workspace in front, 1-based.
 * @prop {number} workspaceCount How many workspaces to number.
 * @prop {boolean[]} workspaceHas Whether each workspace has windows on it.
 * @prop {string} filter The search field's text.
 * @prop {number} blocked The active tab's blocked-request count; zero hides the mark.
 * @prop {boolean} wifi Whether a wireless link is up.
 * @prop {Cell | null} cell The mobile signal, or null for no modem.
 * @prop {Volume} volume The volume, or `present: false` without one.
 * @prop {Battery | null} battery The battery, or null without one.
 * @prop {number} unread The unread notification count; zero hides the badge.
 * @prop {string} time The clock's time.
 * @prop {string} date The clock's date.
 *
 * @event start - Start was pressed.
 * @event slot {{ id: string }} An app's slot was pressed.
 * @event workspace {{ n: number }} A workspace number was pressed.
 * @event workspace-shift {{ delta: number }} The pointer's wheel turned over the workspace numbers.
 * @event arrange {{ x: number, y: number }} The arrange button was pressed, at its centre and top.
 * @event tray {{ section: string }} The status icons or the notifications button was pressed.
 * @event search-input {{ value: string }} The search field's text changed.
 * @event search-key {{ name: string, value: string }} Escape or Enter was pressed in the search field.
 *
 * @part carlos-taskbar-start - The Start button.
 * @part carlos-taskbar-workspaces - The workspace numbers.
 * @part carlos-taskbar-workspace - One workspace number.
 * @part carlos-taskbar-arrange - The arrange button.
 * @part carlos-taskbar-search - The search field.
 * @part carlos-taskbar-input - The search field's input.
 * @part carlos-taskbar-slot - One app's slot.
 * @part carlos-taskbar-spacer - The space between the slots and the tray.
 * @part carlos-taskbar-tray - The tray.
 * @part carlos-taskbar-blocked - The blocked-request count.
 * @part carlos-taskbar-tray-status - The status icons' button.
 * @part carlos-taskbar-tray-wifi - The Wi-Fi mark.
 * @part carlos-taskbar-tray-cell - The mobile signal's mark.
 * @part carlos-taskbar-tray-volume - The volume mark.
 * @part carlos-taskbar-tray-battery - The battery level and gauge.
 * @part carlos-taskbar-tray-notify - The notifications button.
 * @part carlos-taskbar-tray-unread - The unread count.
 * @part carlos-taskbar-clock - The clock.
 * @part carlos-taskbar-clock-time - The clock's time.
 * @part carlos-taskbar-clock-date - The clock's date.
 */
