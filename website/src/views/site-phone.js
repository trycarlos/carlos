/**
 * @file The live phone: the carlOS app (its own build, at the `os` argument's address,
 * os.trycarlos.dev unless the query names another) in a flat frame: the desktop draws the OS at
 * 412 x 915 logical pixels, about 0.8 of the window's height, and a phone at the visitor's own
 * viewport so the frame keeps their screen's shape, scaled down to the column. Opened on the demo
 * backend, set up and in the theme and layout the page's arguments name. Under
 * the frame are two controls that switch its look live: eight theme swatches and a segmented
 * layout. A choice sets the view's own state and posts `{ carlos: "look", theme, layout }` to the
 * iframe, which the running OS applies without a reload; the frame's src depends only on the
 * arguments, so it is never reset by a choice and the phone keeps its state. The same message goes
 * out on the frame's `load`, so a phone that reloaded on its own catches up. Below the controls a
 * link opens the same address, with the chosen theme and layout, on its own: the whole tab on a
 * phone, where the OS gets the room.
 */
import View from "@lightstart/light";
import { html } from "@lightstart/light/html";
import { signal } from "@lightstart/light/signals";
import app from "../app.js";

/** @typedef {{ id: string, name: string, ground: string, ink: string }} Theme */

/** @type {Theme[]} */
const THEMES = [
  { id: "palette", name: "Palette", ground: "#0abfbc", ink: "#29221f" },
  { id: "cobalt", name: "Cobalt", ground: "#2457c5", ink: "#f3ead8" },
  { id: "night", name: "Night", ground: "#0c0e15", ink: "#eef0f4" },
  { id: "day", name: "Day", ground: "#e6e8ee", ink: "#15171c" },
  { id: "forest", name: "Forest", ground: "#1f5c45", ink: "#f3ead8" },
  { id: "crimson", name: "Crimson", ground: "#9e1b32", ink: "#f3ead8" },
  { id: "graphite", name: "Graphite", ground: "#3a3f47", ink: "#f3ead8" },
  { id: "plum", name: "Plum", ground: "#5b2a6e", ink: "#f3ead8" },
];

const LAYOUTS = [
  { id: "mustache", name: "Mustache" },
  { id: "metro", name: "Metro" },
];

class SitePhone extends View {
  _scale = 0.8;

  theme = signal(app.args.string("theme") ?? "graphite");

  layout = signal(app.args.string("layout") ?? "mustache");

  connected() {
    if (typeof window === "undefined") return;
    const fit = () => {
      const viewport = window.visualViewport;
      const width = viewport?.width ?? window.innerWidth;
      const height = viewport?.height ?? window.innerHeight;
      if (window.innerWidth <= 900) {
        const hero = this.closest(".hero");
        const style = hero === null ? null : window.getComputedStyle(hero);
        const padding = style === null ? 0 : parseFloat(style.paddingLeft) + parseFloat(style.paddingRight);
        const phone = this.querySelector(".phone");
        const chrome = phone === null ? 15 : (() => {
          const frame = window.getComputedStyle(phone);
          return parseFloat(frame.paddingLeft) + parseFloat(frame.paddingRight) + parseFloat(frame.borderLeftWidth) + parseFloat(frame.borderRightWidth);
        })();
        this._scale = Math.max(0.1, Math.min(1, (width - padding - chrome) / width));
        this.style.setProperty("--phone-w", `${width}px`);
        this.style.setProperty("--phone-h", `${height}px`);
      } else {
        this._scale = Math.min(1, (window.innerHeight * 0.8) / 915);
        this.style.setProperty("--phone-w", "412px");
        this.style.setProperty("--phone-h", "915px");
      }
      this.style.setProperty("--phone-scale", String(this._scale));
    };
    fit();
    const viewport = window.visualViewport;
    window.addEventListener("resize", fit);
    window.addEventListener("orientationchange", fit);
    viewport?.addEventListener("resize", fit);
    this.$own(() => {
      window.removeEventListener("resize", fit);
      window.removeEventListener("orientationchange", fit);
      viewport?.removeEventListener("resize", fit);
    });
  }

  updated() {
    const frame = this.querySelector("iframe");
    const wanted = this.source();
    if (frame !== null && frame.getAttribute("src") !== wanted) frame.setAttribute("src", wanted);
  }

  /** @param {string} theme @param {string} layout */
  address(theme, layout) {
    const base = app.args.string("os") ?? "https://os.trycarlos.dev/";
    return base + "?backend=demo&setup=skip&unlock=auto&theme=" + theme + "&layout=" + layout;
  }

  source() {
    return this.address(app.args.string("theme") ?? "graphite", app.args.string("layout") ?? "mustache");
  }

  /** @param {string} id */
  chooseTheme(id) {
    this.theme.value = id;
    this.post();
  }

  /** @param {string} id */
  chooseLayout(id) {
    this.layout.value = id;
    this.post();
  }

  post() {
    const frame = this.querySelector("iframe");
    if (frame === null || frame.contentWindow === null) return;
    const base = app.args.string("os") ?? "https://os.trycarlos.dev/";
    const targetOrigin = new URL(base).origin;
    const theme = this.theme.value;
    const layout = this.layout.value;
    frame.contentWindow.postMessage({ carlos: "look", theme, layout }, targetOrigin);
  }

  render() {
    const theme = this.theme.value;
    const layout = this.layout.value;
    return html`
      <div class="panel">
        <div class="phone" id="phone">
          <div class="screen"><iframe title="carlOS, running" src=${this.source()} loading="lazy" @load=${() => this.post()}></iframe></div>
          <div class="live"><i></i>Running in this tab · tap around</div>
        </div>
        <a class="fullscreen" href=${this.address(theme, layout)} target="_blank" rel="noopener">Open carlOS full screen</a>
        <div class="controls">
          <div class="control">
            <div class="eyebrow">Theme</div>
            <div class="swatches">
              ${THEMES.map(
                (t) => html`
                  <button
                    class="swatch"
                    style=${"background: " + t.ground + "; color: " + t.ink}
                    aria-label=${t.name}
                    aria-pressed=${theme === t.id ? "true" : "false"}
                    @click=${() => this.chooseTheme(t.id)}
                  >Aa</button>
                `,
              )}
            </div>
          </div>
          <div class="control">
            <div class="eyebrow">Layout</div>
            <div class="segmented">
              ${LAYOUTS.map(
                (l) => html`
                  <button
                    aria-pressed=${layout === l.id ? "true" : "false"}
                    @click=${() => this.chooseLayout(l.id)}
                  >${l.name}</button>
                `,
              )}
              <button aria-disabled="true" disabled>Android · soon</button>
            </div>
          </div>
        </div>
      </div>
    `;
  }
}

View.register("site-phone", SitePhone);
