/**
 * @file The look controls under the live phone: a row of compact dropdowns, Layout, Theme and
 * Device, each under a small caps hint. The buttons show the current value; the menus, which
 * `lc-dropdown` opens and closes, preview the layouts, the theme swatches and the two devices. The
 * view in `site-phone.js` owns the state and the callbacks; this file only draws them.
 */
import { html } from "@lightstart/light/html";

/** @typedef {{ id: string, name: string, ground: string, ink: string }} Theme */

/** @type {Theme[]} */
export const THEMES = [
  { id: "palette", name: "Palette", ground: "#0abfbc", ink: "#29221f" },
  { id: "cobalt", name: "Cobalt", ground: "#2457c5", ink: "#f3ead8" },
  { id: "night", name: "Night", ground: "#0c0e15", ink: "#eef0f4" },
  { id: "day", name: "Day", ground: "#e6e8ee", ink: "#15171c" },
  { id: "forest", name: "Forest", ground: "#1f5c45", ink: "#f3ead8" },
  { id: "crimson", name: "Crimson", ground: "#9e1b32", ink: "#f3ead8" },
  { id: "graphite", name: "Graphite", ground: "#3a3f47", ink: "#f3ead8" },
  { id: "plum", name: "Plum", ground: "#5b2a6e", ink: "#f3ead8" },
];

export const LAYOUTS = [
  { id: "mustache", name: "Mustache" },
  { id: "metro", name: "Metro" },
];

export const DEVICES = [
  { id: "phone", name: "Phone" },
  { id: "desktop", name: "Desktop" },
];

const MOOSE = "M3.4 12.4c1.9 2.3 3.7 1.6 5.9-.4.8-.7 1.8-.7 2.7 0 2.2 2 4 2.7 5.9.4-1 3.5-3.4 5.2-7.4 5.2s-6.1-1.7-7.1-5.2Z";

const caret = () => html`<svg class="picker-caret" viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M3 5.4 7 9.4 11 5.4"></path></svg>`;

const moose = () => html`<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d=${MOOSE}></path></svg>`;

const phoneMark = () => html`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><rect x="7" y="2.6" width="10" height="18.8" rx="1.6"></rect><path d="M10.6 18.6h2.8"></path></svg>`;

const monitorMark = () => html`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><rect x="2.6" y="4" width="18.8" height="13" rx="1"></rect><path d="M9 21h6M12 17v4"></path></svg>`;

const check = () => html`<svg class="dev-check" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12.5 9.5 18 20 6.5"></path></svg>`;

/**
 * @typedef {object} LookState
 * @property {string} theme
 * @property {string} layout
 * @property {string} device
 * @property {boolean} narrow
 * @property {(id: string) => void} chooseTheme
 * @property {(id: string) => void} chooseLayout
 * @property {(id: string) => void} chooseDevice
 * @property {(trigger: HTMLElement) => void} toggle
 */

/** @param {LookState} state */
export const renderControls = (state) => {
  const theme = THEMES.find((t) => t.id === state.theme) ?? THEMES[6];
  const layout = LAYOUTS.find((l) => l.id === state.layout) ?? LAYOUTS[0];
  const device = DEVICES.find((d) => d.id === state.device) ?? DEVICES[0];
  return html`
    <div class="controls">
      <div class="control" data-control="layout">
        <div class="control-hint">Layout</div>
        <div class="picker">
          <button type="button" class="picker-trigger" data-picker="layout" aria-haspopup="menu"
            @click=${(/** @type {MouseEvent} */ e) => state.toggle(/** @type {HTMLElement} */ (e.currentTarget))}>
            <span class="picker-mark">${moose()}</span>
            <span class="picker-name">${layout.name}</span>
            ${caret()}
          </button>
          <lc-dropdown class="menu-layout" position="bottom-left">
            <div class="menu-wrap">
              <div class="menu-head">Layout</div>
              <div class="layout-items">
                ${LAYOUTS.map(
                  (l) => html`
                    <button type="button" class="lc-dropdown-item layout-item"
                      aria-pressed=${state.layout === l.id ? "true" : "false"}
                      @click=${() => state.chooseLayout(l.id)}>
                      <span class="layout-thumb">
                        ${l.id === "mustache"
                          ? html`
                            <span class="thumb-time">17</span>
                            <span class="thumb-line"></span>
                            <span class="thumb-line short"></span>
                            <span class="thumb-moose">${moose()}</span>
                          `
                          : html`
                            <span class="thumb-tiles">${Array.from({ length: 6 }, () => html`<i></i>`)}</span>
                          `}
                      </span>
                      <span class="layout-name">${l.name}</span>
                    </button>
                  `,
                )}
                <button type="button" class="lc-dropdown-item layout-item is-soon" disabled>
                  <span class="layout-thumb">
                    <span class="thumb-time">17</span>
                    <span class="thumb-line"></span>
                    <span class="thumb-soon">soon</span>
                  </span>
                  <span class="layout-name">Android</span>
                </button>
              </div>
            </div>
          </lc-dropdown>
        </div>
      </div>

      <div class="control" data-control="theme">
        <div class="control-hint">Theme</div>
        <div class="picker">
          <button type="button" class="picker-trigger" data-picker="theme" aria-haspopup="menu"
            @click=${(/** @type {MouseEvent} */ e) => state.toggle(/** @type {HTMLElement} */ (e.currentTarget))}>
            <span class="picker-mark"><span class="picker-dot" style=${"background: " + theme.ground}></span></span>
            <span class="picker-name">${theme.name}</span>
            ${caret()}
          </button>
          <lc-dropdown class="menu-theme" position="bottom-left">
            <div class="menu-wrap">
              <div class="menu-head">Theme</div>
              <div class="theme-grid">
                ${THEMES.map(
                  (t) => html`
                    <button type="button" class="lc-dropdown-item theme-item"
                      aria-pressed=${state.theme === t.id ? "true" : "false"}
                      @click=${() => state.chooseTheme(t.id)}>
                      <span class="theme-swatch" style=${"background: " + t.ground + "; color: " + t.ink}>Aa</span>
                      <span class="theme-name">${t.name}</span>
                    </button>
                  `,
                )}
              </div>
            </div>
          </lc-dropdown>
        </div>
      </div>

      ${state.narrow
        ? ""
        : html`
          <div class="control device" data-control="device">
            <div class="control-hint">Device</div>
            <div class="picker">
              <button type="button" class="picker-trigger" data-picker="device" aria-haspopup="menu"
                @click=${(/** @type {MouseEvent} */ e) => state.toggle(/** @type {HTMLElement} */ (e.currentTarget))}>
                <span class="picker-mark">${device.id === "desktop" ? monitorMark() : phoneMark()}</span>
                <span class="picker-name">${device.name}</span>
                ${caret()}
              </button>
              <lc-dropdown class="menu-device" position="bottom-left">
                <div class="menu-wrap">
                  <div class="menu-head">Device</div>
                  <div class="device-items">
                    ${DEVICES.map(
                      (d) => html`
                        <button type="button" class="lc-dropdown-item device-item"
                          aria-pressed=${state.device === d.id ? "true" : "false"}
                          @click=${() => state.chooseDevice(d.id)}>
                          ${d.id === "desktop" ? monitorMark() : phoneMark()}
                          <span class="device-name">${d.name}</span>
                          ${state.device === d.id ? check() : ""}
                        </button>
                      `,
                    )}
                  </div>
                </div>
              </lc-dropdown>
            </div>
          </div>
        `}
    </div>
  `;
};
