/**
 * @file Glance (the Lock board): Start, locked, as tiles over the wallpaper: the person, the time
 * with the weather, Today, the messages and the projects, each showing only what carlOS lets it.
 * A swipe up lifts the face; past the line (or flicked) carlOS decides, and on "open" the tiles turn
 * away one after another. The handle at the foot is the tap's and the screen reader's way.
 */
import View from "@lightstart/light";
import { applyTheme } from "@lightstart/light/theme";
import { lightThemeOf } from "@carlos/host";
import { html, nothing, svg } from "@lightstart/light/html";
import lock from "../controllers/lock.js";
import { SELAWIK, fontFace } from "@carlos/ui/look/face.js";
import { clockText, dateText, t } from "../lib/words.js";
import { PEEK, SWIPE, TAP, donePercent, releaseDecision, shellImage } from "../lib/glance.js";

/** @import { Mark } from "../controllers/lock.js" */

const LOCK = html`<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${svg`<rect x="5" y="11" width="14" height="10" rx="2"></rect><path d="M8 11V8a4 4 0 0 1 8 0v3"></path>`}</svg>`;

const reduced = () => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;

/** @param {string} url */
const glyph = (url) => html`<span class="glyph" style=${"-webkit-mask-image:" + shellImage(url) + ";mask-image:" + shellImage(url)}></span>`;

/** @param {{ count: number, mark: Mark }} app */
const square = (app) => html`
  <span class="lock-appct">
    <span class="sq" style=${"background:" + (app.mark.color.length > 0 ? app.mark.color : "#4d5b70") + ";color:" + (app.mark.ink ? "#15171c" : "#fff")}>
      ${app.mark.image.length > 0 ? html`<img src=${app.mark.image} alt="">` : app.mark.glyph.length > 0 ? glyph(app.mark.glyph) : html`<b>${app.mark.text}</b>`}
    </span>
    <span class="ct">${app.count}</span>
  </span>`;

class LockFace extends View {
  /** @type {{ id: number, from: number, last: number, at: number, speed: number } | null} */
  _drag = null;
  _shownOnce = false;
  /** @type {import("@carlos/host").Theme | null} */
  _applied = null;
  _turning = false;

  connected() {
    this.addEventListener("pointerdown", (event) => this._down(/** @type {PointerEvent} */ (event)));
    this.addEventListener("pointermove", (event) => this._move(/** @type {PointerEvent} */ (event)));
    this.addEventListener("pointerup", (event) => this._release(/** @type {PointerEvent} */ (event)));
    this.addEventListener("pointercancel", (event) => this._release(/** @type {PointerEvent} */ (event)));
    return null;
  }

  updated() {
    const theme = lock.theme.value;
    const root = document.documentElement;
    if (theme !== this._applied) {
      this._applied = theme;
      applyTheme(lightThemeOf(theme));
    }
    root.style.setProperty("--font-family-base", theme.font);
    root.style.setProperty("--carlos-wallpaper", shellImage(lock.glance.value.wallpaper));
    this._fonts(theme.font, theme.fontUrl);
    if (!this._shownOnce) {
      this._shownOnce = true;
      requestAnimationFrame(() => lock.shown());
    }
  }

  /**
   * @param {string} font
   * @param {string} fontUrl
   */
  _fonts(font, fontUrl) {
    let style = document.getElementById("glance-font");
    if (style === null) {
      style = document.createElement("style");
      style.id = "glance-font";
      document.head.append(style);
    }
    const rule = SELAWIK + "\n" + fontFace(font, fontUrl);
    if (style.textContent !== rule) style.textContent = rule;
  }

  /** @param {PointerEvent} event */
  _down(event) {
    if (lock.phase.value !== "face" || this._turning || this._drag !== null) return;
    this._drag = { id: event.pointerId, from: event.clientY, last: event.clientY, at: event.timeStamp, speed: 0 };
    this.setPointerCapture(event.pointerId);
    this.querySelector(".lock-hint")?.classList.add("touched");
    this._lift(PEEK, true);
  }

  /** @param {PointerEvent} event */
  _move(event) {
    const drag = this._drag;
    if (drag === null || event.pointerId !== drag.id) return;
    const dt = event.timeStamp - drag.at;
    if (dt > 0) drag.speed = 0.6 * ((drag.last - event.clientY) / dt) + 0.4 * drag.speed;
    drag.last = event.clientY;
    drag.at = event.timeStamp;
    const up = Math.max(0, drag.from - event.clientY);
    if (up >= TAP) this._lift(PEEK + up, false);
  }

  /** @param {PointerEvent} event */
  _release(event) {
    const drag = this._drag;
    if (drag === null || event.pointerId !== drag.id) return;
    this._drag = null;
    const up = Math.max(0, drag.from - drag.last);
    const height = this.clientHeight || innerHeight;
    const whole = height * SWIPE;
    const through = event.type === "pointerup" && up >= TAP && releaseDecision(up / whole, (drag.speed * 1000) / whole);
    this.querySelector(".lock-hint")?.classList.remove("touched");
    if (!through) {
      this._lift(0, true);
      return;
    }
    this._lift(height, true);
    void this._go();
  }

  async _go() {
    const answer = await lock.unlock();
    if (answer === "open") await this._leave();
    else this._lift(0, false);
  }

  async _leave() {
    if (this._turning) return;
    this._turning = true;
    this._lift(0, false);
    if (!reduced()) {
      const tiles = [...this.querySelectorAll(".lock-grid > .lock-tile")];
      await Promise.all(tiles.map((tile, index) =>
        tile.animate([{ transform: "rotateY(0deg)", opacity: 1 }, { transform: "rotateY(-90deg)", opacity: 0.2 }], { duration: 180, easing: "ease-in", delay: index * 40, fill: "both" }).finished.catch(() => null),
      ));
    }
    this._turning = false;
    lock.opened();
  }

  /**
   * @param {number} px
   * @param {boolean} settle
   */
  _lift(px, settle) {
    const height = this.clientHeight || innerHeight;
    for (const part of [this.querySelector(".lock-face"), this.querySelector(".lock-hint")]) {
      if (!(part instanceof HTMLElement)) continue;
      part.style.transition = settle ? "" : "none";
      part.style.transform = px > 0 ? "translateY(" + String(-px) + "px)" : "";
      part.style.opacity = px > 0 ? String(Math.max(0, 1 - px / height)) : "";
    }
  }

  render() {
    const now = lock.now.value;
    const language = lock.language.value;
    const glance = lock.glance.value;
    const person = glance.person;
    const today = glance.today;
    const weather = glance.weather;
    const pin = lock.phase.value === "pin";
    return html`
      <div class="lockscreen">
        <div class="lock-face" ?hidden=${pin}>
          <div class="lock-grid">
            <div class="lock-tile lock-me">
              ${person.picture === null ? nothing : html`<div class="lock-photo" style=${"background-image:url(\"" + person.picture + "\")"}></div><div class="lock-shade"></div>`}
              ${person.picture === null && person.name.length > 0 ? html`<span class="lock-initial">${person.name.charAt(0).toUpperCase()}</span>` : nothing}
              <span class="lock-name">${person.name}</span>
            </div>
            <div class="lock-tile lock-glass lock-clock">
              <span class="lock-mark">${LOCK}</span>
              <div class="lock-clock-time">${clockText(now, language)}</div>
              <div class="lock-clock-date">${dateText(now, language)}</div>
              ${weather === null ? nothing : html`
                <div class="lock-clock-weather">
                  <span class="lock-weather-icon">${glyph("/.carlos/icons/os-" + weather.icon + ".svg")}</span>
                  <span>${String(weather.temp) + "°"}</span><span>·</span><span>${weather.place}</span>
                </div>`}
            </div>
            ${today === null ? nothing : html`
              <div class="lock-tile lock-glass lock-today">
                <div class="lock-today-head">
                  <span class="lock-today-eyebrow">${t(language, "today")}</span>
                  <div class="lock-today-bar"><i style=${"width:" + String(donePercent(today.done, today.total)) + "%"}></i></div>
                  <span class="lock-today-done">${t(language, "done", { done: today.done, total: today.total })}</span>
                </div>
                ${today.next === null ? nothing : html`
                  <div class="lock-today-next">
                    <span class="lock-today-next-text">${t(language, "next", { title: today.next.title })}</span>
                    ${today.next.project === null ? nothing : html`<span class="lock-today-meta"><span class="lock-dot" style=${"background:" + today.next.project.color}></span><span>${today.next.project.name}</span></span>`}
                  </div>`}
              </div>`}
            ${glance.hub.total === 0 ? nothing : html`
              <div class="lock-tile lock-hub">
                <span class="lock-hub-eyebrow">${t(language, "messages")}</span>
                <span class="lock-hub-big">${t(language, "new", { count: glance.hub.total })}</span>
                <div class="lock-hub-apps">${glance.hub.apps.map((app) => square(app))}</div>
              </div>`}
            ${glance.projects.map((project) => html`
              <div class="lock-tile lock-project" style=${"--carlos-tile:" + project.color}>
                <div class="lock-live">
                  <span class="lock-line lock-dim">${t(language, "open", { count: project.open })}</span>
                  ${project.next === null ? nothing : html`<span class="lock-line">${project.next}</span>`}
                </div>
                <span class="lock-name">${project.name}</span>
              </div>`)}
          </div>
        </div>
        <div class="lock-hint" ?hidden=${pin}>
          <span class="lock-hint-text">${t(language, "swipe")}</span>
          <button type="button" class="lock-handle" aria-label=${t(language, "unlock")} @click=${() => void this._go()}>${LOCK}</button>
        </div>
      </div>
    `;
  }
}

View.register("lock-face", LockFace);
