/**
 * @file The status bar's drawing: the time, do not disturb, the mobile signal's bars and
 * technology, Wi-Fi, and the battery's level and gauge. Presentational: the view above it reads
 * the clock and the device and hands each reading in.
 */

import { defineComponent, translate } from "@lightstart/light";
import T from "@lightstart/light/types";
import { html, nothing } from "@lightstart/light/html";

/** @typedef {{ bars: number, tech: string, data: boolean }} Signal */
/** @typedef {{ level: number, charging: boolean, low: boolean }} Battery */

/** @type {(text: string, params: Record<string, unknown>) => string} */
const fill = (text, params) => text.replace(/\{(\w+)\}/g, (match, key) => (key in params ? String(params[key]) : match));

/** @type {(key: string, english: string, params?: Record<string, unknown>) => string} */
const word = (key, english, params = {}) => translate("shell.statusbar." + key, params) ?? fill(english, params);

/** The words for the permissions that show a sign, and the colour each dot takes. */
const USING = /** @type {Readonly<Record<string, { name: string, tone: string }>>} */ (Object.freeze({
  camera: { name: "Camera", tone: "camera" },
  microphone: { name: "Microphone", tone: "microphone" },
  location: { name: "Location", tone: "location" },
}));

/**
 * A permission's words and tone, or its id and a plain tone when the table has no entry.
 * @param {string} id
 * @returns {{ name: string, tone: string }}
 */
const usingOf = (id) => USING[id] ?? { name: id.length > 0 ? id[0].toUpperCase() + id.slice(1) : "Permission", tone: "other" };

export default defineComponent({
  tag: "carlos-status-bar",
  style: true,
  props: {
    time: T.string({ defaultValue: "" }),
    quiet: T.boolean({ defaultValue: false }),
    signal: /** @type {import("@lightstart/light/types").TypeDefinition<Signal | null>} */ (T.object({ attribute: false, defaultValue: null })),
    wifi: T.boolean({ defaultValue: false }),
    battery: /** @type {import("@lightstart/light/types").TypeDefinition<Battery | null>} */ (T.object({ attribute: false, defaultValue: null })),
    using: /** @type {import("@lightstart/light/types").TypeDefinition<string[]>} */ (T.array({ defaultValue: [] })),
  },

  render() {
    const battery = this.battery;
    const cell = this.signal;
    return html`
      <span class="time" part="carlos-status-bar-time">${this.time}</span>
      <span class="statusbar-state" part="carlos-status-bar-state">
        ${this.using.map((id) => {
          const sign = usingOf(id);
          return html`<span class=${"using " + sign.tone} part="carlos-status-bar-using" aria-label=${word("inUse", "{name} in use", { name: word(id, sign.name) })} title=${word("inUse", "{name} in use", { name: word(id, sign.name) })}></span>`;
        })}
        ${this.quiet ? html`<span class="quiet" part="carlos-status-bar-quiet" aria-label=${word("quiet", "Do not disturb")}><lc-icon name="os-moon"></lc-icon></span>` : nothing}
        ${cell === null ? nothing : html`<span part="carlos-status-bar-signal" class=${"signal" + (cell.data ? "" : " data-off")}>
          <span class="bars" part="carlos-status-bar-bars">${[0, 1, 2, 3].map((i) => html`<i class=${i < cell.bars ? "on" : ""}></i>`)}</span>
          <span class="tech" part="carlos-status-bar-tech">${cell.tech}</span>
        </span>`}
        ${this.wifi ? html`<span class="wifi" part="carlos-status-bar-wifi"><lc-icon name="os-wifi"></lc-icon></span>` : nothing}
        ${battery === null ? nothing : html`<span part="carlos-status-bar-battery" class=${"battery" + (battery.charging ? " charging" : "") + (battery.low ? " low" : "")} aria-label=${battery.charging ? word("charging", "Battery {level}%, charging", { level: battery.level }) : word("battery", "Battery {level}%", { level: battery.level })}>
          ${battery.charging ? html`<span class="bolt" part="carlos-status-bar-bolt"><lc-icon name="os-bolt"></lc-icon></span>` : nothing}
          <span class="level" part="carlos-status-bar-level">${battery.level}%</span>
          <span class="gauge" part="carlos-status-bar-gauge"><i style=${"width:" + battery.level + "%"}></i></span>
        </span>`}
      </span>
    `;
  },
});

/**
 * Status bar
 *
 * @component
 * @tag carlos-status-bar
 *
 * The phone's status bar: the time on the left, and on the right the do-not-disturb moon, the
 * mobile signal's four bars and technology, Wi-Fi, and the battery's level and gauge, with a bolt
 * before the level while it charges. It draws only what it is handed; the view that owns it reads
 * the clock and the device.
 *
 * @prop {string} time The clock's text.
 * @prop {boolean} quiet Draw the do-not-disturb moon.
 * @prop {Signal | null} signal The mobile signal, or null for no modem.
 * @prop {boolean} wifi Draw the Wi-Fi mark.
 * @prop {Battery | null} battery The battery, or null without one; a charging one draws its bolt.
 * @prop {string[]} using The permissions in use, each drawn as a small square dot.
 *
 * @part carlos-status-bar-time - The clock.
 * @part carlos-status-bar-state - The readings' group.
 * @part carlos-status-bar-using - A permission in use, its dot.
 * @part carlos-status-bar-quiet - The do-not-disturb moon.
 * @part carlos-status-bar-signal - The mobile signal's mark.
 * @part carlos-status-bar-bars - The four signal bars.
 * @part carlos-status-bar-tech - The mobile technology label.
 * @part carlos-status-bar-wifi - The Wi-Fi mark.
 * @part carlos-status-bar-battery - The battery level and gauge.
 * @part carlos-status-bar-bolt - The charging bolt.
 * @part carlos-status-bar-level - The battery's percentage.
 * @part carlos-status-bar-gauge - The battery's outline and fill.
 */
